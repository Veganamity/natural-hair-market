/*
# Réponse à la contre-offre : fonction dédiée uniquement

1. Security
- Suppression de la policy UPDATE « Buyers can respond to counter offers » : une policy par ligne
  ne limite pas les colonnes, un acheteur aurait pu modifier le montant d'une offre contée.
  La réponse de l'acheteur passe exclusivement par la fonction SECURITY DEFINER
  `respond_to_counter_offer` (créée dans la migration précédente), qui vérifie acheteur + statut.
- Nouvelle fonction `mark_counter_offer_read(offer_id uuid)` : SECURITY DEFINER, permet à
  l'acheteur de marquer la contre-offre comme lue (effacement du point de notification),
  sans pouvoir toucher à aucune autre colonne.
- EXECUTE retiré à PUBLIC/anon, donné à `authenticated` uniquement.
*/

DROP POLICY IF EXISTS "Buyers can respond to counter offers" ON offers;

CREATE OR REPLACE FUNCTION mark_counter_offer_read(p_offer_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE offers
  SET buyer_counter_read = true
  WHERE id = p_offer_id
    AND buyer_id = auth.uid()
    AND status = 'countered';
END;
$$;

REVOKE EXECUTE ON FUNCTION mark_counter_offer_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mark_counter_offer_read(uuid) TO authenticated;