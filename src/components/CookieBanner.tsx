import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import {
  getConsent,
  setConsent,
  applyConsent,
  subscribe,
  openCookiePreferences,
  type ConsentState,
} from '../consent/consentManager';
import { CookiePreferencesModal } from './CookiePreferencesModal';

export function CookieBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [current, setCurrent] = useState<ConsentState | null>(null);

  useEffect(() => {
    const stored = getConsent();
    if (!stored) {
      setShowBanner(true);
      applyConsent(null);
    } else {
      applyConsent(stored);
    }
    setCurrent(stored);

    const unsubscribe = subscribe((c) => {
      setCurrent(c);
      if (c) setShowBanner(false);
    });

    const openHandler = () => setShowPrefs(true);
    window.addEventListener('nhm:open-cookie-preferences', openHandler);
    return () => {
      unsubscribe();
      window.removeEventListener('nhm:open-cookie-preferences', openHandler);
    };
  }, []);

  const acceptAll = () =>
    setConsent({ analytics: true, marketing: true, personalization: true });

  const rejectAll = () =>
    setConsent({ analytics: false, marketing: false, personalization: false });

  const handleSave = (prefs: { analytics: boolean; marketing: boolean; personalization: boolean }) => {
    setConsent(prefs);
    setShowPrefs(false);
  };

  return (
    <>
      {showBanner && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Gestion des cookies"
          className="fixed bottom-0 left-0 right-0 z-[100] bg-gray-900/95 backdrop-blur border-t border-gray-700 shadow-2xl"
        >
          <div className="max-w-6xl mx-auto px-4 py-5 sm:py-6">
            <div className="flex items-start gap-3 mb-4">
              <Cookie className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="text-white font-semibold mb-1">Nous respectons votre vie privée</h2>
                <p className="text-sm text-gray-300 leading-relaxed">
                  Nous utilisons des cookies pour assurer le fonctionnement du site (authentification, panier,
                  paiement) — sans eux, certaines fonctionnalités essentielles ne marchent pas. Avec votre accord,
                  nous utilisons aussi des traceurs pour mesurer notre audience et améliorer nos publicités.
                  Vous pouvez accepter, refuser ou personnaliser vos choix à tout moment via « Gérer mes cookies »
                  en bas de page.{' '}
                  <a href="/politique-cookies" className="text-emerald-400 underline hover:text-emerald-300">
                    Politique cookies
                  </a>
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={acceptAll}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors"
              >
                Tout accepter
              </button>
              <button
                onClick={rejectAll}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors border border-gray-600"
              >
                Tout refuser
              </button>
              <button
                onClick={() => setShowPrefs(true)}
                className="w-full bg-gray-800 hover:bg-gray-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors border border-gray-600"
              >
                Personnaliser
              </button>
            </div>
          </div>
        </div>
      )}

      {showPrefs && (
        <CookiePreferencesModal
          current={current}
          onClose={() => setShowPrefs(false)}
          onSave={handleSave}
          onShowBanner={() => setShowBanner(true)}
        />
      )}

    </>
  );
}
