# Project memory

## Product intent & audience

- NaturalHairMarket : marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Couvre paiements marketplace (Stripe Connect), transferts aux vendeurs, commissions, génération de documents de transaction.
- Un audit de conformité comptable et juridique française a été mené (constat, sans modification de code).
- Envoi d'emails transactionnels via Resend : notifications d'offres aux vendeurs (montant, prix demandé, lien) et rappels d'action.

## Brand personality & voice

- Marque « NaturalHairMarket », positionnement marketplace de cheveux naturels.
- Communications factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence.

## Visual design & UX direction

- Factures imprimables/PDF : acheteur et vendeur côte à côte, détail prix, livraison, commission ; marque en en-tête/pied de page ; noms et emails seulement.
- Futures vues de facturation : type de document (vente, commission, avoir), statut (particulier/pro), informations légales, référence de transaction, lien paiement.
- Prévoir des états explicites : paiement en attente, capturé, transfert échoué, remboursement, avoir.
- Statuts de compte vendeur (Stripe Connect) : distinguer « vérification en cours » (spinner acceptable) vs « action requise du vendeur » (message « inscription incomplète » + CTA de reprise d'inscription, jamais de spinner éternel). Accès à « Gérer mes informations bancaires » vers le dashboard Stripe.
- Emails de rappel : bouton d'action amenant directement au profil vendeur pour reprendre l'inscription Stripe.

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
- Correction Stripe Connect déployée : gestion de `past_due` et `disabled_reason` (affichage « inscription incomplète » + bouton de reprise) au lieu d'un spinner éternel.
- Toute évolution doit préserver la séparation entre facture de vente du vendeur pro, facture de commission de la marketplace et documents des ventes entre particuliers.
- Synchronisation Stripe → base exécutée (48 comptes vérifiés) : 21 comptes actifs, 26 en attente d'action vendeur (souvent pièce d'identité manquante), 1 compte illisible (autre clé d'accès). Seul Stripe peut valider les comptes ; l'app reflète le statut réel.
- Campagne d'emails de rappel déployée et envoyée : fonction réutilisant Resend, avec resynchronisation Stripe avant envoi (26 emails envoyés, compte illisible exclu car non joignable tant que le compte n'est pas recréé). Les emails d'offres utilisent le même service, donc la délivrabilité est la même ; problèmes de spam à traiter côté configuration du domaine d'envoi.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne l'émetteur légal et la TVA ; identité légale à confirmer.
- Quels vendeurs sont réellement professionnels, quelles preuves collectées, fiabilité fiscale de `is_certified_salon`.
- Règles de commission, livraison, remboursement partiel et annulation à documenter (bases comptables, avoirs).
- Conservation, stockage immuable et accès aux factures existantes à préciser.
- Calendrier/périmètre de la réforme de facturation électronique française à valider avec un expert-comptable.
- Conclusions de conformité = constat technique initial, à confirmer juridiquement.
- Suivi post-campagne email : vérifier que les 26 vendeurs complètent leurs exigences Stripe puis resynchroniser ; aider le vendeur au compte à clé étrangère à reprendre son inscription ; surveiller la délivrabilité (spam) des emails Resend.