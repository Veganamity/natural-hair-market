# Project memory

## Product intent & audience

- NaturalHairMarket : marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Paiements marketplace (Stripe Connect), transferts vendeurs, commissions, documents de transaction, emails transactionnels via Resend.
- Frontend Vite/React/TypeScript/Tailwind (Bolt), backend Supabase, hébergement OVH (config Netlify). ~427 profils avec e-mail.

## Brand personality & voice

- Communications factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence ; aucune déclaration de conformité RGPD sans vérification réelle.

## Visual design & UX direction

- Bandeau cookies responsive à 3 boutons d'égale visibilité ; centre de préférences à 4 catégories ; lien permanent « Gérer mes cookies » en pied de page.
- Factures imprimables/PDF : acheteur/vendeur côte à côte, marque en en-tête/pied, noms et emails seulement.
- Vue admin `/admin-orders` : dépliables, suivi SendCloud, détail Stripe, recherche + filtre statut, litiges encadrés en rouge.
- États explicites partout (paiement en attente/capturé, transfert échoué, remboursement, avoir) ; jamais de spinner éternel.
- Badges sans violet ; traduction sans paramètres interpolés.
- Formulaire de dépôt d'annonce : encadré de préparation (élastiques, coupe d'un seul tenant, lavage/séchage naturel, mesure à plat, pesée en grammes) ; poids et longueur = informations clés.

## Decisions, constraints & rationale

- Consentement cookies RGPD/CNIL : gestionnaire centralisé, choix datés + version, validité 6 mois (182 j), re-bandeau sur expiration/montée de version. Traceurs : Supabase `sb-*`, `cart`, `language` (exempts), Google Ads `gtag.js` (bloqué derrière marketing), widget SendCloud (exempt). Page publique `/politique-cookies` dans le pré-rendu SEO et le sitemap.
- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` — non conforme au droit français ; NaturalHairMarket désigné émetteur.
- Commission 10 % via Stripe Connect ; pas de facture de commission séparée ; pas de parcours distinct particulier/pro.
- **Aucune messagerie acheteur–vendeur** : choix produit délibéré.
- **Pays des annonces restreint à l'Europe** (traçabilité vendeur exigée) : option « Autre » retirée des formulaires de création et modification d'annonce, ainsi que les pays non européens (Inde, Chine, Brésil). Suisse incluse dans la liste.
- **i18n** : FR, EN et IT complètes côté interface (750 textes chacune). Pages SEO pré-rendues : 4 anglaises (`/en`, `/en/marketplace`, `/en/sell-your-hair`, `/en/buy-european-hair`) et 4 italiennes (`/it`, `/it/marketplace`, `/it/vendi-i-tuoi-capelli`, `/it/compra-capelli-europei`) avec hreflang croisé à 3 langues (fr/en/it/x-default), routage généralisé par langue, sitemaps statique + dynamique mis à jour, langues déclarées dans index.html. Pages légales et admin restent en français. DE et ES partielles (~201 lignes) avec repli français ; drapeaux dans le sélecteur desktop/mobile.
- Transferts hors EEE : Google et Stripe (USA, clauses contractuelles types à documenter) ; Supabase/SendCloud en Europe (région à confirmer).
- **Sécurité contre-offre — faille corrigée** : écriture par colonne, fonctions dédiées en base vendeur/acheteur, montant verrouillé côté plateforme, anti-fraude imposant une contre-offre strictement inférieure au prix de l'annonce, acheteur seul habilité à répondre. Fonction d'accusé de lecture vendeur ajoutée.
- Campagne d'excuses terminée, zéro doublon (quota Resend réinitialisé, registre anti-doublon).
- Priorités restantes : registre de numérotation persistant, factures de commission, coordonnées légales, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.

## Open questions & assumptions

- **4 annonces existantes hors Europe** (3 « Autre », 1 « Chine ») créées avant la restriction : décision utilisateur en attente — laisser expirer, passer en inactive, ou corriger le pays si la vraie provenance est connue.
- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne émetteur légal et TVA.
- Fiabilité fiscale de `is_certified_salon` ; règles de livraison, remboursement partiel, annulation à documenter.
- Conservation/inaltérabilité des factures ; calendrier facturation électronique française à valider avec un expert-comptable.
- Registre des traitements et mentions légales RGPD à compléter ; conformité finale à valider par un juriste.
- Suivi Stripe : 24 comptes pleinement actifs, 28 en attente d'action vendeur (infos bancaires), 1 compte inaccessible (accès révoqué chez Stripe). Campagne de rappel Resend aux 28 non envoyée — accord utilisateur requis.
- Anti-fraude contre-offre : le bouton « Accepter » couvre le cas au prix affiché ; à surveiller côté UX.
- Vérifier bandeau/centre de préférences en conditions réelles ; durée exacte de la clé `language` à confirmer.
- Trois erreurs de typage préexistantes (OfferAdmin, OrderAdmin, SellMyHair) hors périmètre.
- Confirmer la région Supabase pour l'annonce des transferts de données.
- Vérifier dans quelques semaines que Google indexe les 4 URL anglaises et les 4 URL italiennes.