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
- Lien permanent « Gérer mes cookies » dans le pied de page global (y compris accueil via ajout de `children` à LandingPage).
- Factures imprimables/PDF : acheteur/vendeur côte à côte, marque en en-tête/pied, noms et emails seulement.
- Vue admin « Suivi des commandes » (`/admin-orders`) : dépliables avec coordonnées cliquables, suivi colis (SendCloud), détail paiement Stripe, facture, recherche + filtre statut, litiges encadrés en rouge.
- États explicites attendus partout : paiement en attente/capturé, transfert échoué, remboursement, avoir ; jamais de spinner éternel (ex. Stripe Connect `past_due` → CTA de reprise).

## Decisions, constraints & rationale

- Système de consentement cookies RGPD/CNIL installé : gestionnaire centralisé, chargement des traceurs conditionné au consentement, choix datés + version de politique, validité 6 mois (182 j), re-bandeau sur expiration ou montée de version.
- Audit cookies : seuls traceurs = Supabase `sb-*` (exempt), `cart` (exempt), `language` (exempt), Google Ads `gtag.js` (AW-18126225757, bloqué derrière la catégorie marketing, désactivation explicite au refus), widget SendCloud (exempt). Pas d'outil analytics présent ; catégorie analytique créée pour l'avenir.
- Page publique `/politique-cookies` créée (fournisseurs et durées réels uniquement), ajoutée au pré-rendu SEO et au sitemap.
- Numérotation de facture à la volée `FAC-AAAAMM-XXXXXXXX` — non conforme au droit français ; NaturalHairMarket désigné émetteur, vendeur non émetteur légal.
- Commission 10 % via Stripe Connect ; pas de facture de commission séparée ; pas de parcours distinct particulier/pro.
- Suivi Stripe : 48 comptes vérifiés (21 actifs, 26 en attente d'action, 1 clé étrangère illisible) ; campagne de rappel Resend envoyée.
- **Campagne email d'excuses (problème technique résolu) à tous les utilisateurs** : envoi séquentiel ; journal des destinataires déjà servis en base sert de garantie anti-doublon (le verrou anti-doublon initial a été retiré car il bloquait la reprise à tort ; il enclenchait aussi l'envoi après la création du journal). Historique : 178 envoyés le 10 décembre, puis 201 après reconstitution du journal (profils 1–178 dans l'ordre de traitement, l'envoi étant strictement séquentiel) → **379 envoyés, 39 en attente**, quota quotidien Resend atteint de nouveau. Relance par l'utilisateur (« envoie la suite ») : la fonction n'envoie qu'aux non-destinataires. Contenu : excuses, confirmation rétablissement (navigation, commandes, paiements), remerciements, bouton retour site.
- Transferts hors EEE identifiés : Google et Stripe (USA, clauses contractuelles types à documenter) ; Supabase/SendCloud en Europe (région à confirmer).
- Priorités connues restantes : registre de numérotation persistant, factures de commission, coordonnées légales, TVA, avoirs, archivage, e-reporting, réconciliation Stripe.

## Open questions & assumptions

- Rôle juridique exact de NaturalHairMarket (mandataire, intermédiaire, revendeur ?) : conditionne émetteur légal et TVA.
- Fiabilité fiscale de `is_certified_salon` ; règles de commission, livraison, remboursement partiel, annulation à documenter.
- Conservation/inaltérabilité des factures ; calendrier facturation électronique française à valider avec un expert-comptable.
- Registre des traitements et mentions légales RGPD à compléter ; conformité finale à valider par un juriste.
- Suivi campagne Stripe : complétion des 26 vendeurs, aide au compte à clé étrangère, surveillance spam Resend.
- Campagne excuses : envoyer les 39 derniers emails au prochain créneau (quota réinitialisé) ; vérifier zéro doublon parmi les 379 premiers.
- Vérifier le bandeau/centre de préférences en conditions réelles (clics, mobile Android, parcours de paiement Stripe, déconnexion/reconnexion) — non testés en navigateur ; durée exacte de la clé `language` à confirmer dans le code.
- Trois erreurs de typage préexistantes (OfferAdmin, OrderAdmin, SellMyHair) hors périmètre cookies.
- Confirmer la région Supabase dans la console pour l'annonce des transferts de données.