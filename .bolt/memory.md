# Project memory

## Product intent & audience

- NaturalHairMarket : marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Couvre paiements marketplace (Stripe Connect), transferts aux vendeurs, commissions, génération de documents de transaction.
- Un audit de conformité comptable et juridique française a été mené (constat, sans modification de code).

## Brand personality & voice

- Marque « NaturalHairMarket », positionnement marketplace de cheveux naturels.
- Communications factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence.

## Visual design & UX direction

- Factures imprimables/PDF : acheteur et vendeur côte à côte, détail prix, livraison, commission ; marque en en-tête/pied de page ; noms et emails seulement.
- Futures vues de facturation : type de document (vente, commission, avoir), statut (particulier/pro), informations légales, référence de transaction, lien paiement.
- Prévoir des états explicites : paiement en attente, capturé, transfert échoué, remboursement, avoir.
- Statuts de compte vendeur (Stripe Connect) : distinguer « vérification en cours » (spinner acceptable) vs « action requise du vendeur » (message « inscription incomplète » + CTA de reprise d'inscription, jamais de spinner éternel). Les vendeurs peuvent aussi accéder à « Gérer mes informations bancaires » pour voir dans le dashboard Stripe ce qui est demandé.

## Decisions, constraints & rationale

- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` (8 premiers caractères de l'ID de transaction) ; aucun registre persistant — non conforme à la numérotation française.
- L'en-tête désigne NaturalHairMarket comme émetteur ; le vendeur n'est pas l'émetteur légal des factures de vente.
- Profils Supabase riches (`full_name`, email, téléphone, adresse, pays, SIRET, statut de salon) sous-exploités dans les documents.
- Pas de parcours distinct particulier/pro ; `is_certified_salon` ne change pas le modèle de facturation.
- Commission 10 % via Stripe Connect (`application_fee_amount`, `transfer_data.destination`) ; pas de facture de commission séparée pour le vendeur.
- Webhooks couvrent transferts (créés/échoués) et paiements ; suivi des remboursements incomplet, pas d'avoir généré.
- Frais Stripe réels non récupérés ; pas de réconciliation automatisée Stripe/transaction/commission/transfert.
- Archivage légal, inaltérabilité, piste d'audit, facturation électronique/e-reporting non implémentés.
- Priorités déduites : registre et numérotation persistante, factures de commission, coordonnées légales complètes, distinction des statuts, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.
- Correction Stripe Connect déployée : gestion de `past_due` et `disabled_reason` (affichage « inscription incomplète » + bouton de reprise) au lieu d'un spinner éternel pour les comptes non gérés par `currently_due` seul.
- Toute évolution doit préserver la séparation entre facture de vente du vendeur pro, facture de commission de la marketplace et documents des ventes entre particuliers.
- Synchronisation Stripe → base exécutée (48 comptes vérifiés) : 21 comptes actifs (dont 8 fraîchement validés mais non enregistrés côté app), 26 réellement en attente d'action vendeur (documents Stripe manquants, souvent pièce d'identité), 1 compte illisible (créé avec une autre clé d'accès, doit reprendre son inscription). La validation des comptes ne peut être faite que par Stripe — l'app se contente de refléter le statut réel.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne l'émetteur légal et la TVA ; identité légale à confirmer.
- Quels vendeurs sont réellement professionnels, quelles preuves collectées, fiabilité fiscale de `is_certified_salon`.
- Règles de commission, livraison, remboursement partiel et annulation à documenter (bases comptables, avoirs).
- Conservation, stockage immuable et accès aux factures existantes à préciser.
- Calendrier/périmètre de la réforme de facturation électronique française à valider avec un expert-comptable.
- Conclusions de conformité = constat technique initial, à confirmer juridiquement.
- Suivi post-déploiement : vérifier que les 26 vendeurs concernés voient le CTA de reprise, complètent leurs exigences Stripe, puis resynchroniser. Le 1 compte à clé étrangère nécessite une reprise d'inscription.