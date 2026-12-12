# Project memory

## Product intent & audience

- NaturalHairMarket : marketplace de cheveux naturels mettant en relation acheteurs et vendeurs particuliers ou salons professionnels.
- Couvre paiements marketplace (Stripe Connect), transferts aux vendeurs, commissions, génération de documents de transaction, emails transactionnels via Resend.
- Frontend Vite/React/TypeScript/Tailwind (Bolt), backend Supabase, hébergement OVH (config Netlify). ~418 utilisateurs au total.

## Brand personality & voice

- Communications factuelles et précises ; sujets juridiques/fiscaux formulés avec prudence ; aucune déclaration de conformité RGPD sans vérification réelle.

## Visual design & UX direction

- Bandeau cookies responsive à 3 boutons d'égale visibilité (Tout accepter / Tout refuser / Personnaliser), aucun choix présélectionné.
- Centre de préférences à 4 catégories (nécessaires verrouillées, analytiques, marketing, personnalisation) affichant finalité, services, durées, état.
- Lien permanent « Gérer mes cookies » dans le pied de page global (y compris accueil via `children` sur LandingPage).
- Factures imprimables/PDF : acheteur/vendeur côte à côte, marque en en-tête/pied, noms et emails seulement.
- Vue admin « Suivi des commandes » (`/admin-orders`) : dépliables, coordonnées cliquables, suivi SendCloud, détail Stripe, facture, recherche + filtre statut, litiges encadrés en rouge.
- États explicites partout (paiement en attente/capturé, transfert échoué, remboursement, avoir) ; jamais de spinner éternel (ex. Stripe Connect `past_due` → CTA de reprise).
- Badges sans violet ; i18n FR/EN + ES/DE partiels avec repli français ; fonction de traduction sans paramètres interpolés.
- Formulaire de dépôt d'annonce : encadré « Avant de déposer votre annonce » en tête avec les consignes de préparation (attacher avec élastiques le long de la mèche, coupe d'un seul tenant élastique en place idéalement par un professionnel, lavage/séchage naturel avant expédition, mesure à plat du premier au dernier élastique, pesée en grammes à la balance de cuisine) ; rappel que poids et longueur sont les deux informations les plus importantes. Traduit FR/EN, autres langues repli français.

## Decisions, constraints & rationale

- Consentement cookies RGPD/CNIL : gestionnaire centralisé, traceurs conditionnés au consentement, choix datés + version, validité 6 mois (182 j), re-bandeau sur expiration/montée de version.
- Audit cookies : seuls traceurs = Supabase `sb-*`, `cart`, `language` (exempts), Google Ads `gtag.js` (AW-18126225757, bloqué derrière marketing, désactivé au refus), widget SendCloud (exempt). Pas d'analytics présent ; catégorie analytique créée pour l'avenir.
- Page publique `/politique-cookies` (fournisseurs et durées réels uniquement), dans le pré-rendu SEO et le sitemap.
- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` — non conforme au droit français ; NaturalHairMarket désigné émetteur, vendeur non émetteur légal.
- Commission 10 % via Stripe Connect ; pas de facture de commission séparée ; pas de parcours distinct particulier/pro.
- Suivi Stripe : 48 comptes vérifiés (21 actifs, 26 en attente d'action, 1 clé étrangère illisible) ; campagne de rappel Resend envoyée.
- Campagne email d'excuses : envoi séquentiel, journal des destinataires en base comme garantie anti-doublon (verrou initial retiré car il bloquait la reprise). Historique : 178 + 201 → 379 envoyés, 39 en attente, quota Resend atteint ; la fonction n'envoie qu'aux non-destinataires. Contenu : excuses, confirmation rétablissement, remerciements, bouton retour site.
- **Contre-offre vendeur livrée** : sur une offre en attente, le vendeur propose un autre prix ; l'acheteur est notifié (email + point dans « Mes offres ») et peut accepter (paiement et commission recalculés) ou refuser (offre initiale reste en attente). Réponse via fonction sécurisée en base uniquement — pas de mise à jour directe côté client (anti-fraude sur le montant, marquage « lu » inclus).
- **Aucune messagerie acheteur–vendeur** : choix produit délibéré. Les offres acheteur sont un prix seul (jamais eu de champ message) ; le champ message optionnel de la contre-offre vendeur a été retiré du site et de l'email. La contre-offre est désormais prix uniquement, aucun échange écrit possible sur la plateforme.
- Transferts hors EEE : Google et Stripe (USA, clauses contractuelles types à documenter) ; Supabase/SendCloud en Europe (région à confirmer).
- Priorités restantes : registre de numérotation persistant, factures de commission, coordonnées légales, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne émetteur légal et TVA.
- Fiabilité fiscale de `is_certified_salon` ; règles de commission, livraison, remboursement partiel, annulation à documenter.
- Conservation/inaltérabilité des factures ; calendrier facturation électronique française à valider avec un expert-comptable.
- Registre des traitements et mentions légales RGPD à compléter ; conformité finale à valider par un juriste.
- Suivi campagne Stripe : complétion des 26 vendeurs, aide au compte à clé étrangère, surveillance spam Resend.
- Campagne excuses : envoyer les 39 derniers emails au prochain créneau (quota réinitialisé) ; vérifier zéro doublon parmi les 379 premiers.
- Contre-offre (désormais sans message) : test réel à deux comptes (offre → contre-offre → acceptation/refus) avant annonce aux vendeurs.
- Vérifier le bandeau/centre de préférences en conditions réelles (clics, mobile Android, parcours de paiement Stripe, déconnexion/reconnexion) ; durée exacte de la clé `language` à confirmer.
- Trois erreurs de typage préexistantes (OfferAdmin, OrderAdmin, SellMyHair) hors périmètre cookies.
- Confirmer la région Supabase dans la console pour l'annonce des transferts de données.