/*
# Espace d'échange litige : messagerie acheteur / vendeur / admin avec photos

1. Contexte
- À l'ouverture d'un litige (table `transactions`, statut "disputed"), l'acheteur, le vendeur
  et l'administratrice doivent pouvoir échanger sur le problème, avec possibilité de joindre
  des photos (preuves de l'état de la commande).
- Il s'agit d'une messagerie limitée au litige : aucune messagerie générale acheteur-vendeur.

2. New Tables
- `dispute_messages`
  - `id` (uuid, primary key) : identifiant du message
  - `transaction_id` (uuid, not null, FK -> transactions ON DELETE CASCADE) : litige concerné
  - `sender_id` (uuid, not null, FK -> profiles ON DELETE CASCADE) : auteur du message
  - `body` (text, not null, default '') : contenu du message
  - `photo_paths` (text[] , not null, default '{}') : chemins des photos dans le bucket privé
  - `created_at` (timestamptz, not null, default now()) : date d'envoi

3. Security
- RLS activé sur `dispute_messages`.
- SELECT accordé à `authenticated` avec politique : uniquement les parties du litige
  (acheteur ou vendeur de la transaction) ou l'administratrice (email dédié).
- Aucun INSERT/UPDATE/DELETE direct pour les clients : les écritures passent par la fonction
  Edge `dispute-messages` (service_role), qui vérifie l'auteur et notifie par e-mail.
- Grant SELECT/INSERT sur `dispute_messages` pour `service_role` (utilisé par la fonction Edge).
- Bucket de stockage privé `dispute-attachments` créé (photos de litige).
- Politiques storage : lecture et envoi réservés aux parties du litige (dossier nommé d'après
  l'identifiant de transaction) ou à l'administratrice.

4. Notes
- Aucune donnée existante n'est modifiée ; changement purement additif.
- L'accès admin se base sur l'email administrateur déjà utilisé dans l'application.
*/

CREATE TABLE IF NOT EXISTS dispute_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '',
  photo_paths text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dispute_messages_transaction
  ON dispute_messages (transaction_id, created_at);

ALTER TABLE dispute_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON dispute_messages TO authenticated;
GRANT SELECT, INSERT ON dispute_messages TO service_role;

DROP POLICY IF EXISTS "dispute_messages_select_participants" ON dispute_messages;
CREATE POLICY "dispute_messages_select_participants" ON dispute_messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.id = dispute_messages.transaction_id
      AND (t.buyer_id = auth.uid() OR t.seller_id = auth.uid())
  )
  OR EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.email = 'stephaniebuisson1115@gmail.com'
  )
);

-- Bucket privé pour les photos jointes aux litiges
INSERT INTO storage.buckets (id, name, public)
VALUES ('dispute-attachments', 'dispute-attachments', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "dispute_attachments_read_participants" ON storage.objects;
CREATE POLICY "dispute_attachments_read_participants" ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'dispute-attachments'
  AND (
    EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id::text = (storage.foldername(name))[1]
        AND (t.buyer_id = auth.uid() OR t.seller_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.email = 'stephaniebuisson1115@gmail.com'
    )
  )
);

DROP POLICY IF EXISTS "dispute_attachments_upload_participants" ON storage.objects;
CREATE POLICY "dispute_attachments_upload_participants" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'dispute-attachments'
  AND (
    EXISTS (
      SELECT 1 FROM transactions t
      WHERE t.id::text = (storage.foldername(name))[1]
        AND (t.buyer_id = auth.uid() OR t.seller_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.email = 'stephaniebuisson1115@gmail.com'
    )
  )
);
