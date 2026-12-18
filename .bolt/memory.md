# Project memory

## Product intent & audience

- NaturalHairMarket : marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Paiements marketplace (Stripe Connect), transferts vendeurs, commissions, documents de transaction, emails transactionnels via Resend.
- Frontend Vite/React/TypeScript/Tailwind (Bolt), backend Supabase, hébergement OVH (config Netlify). ~418 utilisateurs.

## Brand personality & voice

- Communications factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence ; aucune déclaration de conformité RGPD sans vérification réelle.

## Visual design & UX direction

- Bandeau cookies responsive à 3 boutons d'égale visibilité ; centre de préférences à 4 catégories ; lien permanent « Gérer mes cookies » en pied de page.
- Factures imprimables/PDF : acheteur/vendeur côte à côte, marque en en-tête/pied, noms et emails seulement.
- Vue admin `/admin-orders` : dépliables, suivi SendCloud, détail Stripe, recherche + filtre statut, litiges encadrés en rouge.
- États explicites partout (paiement en attente/capturé, transfert échoué, remboursement, avoir) ; jamais de spinner éternel.
- Badges sans violet ; i18n FR/EN + ES/DE/AR partiels avec repli français ; traduction sans paramètres interpolés.
- Formulaire de dépôt d'annonce : encadré de préparation (élastiques, coupe d'un seul tenant, lavage/séchage naturel, mesure à plat, pesée en grammes) ; poids et longueur = informations clés.

## Decisions, constraints & rationale

- Consentement cookies RGPD/CNIL : gestionnaire centralisé, choix datés + version, validité 6 mois (182 j), re-bandeau sur expiration/montée de version. Traceurs : Supabase `sb-*`, `cart`, `language` (exempts), Google Ads `gtag.js` (bloqué derrière marketing), widget SendCloud (exempt). Page publique `/politique-cookies` dans le pré-rendu SEO et le sitemap.
- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` — non conforme au droit français ; NaturalHairMarket désigné émetteur.
- Commission 10 % via Stripe Connect ; pas de facture de commission séparée ; pas de parcours distinct particulier/pro.
- **Aucune messagerie acheteur–vendeur** : choix produit délibéré.
- **SEO anglais — approche partielle validée par l'utilisateur (livré)** : plutôt qu'une traduction intégrale, seules les 4 pages d'acquisition clés ont des URL anglaises pré-rendues : `/en` (accueil), `/en/marketplace`, `/en/sell-your-hair`, `/en/buy-european-hair`. Pages légales, admin et reste du site en français uniquement. Build : 18 pages FR + 4 EN, chacune avec titre/description/canonical propres, marqueur de langue anglaise et triple balise hreflang (FR/EN/défaut) des deux côtés. Sitemap statique et dynamique (fonction déployée) mis à jour avec les paires linguistiques + ajout de la page politique cookies. Visiteurs sur URL anglaise : site directement en anglais. Hébergement vérifié pour servir ces fichiers (fichier de redirections). Indexation Google : délai de quelques semaines, rien à faire côté utilisateur.
- Audit i18n antérieur : FR et EN complets côté interface (750 textes chacun) ; le SEO était 100 % français avant ce chantier.
- Transferts hors EEE : Google et Stripe (USA, clauses contractuelles types à documenter) ; Supabase/SendCloud en Europe (région à confirmer).
- Priorités restantes : registre de numérotation persistant, factures de commission, coordonnées légales, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne émetteur légal et TVA.
- Fiabilité fiscale de `is_certified_salon` ; règles de commission, livraison, remboursement partiel, annulation à documenter.
- Conservation/inaltérabilité des factures ; calendrier facturation électronique française à valider avec un expert-comptable.
- Registre des traitements et mentions légales RGPD à compléter ; conformité finale à valider par un juriste.
- Suivi Stripe : 48 comptes vérifiés (21 actifs, 26 en attente d'action, 1 clé étrangère illisible) ; campagne de rappel Resend envoyée, complétion à surveiller ; surveillance spam Resend.
- Campagne email d'excuses : envoi séquentiel avec journal anti-doublon en base ; 379 envoyés, 39 en attente (quota Resend atteint) — renvoyer et vérifier zéro doublon.
- Contre-offre vendeur (prix uniquement, réponse via fonction sécurisée en base, anti-fraude montant) : test réel à deux comptes avant annonce aux vendeurs.
- Vérifier bandeau/centre de préférences en conditions réelles ; durée exacte de la clé `language` à confirmer.
- Trois erreurs de typage préexistantes (OfferAdmin, OrderAdmin, SellMyHair) hors périmètre cookies.
- Confirmer la région Supabase pour l'annonce des transferts de données.
- Vérifier dans quelques semaines que Google indexe les 4 URL anglaises.