/*
# Dispute return flow (suivi de retour obligatoire avant remboursement)

1. Modified Tables
- `transactions` : ajout de 4 colonnes pour gérer le retour de l'article dans un litige
  - `return_requested_at` (timestamptz, nullable) : date à laquelle l'administrateur a demandé le renvoi de l'article au vendeur.
  - `return_tracking_number` (text, nullable) : numéro de suivi du colis de retour fourni par l'acheteur.
  - `return_carrier` (text, nullable) : transporteur du retour (optionnel).
  - `return_shipped_at` (timestamptz, nullable) : date d'enregistrement du suivi de retour.
2. Security
- Aucun changement de RLS : la table a déjà RLS activé et des policies par rôle.
- Aucun nouveau grant nécessaire : les grants existants sont au niveau table et couvrent les nouvelles colonnes.
3. Notes
- Le remboursement d'un litige en faveur de l'acheteur exige désormais, côté serveur,
  soit un numéro de suivi de retour, soit une confirmation explicite de l'administrateur (contournement volontaire).
*/

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS return_requested_at timestamptz;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS return_tracking_number text;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS return_carrier text;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS return_shipped_at timestamptz;
