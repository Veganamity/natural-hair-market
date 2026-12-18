# Project memory

## Product intent & audience

- NaturalHairMarket : marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Couvre paiements marketplace (Stripe Connect), transferts aux vendeurs, commissions, génération de documents de transaction, emails transactionnels via Resend.
- Frontend Vite/React/TypeScript/Tailwind (Bolt), backend Supabase, hébergement OVH (config Netlify). ~418 utilisateurs au total.

## Brand personality & voice

- Communications factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence ; aucune déclaration de conformité RGPD sans vérification réelle.

## Visual design & UX direction

- Bandeau cookies responsive à 3 boutons d'égale visibilité ; centre de préférences à 4 catégories ; lien permanent « Gérer mes cookies » en pied de page.
- Factures imprimables/PDF : acheteur/vendeur côte à côte, marque en en-tête/pied, noms et emails seulement.
- Vue admin `/admin-orders` : dépliables, suivi SendCloud, détail Stripe, facture, recherche + filtre statut, litiges encadrés en rouge.
- États explicites partout (paiement en attente/capturé, transfert échoué, remboursement, avoir) ; jamais de spinner éternel (ex. Stripe Connect `past_due` → CTA de reprise).
- Badges sans violet ; i18n FR/EN + ES/DE/AR partiels avec repli français ; traduction sans paramètres interpolés.
- Formulaire de dépôt d'annonce : encadré de préparation (élastiques le long de la mèche, coupe d'un seul tenant, lavage/séchage naturel, mesure à plat, pesée en grammes) ; poids et longueur = informations les plus importantes. Traduit FR/EN, repli français ailleurs.

## Decisions, constraints & rationale

- Consentement cookies RGPD/CNIL : gestionnaire centralisé, choix datés + version, validité 6 mois (182 j), re-bandeau sur expiration/montée de version. Seuls traceurs : Supabase `sb-*`, `cart`, `language` (exempts), Google Ads `gtag.js` (bloqué derrière marketing), widget SendCloud (exempt). Page publique `/politique-cookies` dans le pré-rendu SEO et le sitemap.
- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` — non conforme au droit français ; NaturalHairMarket désigné émetteur, vendeur non émetteur légal.
- Commission 10 % via Stripe Connect ; pas de facture de commission séparée ; pas de parcours distinct particulier/pro.
- Suivi Stripe : 48 comptes vérifiés (21 actifs, 26 en attente d'action, 1 clé étrangère illisible) ; campagne de rappel Resend envoyée.
- Campagne email d'excuses : envoi séquentiel, journal anti-doublon en base ; 379 envoyés, 39 en attente (quota Resend atteint).
- Contre-offre vendeur livrée : prix uniquement, sans champ message ; réponse via fonction sécurisée en base uniquement (anti-fraude sur le montant). Notification acheteur, acceptation recalcule paiement et commission.
- **Aucune messagerie acheteur–vendeur** : choix produit délibéré.
- **Audit i18n/SEO anglais (fait)** : FR et EN complets (750 textes chacun). SEO 100 % français : changement de langue à la volée sans URL anglaise, pré-rendu/sitemap/balises en français.
- **Positionnement SEO multilingue expliqué à l'utilisateur** : des pages dupliquées FR/EN avec URLs distinctes ne sont pas pénalisées si balises `hreflang` correctes, contenu anglais rédigé (pas traduit mot à mot), balises titre/description et sitemap propres à chaque version. Pratique standard des sites multilingues.
- Transferts hors EEE : Google et Stripe (USA, clauses contractuelles types à documenter) ; Supabase/SendCloud en Europe (région à confirmer).
- Priorités restantes : registre de numérotation persistant, factures de commission, coordonnées légales, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne émetteur légal et TVA.
- Fiabilité fiscale de `is_certified_salon` ; règles de commission, livraison, remboursement partiel, annulation à documenter.
- Conservation/inaltérabilité des factures ; calendrier facturation électronique française à valider avec un expert-comptable.
- Registre des traitements et mentions légales RGPD à compléter ; conformité finale à valider par un juriste.
- Suivi campagne Stripe : complétion des 26 vendeurs, aide au compte à clé étrangère, surveillance spam Resend.
- Campagne excuses : envoyer les 39 derniers emails (quota réinitialisé) ; vérifier zéro doublon.
- **Chantier SEO anglais** : question posée à l'utilisateur (« voulez-vous que je lance ce chantier ? ») ; en attente de sa réponse pour créer les URL anglaises pré-écrites avec hreflang.
- Contre-offre : test réel à deux comptes avant annonce aux vendeurs.
- Vérifier bandeau/centre de préférences en conditions réelles ; durée exacte de la clé `language` à confirmer.
- Trois erreurs de typage préexistantes (OfferAdmin, OrderAdmin, SellMyHair) hors périmètre cookies.
- Confirmer la région Supabase pour l'annonce des transferts de données.