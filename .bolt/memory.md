# Project memory

## Product intent & audience

- NaturalHairMarket : marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Couvre paiements marketplace (Stripe Connect), transferts aux vendeurs, commissions, génération de documents de transaction, envoi d'emails transactionnels via Resend (offres, rappels d'action).
- Audit de conformité comptable et juridique française mené (constat, sans modification de code).

## Brand personality & voice

- Marque « NaturalHairMarket », communications factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence.

## Visual design & UX direction

- Factures imprimables/PDF : acheteur et vendeur côte à côte, marque en en-tête/pied ; noms et emails seulement.
- Futures vues de facturation : type de document (vente, commission, avoir), statut (particulier/pro), infos légales, référence de transaction, lien paiement.
- États explicites attendus : paiement en attente, capturé, transfert échoué, remboursement, avoir.
- Statuts vendeur Stripe Connect : distinguer « vérification en cours » vs « action requise » (message « inscription incomple » + CTA de reprise, jamais de spinner éternel) ; accès « Gérer mes informations bancaires » vers dashboard Stripe.
- Nouvelle vue admin « Suivi des commandes » (`/admin-orders`, bouton dans la section admin du profil) : liste chronologique des commandes, dossier dépliable par commande avec coordonnées acheteur/vendeur (email/téléphone cliquables, adresses), suivi colis (transporteur, tracking, SendCloud, dates expédition/livraison, adresse ou point relais), détail paiement (total, montant vendeur, commission, port, date de capture, refs Stripe), facture (référence, n° commande, dates clés). Recherche (nom, email, tracking, facture, paiement) + filtre par statut ; litiges ouverts encadrés en rouge avec motif affiché.

## Decisions, constraints & rationale

- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` (8 caractères de l'ID transaction), sans registre persistant — non conforme au droit français.
- L'en-tête désigne NaturalHairMarket comme émetteur ; le vendeur n'est pas l'émetteur légal des factures de vente.
- Profils Supabase riches (nom, email, téléphone, adresse, pays, SIRET, statut de salon) désormais exploités dans la vue admin de suivi.
- Pas de parcours distinct particulier/pro ; `is_certified_salon` ne change pas le modèle de facturation.
- Commission 10 % via Stripe Connect (`application_fee_amount`, `transfer_data.destination`) ; pas de facture de commission séparée pour le vendeur.
- Webhooks couvrent transferts et paiements ; suivi des remboursements incomplet, pas d'avoir généré. Frais Stripe réels non récupérés, pas de réconciliation automatisée.
- Archivage légal, inaltérabilité, piste d'audit, facturation électronique/e-reporting non implémentés.
- Toute évolution doit préserver la séparation entre facture de vente du vendeur pro, facture de commission marketplace et documents des ventes entre particuliers.
- Correction Stripe Connect déployée : gestion de `past_due`/`disabled_reason` (message + bouton de reprise) au lieu d'un spinner.
- Sync Stripe → base : 48 comptes vérifiés (21 actifs, 26 en attente d'action vendeur, 1 compte illisible — clé d'accès étrangère). Campagne d'emails de rappel envoyée (26 emails, Resend + resync Stripe) ; délivrabilité à surveiller côté domaine d'envoi.
- Priorités déduites : registre de numérotation persistant, factures de commission, coordonnées légales, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne l'émetteur légal et la TVA.
- Quels vendeurs sont réellement professionnels, fiabilité fiscale de `is_certified_salon`.
- Règles de commission, livraison, remboursement partiel, annulation à documenter (bases comptables, avoirs).
- Conservation, stockage immuable et accès aux factures existantes à préciser.
- Calendrier de la réforme de facturation électronique française à valider avec un expert-comptable.
- Suivi post-campagne email : vérifier la complétion des exigences Stripe des 26 vendeurs, resynchroniser, aider le vendeur au compte à clé étrangère, surveiller le spam Resend.
- Vue admin de suivi des commandes récemment créée : vérifier son usage en conditions réelles (litiges, recherche) et son adéquation au traitement des problèmes.