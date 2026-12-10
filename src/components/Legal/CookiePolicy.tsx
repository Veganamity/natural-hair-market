import { Shield, Lock, BarChart3, Megaphone, SlidersHorizontal } from 'lucide-react';
import { openCookiePreferences } from '../../consent/consentManager';

interface CookiePolicyProps {
  onNavigate?: (view: string) => void;
}

const CATEGORIES = [
  {
    icon: <Lock className="w-5 h-5" />,
    name: 'Cookies strictement nécessaires',
    consent: 'Non soumis à consentement (exemption légale)',
    items: [
      {
        name: 'Jetons de session Supabase (stockage local, clés préfixées « sb- »)',
        purpose: 'Maintenir votre connexion sécurisée à votre compte',
        provider: 'Supabase (hébergement de la base de données)',
        duration: 'Durée de la session ; jeton de rafraîchissement renouvelé périodiquement',
      },
      {
        name: 'Stockage local « cart »',
        purpose: 'Mémoriser le contenu de votre panier d’achat',
        provider: 'NaturalHairMarket',
        duration: 'Jusqu’à la passation de commande ou son vidage manuel',
      },
      {
        name: 'Mécanismes anti-fraude Stripe',
        purpose: 'Sécuriser les paiements (détection de la fraude)',
        provider: 'Stripe',
        duration: 'Fixée par Stripe (voir la politique cookies de Stripe)',
      },
    ],
  },
  {
    icon: <BarChart3 className="w-5 h-5" />,
    name: 'Cookies de mesure d’audience (analytiques)',
    consent: 'Soumis à consentement préalable',
    items: [
      {
        name: 'Aucun traceur analytique actif à ce jour',
        purpose: 'Catégorie réservée à un éventuel futur outil de statistiques',
        provider: '—',
        duration: '—',
      },
    ],
  },
  {
    icon: <Megaphone className="w-5 h-5" />,
    name: 'Cookies marketing (publicité)',
    consent: 'Soumis à consentement préalable',
    items: [
      {
        name: 'Google Ads / gtag.js (identifiant AW-18126225757)',
        purpose: 'Mesurer les conversions publicitaires et afficher des annonces pertinentes',
        provider: 'Google ( googletagmanager.com — transferts possibles hors Union européenne, encadrés par les clauses contractuelles types et le Data Privacy Framework)',
        duration: 'Selon les cookies déposés par Google Ads, généralement 30 jours à 24 mois',
      },
    ],
  },
  {
    icon: <SlidersHorizontal className="w-5 h-5" />,
    name: 'Cookies de personnalisation',
    consent: 'Soumis à consentement préalable',
    items: [
      {
        name: 'Stockage local « language »',
        purpose: 'Mémoriser la langue d’affichage choisie',
        provider: 'NaturalHairMarket (stockage purement interne, aucune donnée transmise à un tiers)',
        duration: '1 an',
      },
    ],
  },
];

export function CookiePolicy({ onNavigate }: CookiePolicyProps) {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Shield className="w-8 h-8 text-emerald-600" />
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Politique de gestion des cookies</h1>
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Dernière mise à jour : février 2026 — Version 1 du référentiel de consentement
      </p>

      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6 text-sm text-emerald-900 leading-relaxed">
        <p className="font-semibold mb-1">Comment gérer vos choix ?</p>
        <p>
          Un bandeau s’affiche à votre première visite. Vous pouvez modifier vos choix à tout moment via le lien
          «{' '}
          <button
            onClick={openCookiePreferences}
            className="text-emerald-700 underline hover:text-emerald-800 font-medium"
          >
            Gérer mes cookies
          </button>{' '}
          » présent en bas de chaque page. Vos choix sont conservés 6 mois, puis le bandeau réapparaît pour vous
          permettre de les renouveler.
        </p>
      </div>

      <div className="space-y-4">
        {CATEGORIES.map((cat) => (
          <div key={cat.name} className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-emerald-600">{cat.icon}</span>
              <h2 className="font-semibold text-gray-900">{cat.name}</h2>
            </div>
            <p className="text-xs text-gray-500 mb-4 italic">{cat.consent}</p>
            <div className="space-y-4">
              {cat.items.map((item) => (
                <div key={item.name} className="border-l-4 border-emerald-100 pl-4">
                  <p className="text-sm font-medium text-gray-900">{item.name}</p>
                  <dl className="mt-1 space-y-1 text-xs text-gray-600">
                    <div>
                      <dt className="inline font-medium text-gray-700">Finalité : </dt>
                      <dd className="inline">{item.purpose}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-gray-700">Fournisseur : </dt>
                      <dd className="inline">{item.provider}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-gray-700">Durée de conservation : </dt>
                      <dd className="inline">{item.duration}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-4 text-sm text-gray-700 leading-relaxed">
        <h2 className="text-lg font-semibold text-gray-900">Retrait du consentement</h2>
        <p>
          Vous pouvez retirer votre consentement à tout moment, aussi simplement que vous l’avez donné, via le lien
          « Gérer mes cookies » en bas de page ou le bouton « Personnaliser » du bandeau. Après retrait, les traceurs
          concernés (notamment Google Ads) ne sont plus sollicités.
        </p>

        <h2 className="text-lg font-semibold text-gray-900">Conservation de vos choix</h2>
        <p>
          Votre choix (acceptation, refus ou configuration personnalisée) est enregistré localement dans votre
          navigateur, horodaté et associé à la version en vigueur de cette politique. Il est conservé 6 mois. Passé
          ce délai, le bandeau de consentement est de nouveau affiché. Si nous modifions les finalités ou les
          fournisseurs de cookies, la version du référentiel augmente et vos anciens choix ne sont plus considérés
          comme valides : le bandeau se réaffiche.
        </p>

        <h2 className="text-lg font-semibold text-gray-900">Cookies et navigation</h2>
        <p>
          Conformément aux recommandations de la CNIL, le fait de naviguer sur le site ne vaut pas consentement :
          aucun traceur soumis à consentement n’est déposé avant votre action explicite. Les cookies strictement
          nécessaires, limités aux finalités listées ci-dessus, restent toutefois actifs car le site ne peut pas
          fonctionner sans eux (authentification, panier, paiement sécurisé, choix du point relais à la livraison).
        </p>

        <h2 className="text-lg font-semibold text-gray-900">Pour en savoir plus</h2>
        <p>
          Consultez également notre{' '}
          <a
            href="/politique-de-confidentialite"
            onClick={(e) => { e.preventDefault(); onNavigate?.('privacy'); }}
            className="text-emerald-600 underline hover:text-emerald-700"
          >
            politique de confidentialité
          </a>{' '}
          pour connaître l’ensemble des traitements de données personnelles, ou les politiques officielles de{' '}
          <a href="https://policies.google.com/technologies/cookies?hl=fr" target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline hover:text-emerald-700">
            Google
          </a>
          ,{' '}
          <a href="https://stripe.com/legal/cookies-policy" target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline hover:text-emerald-700">
            Stripe
          </a>{' '}
          et{' '}
          <a href="https://www.sendcloud.fr/privacy-policy/" target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline hover:text-emerald-700">
            SendCloud
          </a>.
        </p>
      </div>
    </div>
  );
}
