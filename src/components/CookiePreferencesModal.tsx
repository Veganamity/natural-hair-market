import { useEffect, useState } from 'react';
import { X, Shield, BarChart3, Megaphone, SlidersHorizontal, Lock } from 'lucide-react';
import type { ConsentState } from '../consent/consentManager';

interface CookiePreferencesModalProps {
  current: ConsentState | null;
  onClose: () => void;
  onSave: (prefs: { analytics: boolean; marketing: boolean; personalization: boolean }) => void;
  onShowBanner: () => void;
}

interface CategoryDef {
  key: 'analytics' | 'marketing' | 'personalization' | null;
  icon: React.ReactNode;
  title: string;
  purpose: string;
  services: string;
  duration: string;
  alwaysOn?: boolean;
}

const CATEGORIES: CategoryDef[] = [
  {
    key: null,
    icon: <Lock className="w-5 h-5" />,
    title: 'Strictement nécessaires',
    purpose:
      'Assurer le fonctionnement du site : connexion sécurisée à votre compte (Supabase), contenu du panier, sécurité des paiements (Stripe).',
    services: 'Supabase (session), NaturalHairMarket (panier), Stripe (anti-fraude)',
    duration: 'Durée de session, panier conservé jusqu’à la commande',
    alwaysOn: true,
  },
  {
    key: 'analytics',
    icon: <BarChart3 className="w-5 h-5" />,
    title: 'Mesure d’audience (analytiques)',
    purpose: 'Comprendre comment les pages sont utilisées afin de les améliorer (statistiques anonymisées).',
    services: 'Aucun outil actif actuellement — catégorie réservée pour un futur outil de mesure',
    duration: 'Le cas échéant, durée fixée par le fournisseur retenu (6 à 24 mois)',
  },
  {
    key: 'marketing',
    icon: <Megaphone className="w-5 h-5" />,
    title: 'Marketing',
    purpose:
      'Mesurer l’efficacité de nos campagnes publicitaires et afficher des annonces pertinentes (suivi des conversions).',
    services: 'Google Ads (googletagmanager.com — traceur publicitaire)',
    duration: 'Selon les cookies Google Ads, généralement 30 jours à 24 mois',
  },
  {
    key: 'personalization',
    icon: <SlidersHorizontal className="w-5 h-5" />,
    title: 'Personnalisation',
    purpose:
      'Mémoriser vos préférences de navigation, comme la langue d’affichage du site (stockage local « language »).',
    services: 'NaturalHairMarket (préférence de langue)',
    duration: '1 an',
  },
];

export function CookiePreferencesModal({ current, onClose, onSave, onShowBanner }: CookiePreferencesModalProps) {
  const [analytics, setAnalytics] = useState(current?.analytics ?? false);
  const [marketing, setMarketing] = useState(current?.marketing ?? false);
  const [personalization, setPersonalization] = useState(current?.personalization ?? false);
  const [lastSaved, setLastSaved] = useState<string | null>(current?.timestamp ?? null);

  useEffect(() => {
    setAnalytics(current?.analytics ?? false);
    setMarketing(current?.marketing ?? false);
    setPersonalization(current?.personalization ?? false);
  }, [current]);

  const handleSave = () => {
    onSave({ analytics, marketing, personalization });
    setLastSaved(new Date().toISOString());
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Préférences de cookies"
    >
      <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-gray-900">Gérer mes cookies</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-4">
          <p className="text-sm text-gray-600 leading-relaxed">
            Choisissez les catégories de cookies que vous autorisez. Les cookies strictement nécessaires ne peuvent
            pas être désactivés car le site ne fonctionne pas sans eux. Vous pouvez changer d’avis à tout moment via
            « Gérer mes cookies » en bas de page.{' '}
            <a href="/politique-cookies" className="text-emerald-600 underline hover:text-emerald-500">
              Voir la politique cookies
            </a>
          </p>

          {CATEGORIES.map((cat) => {
            const checked =
              cat.key === null ? true : cat.key === 'analytics' ? analytics : cat.key === 'marketing' ? marketing : personalization;
            const setChecked = (v: boolean) => {
              if (cat.key === 'analytics') setAnalytics(v);
              else if (cat.key === 'marketing') setMarketing(v);
              else if (cat.key === 'personalization') setPersonalization(v);
            };
            return (
              <div key={cat.title} className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="text-emerald-600 mt-0.5">{cat.icon}</div>
                    <h3 className="font-semibold text-gray-900 text-sm">{cat.title}</h3>
                  </div>
                  {cat.alwaysOn ? (
                    <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full font-medium whitespace-nowrap">
                      Toujours actifs
                    </span>
                  ) : (
                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => setChecked(e.target.checked)}
                        className="sr-only peer"
                        aria-label={cat.title}
                      />
                      <div className="w-11 h-6 bg-gray-300 peer-checked:bg-emerald-600 rounded-full transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5" />
                    </label>
                  )}
                </div>
                <dl className="mt-3 space-y-1.5 text-xs text-gray-600">
                  <div>
                    <dt className="inline font-medium text-gray-700">Finalité : </dt>
                    <dd className="inline">{cat.purpose}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-gray-700">Services : </dt>
                    <dd className="inline">{cat.services}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-gray-700">Durée : </dt>
                    <dd className="inline">{cat.duration}</dd>
                  </div>
                </dl>
              </div>
            );
          })}

          {lastSaved && (
            <p className="text-xs text-gray-500">
              Consentement enregistré le{' '}
              {new Date(lastSaved).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })} — valable 6
              mois, après quoi le bandeau réapparaîtra.
            </p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row gap-3 justify-end">
          <button
            onClick={() => { onShowBanner(); onClose(); }}
            className="text-sm text-gray-600 hover:text-gray-800 underline px-4 py-2.5 transition-colors"
          >
            Revoir le bandeau
          </button>
          <button
            onClick={handleSave}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-6 rounded-lg transition-colors"
          >
            Enregistrer mes choix
          </button>
        </div>
      </div>
    </div>
  );
}
