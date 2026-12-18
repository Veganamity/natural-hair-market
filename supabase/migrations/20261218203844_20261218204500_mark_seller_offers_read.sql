/*
# Accusé de lecture vendeur sur les offres reçues

1. Contexte
- La migration précédente a retiré au vendeur toute écriture directe sur `offers`.
  Le marquage « seller_read » des offres reçues (effacement du point de notification)
  doit donc passer par une fonction SECURITY DEFINER.

2. New Functions
- `mark_seller_offers_read(p_offer_ids uuid[])` : marque `seller_read = true` sur les
  offres listées, UNIQUEMENT si l'appelant est le vendeur de l'annonce liée.
- EXECUTE retiré à PUBLIC/anon, donné à `authenticated` uniquement.
*/

CREATE OR REPLACE FUNCTION mark_seller_offers_read(p_offer_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'non authentifié';
  END IF;

  UPDATE offers o
  SET seller_read = true
  WHERE o.id = ANY(p_offer_ids)
    AND EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = o.listing_id AND l.seller_id = auth.uid()
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION mark_seller_offers_read(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mark_seller_offers_read(uuid[]) TO authenticated;
