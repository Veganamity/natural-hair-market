/*
# Journal des destinataires des campagnes d'emails administrateurs

1. Nouvelles tables
- `admin_email_recipients` : un enregistrement par destinataire d'une campagne.
  - `batch_id` (text) : identifiant de la campagne (référence admin_email_batches.id).
  - `email` (text) : adresse du destinataire.
  - `user_id` (uuid) : identifiant du profil correspondant.
  - `sent_at` (timestamptz, défaut now()).
  - Clé primaire composite (batch_id, email) : empêche tout double envoi à une même adresse.
2. Objectif
- Permettre à la fonction d'envoi de reprendre une campagne interrompue (quota journalier)
  en n'envoyant qu'aux adresses qui n'ont pas déjà reçu le message.
3. Sécurité
- RLS activée ; aucune policy : accès réservé à `service_role` (fonctions serveur uniquement).
- GRANT SELECT/INSERT sur la table à `service_role` uniquement.
*/

CREATE TABLE IF NOT EXISTS admin_email_recipients (
  batch_id text NOT NULL,
  email text NOT NULL,
  user_id uuid,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (batch_id, email)
);

ALTER TABLE admin_email_recipients ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON admin_email_recipients TO service_role;
