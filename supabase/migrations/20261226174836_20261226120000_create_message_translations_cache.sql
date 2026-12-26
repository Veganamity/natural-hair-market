/*
# Cache des traductions de messages (messagerie acheteur–vendeur)

1. Explication en langage simple
   - La messagerie d'échange entre acheteur et vendeur va proposer une traduction
     automatique des messages rédigés dans une autre langue que celle du lecteur.
   - Pour éviter de demander un service de traduction externe à chaque consultation
     (coût, lenteur, limites de débit), chaque traduction produite est mémorisée.
   - Cette migration crée la table qui mémorise ces traductions.

2. Nouvelle table
   - `message_translations`
     - `id` (uuid, clé primaire, généré automatiquement)
     - `message_id` (uuid, référence le message concerné, suppression en cascade si le
       message disparaît)
     - `lang` (text, code de langue cible : fr, en, it, es…)
     - `text` (text, message traduit)
     - `source_lang` (text, langue détectée du message d'origine)
     - `created_at` (horodatage)
   - Contrainte d'unicité sur (`message_id`, `lang`) : une seule traduction par message
     et par langue ; les écritures répétées mettent à jour au lieu de dupliquer.
   - Index sur `message_id` pour la lecture rapide.

3. Sécurité
   - RLS activée : aucun accès direct depuis le navigateur (aucune policy d'accès
     client) — la lecture et l'écriture passent exclusivement par la fonction Edge
     `transaction-messages`, qui utilise le rôle de service.
   - GRANT SELECT/INSERT/UPDATE à `service_role` uniquement.

4. Notes
   - Le contenu traduit est dérivé des messages existants ; aucune donnée nouvelle
     sensible. Suppression en cascade avec la discussion, rien à purger manuellement.
*/

CREATE TABLE IF NOT EXISTS message_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES dispute_messages(id) ON DELETE CASCADE,
  lang text NOT NULL,
  text text NOT NULL,
  source_lang text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, lang)
);

CREATE INDEX IF NOT EXISTS message_translations_message_id_idx
  ON message_translations (message_id);

ALTER TABLE message_translations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON message_translations TO service_role;
