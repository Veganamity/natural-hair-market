/*
# Sécurisation des mises à jour d'offres (faille contre-offre)

1. Constat (test réel à deux comptes)
- Un vendeur pouvait, via l'API de données, modifier le MONTANT d'une offre reçue
  (par exemple la fixer à 1 €) ET la marquer « accepted » lui-même : la policy
  « Sellers can update offer status » autorisait l'UPDATE de TOUTES les colonnes.
- Un vendeur pouvait aussi écraser des colonnes qu'il n'a pas à gérer
  (buyer_read_status, buyer_counter_read…).

2. Correctif — privilèges par colonne (les policies par ligne ne limitent pas les colonnes)
- REVOKE UPDATE/DELETE/TRUNCATE sur `offers` pour `anon` (aucune écriture anonyme).
- REVOKE UPDATE/DELETE/TRUNCATE sur `offers` pour `authenticated`, puis :
  - GRANT UPDATE (buyer_read_status) : l'acheteur ne peut COCHER la lecture de son
    offre que sur cette seule colonne (sinon accès direct interdit).
  - GRANT INSERT (listing_id, buyer_id, amount, message) : création d'offre limitée
    à ces colonnes ; buyer_id reste vérifié par la policy INSERT existante.

3. Correctif — toutes les autres écritures passent par des fonctions SECURITY DEFINER
   (exécutables par `authenticated` uniquement, actor dérivé de auth.uid(), jamais d'un paramètre) :
- `seller_respond_offer(p_offer_id uuid, p_action text)` : le VENDEUR accepte ('accept')
  ou refuse ('reject') une offre EN ATTENTE sur l'une de ses annonces. Vérifie :
  vendeur propriétaire de l'annonce + statut 'pending'. Met `seller_read = true`.
- `seller_counter_offer(p_offer_id uuid, p_amount numeric, p_message text)` : le VENDEUR
  pose une contre-offre sur une offre EN ATTENTE. Anti-fraude montant : p_amount doit être
  strictement positif et STRICTEMENT INFÉRIEUR au prix de l'annonce ; impossible sur une
  offre qui n'est plus 'pending'.
- `buyer_withdraw_offer(p_offer_id uuid)` : l'ACHETEUR retire sa propre offre 'pending'.
- Les fonctions existantes `respond_to_counter_offer` et `mark_counter_offer_read`
  restent la seule voie de réponse de l'acheteur à une contre-offre.
- EXECUTE retiré à PUBLIC/anon sur les trois nouvelles fonctions, donné à `authenticated`.

4. Policies
- DROP de « Sellers can update offer status » : le vendeur n'écrit plus jamais une offre
  par l'API directe, uniquement via les fonctions ci-dessus.
- DROP de « Buyers can withdraw pending offers » : le retrait passe par
  `buyer_withdraw_offer`. Remplacée par une policy qui couvre uniquement l'accusé de
  lecture, bornée par le GRANT de colonne :
  « Buyers can mark own offers read » USING/WITH CHECK (auth.uid() = buyer_id).

5. Aucune donnée modifiée ou supprimée : changement de droits uniquement.
*/

-- ============ 1. Privilèges par colonne ============

REVOKE UPDATE, DELETE, TRUNCATE ON offers FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE ON offers FROM authenticated;

-- L'acheteur peut uniquement marquer ses offres comme lues (colonne unique)
GRANT UPDATE (buyer_read_status) ON offers TO authenticated;

-- Création d'offre : colonnes légitimes uniquement (buyer_id vérifié par la policy INSERT)
GRANT INSERT (listing_id, buyer_id, amount, message) ON offers TO authenticated;

-- ============ 2. Réponse vendeur : accepter / refuser ============

CREATE OR REPLACE FUNCTION seller_respond_offer(p_offer_id uuid, p_action text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_offer offers%ROWTYPE;
  v_seller uuid;
  v_new_status text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'non authentifié';
  END IF;

  IF p_action NOT IN ('accept', 'reject') THEN
    RAISE EXCEPTION 'action inconnue';
  END IF;

  SELECT * INTO v_offer FROM offers WHERE id = p_offer_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'offre introuvable';
  END IF;

  SELECT seller_id INTO v_seller FROM listings WHERE id = v_offer.listing_id;
  IF v_seller IS NULL OR v_seller <> auth.uid() THEN
    RAISE EXCEPTION 'seul le vendeur peut répondre à cette offre';
  END IF;

  IF v_offer.status <> 'pending' THEN
    RAISE EXCEPTION 'cette offre n''est plus en attente';
  END IF;

  v_new_status := CASE WHEN p_action = 'accept' THEN 'accepted' ELSE 'rejected' END;

  UPDATE offers
  SET status = v_new_status,
      seller_read = true,
      buyer_read_status = false,
      updated_at = now()
  WHERE id = p_offer_id;

  RETURN json_build_object('success', true, 'status', v_new_status);
END;
$$;

-- ============ 3. Contre-offre vendeur (anti-fraude montant) ============

CREATE OR REPLACE FUNCTION seller_counter_offer(p_offer_id uuid, p_amount numeric, p_message text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_offer offers%ROWTYPE;
  v_seller uuid;
  v_price numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'non authentifié';
  END IF;

  SELECT * INTO v_offer FROM offers WHERE id = p_offer_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'offre introuvable';
  END IF;

  SELECT seller_id INTO v_seller FROM listings WHERE id = v_offer.listing_id;
  IF v_seller IS NULL OR v_seller <> auth.uid() THEN
    RAISE EXCEPTION 'seul le vendeur peut contre-proposer sur cette offre';
  END IF;

  IF v_offer.status <> 'pending' THEN
    RAISE EXCEPTION 'cette offre n''est plus en attente';
  END IF;

  SELECT price INTO v_price FROM listings WHERE id = v_offer.listing_id;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'montant de contre-offre invalide';
  END IF;
  IF v_price IS NOT NULL AND p_amount >= v_price THEN
    RAISE EXCEPTION 'la contre-offre doit être inférieure au prix de l''annonce';
  END IF;

  UPDATE offers
  SET status = 'countered',
      counter_amount = p_amount,
      counter_message = p_message,
      countered_at = now(),
      buyer_counter_read = false,
      seller_read = true,
      updated_at = now()
  WHERE id = p_offer_id;

  RETURN json_build_object('success', true);
END;
$$;

-- ============ 4. Retrait d'offre par l'acheteur ============

CREATE OR REPLACE FUNCTION buyer_withdraw_offer(p_offer_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'non authentifié';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM offers
    WHERE id = p_offer_id AND buyer_id = auth.uid() AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'offre introuvable ou non modifiable';
  END IF;

  UPDATE offers
  SET status = 'withdrawn', updated_at = now()
  WHERE id = p_offer_id AND buyer_id = auth.uid() AND status = 'pending';

  RETURN json_build_object('success', true);
END;
$$;

-- ============ 5. Policies resserrées ============

DROP POLICY IF EXISTS "Sellers can update offer status" ON offers;
DROP POLICY IF EXISTS "Buyers can withdraw pending offers" ON offers;

CREATE POLICY "Buyers can mark own offers read"
  ON offers FOR UPDATE
  TO authenticated
  USING (auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = buyer_id);

-- ============ 6. Grants EXECUTE des nouvelles fonctions ============

REVOKE EXECUTE ON FUNCTION seller_respond_offer(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION seller_respond_offer(uuid, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION seller_counter_offer(uuid, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION seller_counter_offer(uuid, numeric, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION buyer_withdraw_offer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION buyer_withdraw_offer(uuid) TO authenticated;
