# Project memory

## Product intent & audience

- NaturalHairMarket est une marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Le système couvre les paiements marketplace (Stripe Connect), les transferts aux vendeurs, les commissions et la génération de documents de transaction.
- Un audit de conformité comptable et juridique française a été mené (constat, sans modification de code).

## Brand personality & voice

- Marque « NaturalHairMarket », positionnement marketplace de cheveux naturels.
- Communications d'audit factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence.

## Visual design & UX direction

- Factures imprimables/PDF : acheteur et vendeur côte à côte, détail prix, livraison, commission ; marque en en-tête/pied de page ; noms et emails seulement.
- Futures vues de facturation : type de document (vente, commission, avoir), statut (particulier/pro), informations légales, référence de transaction, lien paiement.
- Prévoir des états explicites : paiement en attente, capturé, transfert échoué, remboursement, avoir.
- Statuts de compte bancaire vendeur ( Stripe Connect ) : distinguer clairement « vérification en cours » (spinner acceptable) vs « action requise du vendeur » (état bloquant avec CTA de reprise d'inscription, pas de spinner éternel).

## Decisions, constraints & rationale

- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` (8 premiers caractères de l'ID de transaction) ; aucun registre persistant ni séquence — non conforme à la numérotation française.
- L'en-tête désigne NaturalHairMarket comme émetteur ; le vendeur n'est pas l'émetteur légal des factures de vente.
- Profils Supabase riches (`full_name`, email, téléphone, adresse, pays, SIRET, statut de salon) sous-exploités dans les documents.
- Pas de parcours distinct particulier/pro ; `is_certified_salon` ne change pas le modèle de facturation.
- Commission 10 % via Stripe Connect (`application_fee_amount`, `transfer_data.destination`) ; aucune facture de commission séparée pour le vendeur.
- Webhooks couvrent transferts (créés/échoués) et paiements ; suivi des remboursements incomplet, pas d'avoir généré.
- Frais Stripe réels non récupérés ; pas de réconciliation automatisée Stripe/transaction/commission/transfert.
- Archivage légal, inaltérabilité, piste d'audit, facturation électronique/e-reporting non implémentés.
- Priorités déduites : registre et numérotation persistante, factures de commission, coordonnées légales complètes, distinction des statuts, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.
- Corrections Stripe Connect déployées : la logique de statut (fonction de vérification au chargement du profil + webhook `account.updated`) ne gérait que `currently_due` et classait les comptes en `past_due` (exigences en retard) ou refusés comme « pending » indéfiniment. Corrigé pour gérer `past_due` et `disabled_reason` : affichage « inscription incomplète » avec bouton de reprise au lieu d'un spinner éternel. ~26 vendeurs étaient bloqués en « pending » pour cette raison.
- Toute évolution doit préserver la séparation entre facture de vente du vendeur pro, facture de commission de la marketplace et documents des ventes entre particuliers.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne l'émetteur légal et la TVA ; identité légale à confirmer (raison sociale, SIREN/SIRET, TVA intracom, régime).
- Quels vendeurs sont réellement professionnels, quelles preuves collectées, et fiabilité fiscale de `is_certified_salon`.
- Règles de commission, livraison, remboursement partiel et annulation à documenter (bases comptables, avoirs).
- Conservation, stockage immuable et accès aux factures existantes à préciser.
- Calendrier/périmètre de la réforme de facturation électronique française à valider avec un expert-comptable.
- Conclusions de conformité = constat technique initial, à confirmer juridiquement.
- Suivi : vérifier après déploiement que les vendeurs bloqués en `past_due` voient bien le CTA de reprise et complètent leurs exigences Stripe (pièce d'identité, etc.).