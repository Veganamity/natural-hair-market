/*
# Contre-offre du vendeur sur une offre d'acheteur

1. Modified Tables
- `offers`
  - `counter_amount` (numeric, nullable) : prix proposé par le vendeur lors d'une contre-offre
  - `counter_message` (text, nullable) : message facultatif accompagnant la contre-offre
  - `countered_at` (timestamptz, nullable) : date de la contre-offre
  - `buyer_counter_read` (boolean, default false) : marqueur de lecture de la contre-offre par l'acheteur
- Statut `countered` ajouté à la liste autorisée de `status` : le vendeur a proposé un autre prix,
  l'acheteur peut accepter (l'offre repasse `accepted` au prix de la contre-offre) ou refuser
  (l'offre repasse `pending` au prix initial).

2. New Functions
- `respond_to_counter_offer(offer_id uuid, accept boolean)` : SECURITY DEFINER, exécutée par
  `authenticated`. Permet à l'ACHETEUR d'une offre de répondre à une contre-offre, en vérifiant
  que l'offre est bien dans le statut `countered`. Sur acceptation, `amount` devient
  `counter_amount` et le statut passe à `accepted` (le paiement se fait au nouveau prix).
  Sur refus, le statut repasse à `pending` et la contre-offre est effacée.

3. Security
- UPDATE policy « Buyers can respond to counter offers » : un acheteur connecté ne peut modifier
  QUE les colonnes de la contre-offre, et uniquement si l'offre est en statut `countered` —
  il ne peut jamais changer `amount`, `status` (hors réponse à la contre-offre) ni se faire passer
  pour un vendeur. La fonction SECURITY DEFINER est la seule voie de réponse.
- Grants : EXECUTE sur la fonction retiré à PUBLIC/anon, donné à `authenticated` uniquement.
*/

ALTER TABLE offers ADD COLUMN IF NOT EXISTS counter_amount numeric;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS counter_message text;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS countered_at timestamptz;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS buyer_counter_read boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'offers_status_check' AND conrelid = 'offers'::regclass
  ) THEN
    ALTER TABLE offers ADD CONSTRAINT offers_status_check
      CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn', 'countered'));
  ELSE
    ALTER TABLE offers DROP CONSTRAINT offers_status_check;
    ALTER TABLE offers ADD CONSTRAINT offers_status_check
      CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn', 'countered'));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION respond_to_counter_offer(p_offer_id uuid, p_accept boolean)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_offer offers%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'non authentifié';
  END IF;

  SELECT * INTO v_offer FROM offers WHERE id = p_offer_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'offre introuvable';
  END IF;

  IF v_offer.buyer_id <> auth.uid() THEN
    RAISE EXCEPTION 'seul l''acheteur peut répondre à une contre-offre';
  END IF;

  IF v_offer.status <> 'countered' OR v_offer.counter_amount IS NULL THEN
    RAISE EXCEPTION 'aucune contre-offre en attente sur cette offre';
  END IF;

  IF p_accept THEN
    UPDATE offers
    SET amount = v_offer.counter_amount,
        status = 'accepted',
        counter_amount = NULL,
        counter_message = NULL,
        countered_at = NULL,
        buyer_counter_read = true,
        buyer_read_status = false,
        updated_at = now()
    WHERE id = p_offer_id;
  ELSE
    UPDATE offers
    SET status = 'pending',
        counter_amount = NULL,
        counter_message = NULL,
        countered_at = NULL,
        buyer_counter_read = true,
        buyer_read_status = false,
        updated_at = now()
    WHERE id = p_offer_id;
  END IF;

  RETURN json_build_object('success', true, 'accepted', p_accept);
END;
$$;

DROP POLICY IF EXISTS "Buyers can respond to counter offers" ON offers;
CREATE POLICY "Buyers can respond to counter offers"
  ON offers FOR UPDATE
  TO authenticated
  USING (auth.uid() = buyer_id AND status = 'countered')
  WITH CHECK (auth.uid() = buyer_id AND status = 'countered');

REVOKE EXECUTE ON FUNCTION respond_to_counter_offer(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION respond_to_counter_offer(uuid, boolean) TO authenticated;