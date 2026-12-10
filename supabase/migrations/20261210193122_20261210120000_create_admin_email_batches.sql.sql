/*
# Table de suivi des envois d'emails administrateurs

1. Nouvelles tables
- `admin_email_batches` : journal des campagnes d'emails administrateurs déjà envoyées.
  - `id` (text, clé primaire) : identifiant unique de la campagne (ex. "apology-technical-issue-2026-12").
  - `sent_at` (timestamptz) : date d'envoi effectif.
  - `total_sent` (integer) : nombre d'emails envoyés avec succès.
  - `created_at` (timestamptz, défaut now()).
2. Objectif
- Garantir qu'un envoi groupé à tous les utilisateurs ne parte qu'UNE SEULE FOIS :
  la fonction d'envoi vérifie l'existence de la ligne avant d'envoyer et l'insère après succès (verrou anti-doublon).
3. Sécurité
- RLS activée ; aucune policy : la table n'est accessible que par `service_role` (fonctions serveur uniquement).
- GRANT SELECT/INSERT/UPDATE sur la table à `service_role` uniquement.
*/

CREATE TABLE IF NOT EXISTS admin_email_batches (
  id text PRIMARY KEY,
  sent_at timestamptz NOT NULL DEFAULT now(),
  total_sent integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_email_batches ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON admin_email_batches TO service_role;
