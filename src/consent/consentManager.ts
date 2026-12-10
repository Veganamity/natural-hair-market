// Centralized GDPR consent manager — loads before any non-essential script
export type ConsentCategory = 'analytics' | 'marketing' | 'personalization';

export interface ConsentState {
  version: number;
  timestamp: string;
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
}

const STORAGE_KEY = 'nhm_cookie_consent';
const CONSENT_VERSION = 1;
const SIX_MONTHS_MS = 182 * 24 * 60 * 60 * 1000;

const GOOGLE_ADS_ID = 'AW-18126225757';
let googleAdsLoaded = false;

export const EMPTY_CONSENT: ConsentState = {
  version: CONSENT_VERSION,
  timestamp: '',
  analytics: false,
  marketing: false,
  personalization: false,
};

type Listener = (consent: ConsentState | null) => void;
const listeners = new Set<Listener>();

function readStored(): ConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentState;
    if (parsed.version !== CONSENT_VERSION) return null;
    const age = Date.now() - new Date(parsed.timestamp).getTime();
    if (!parsed.timestamp || Number.isNaN(age) || age > SIX_MONTHS_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function notify(consent: ConsentState | null) {
  for (const l of listeners) l(consent);
}

export function getConsent(): ConsentState | null {
  return readStored();
}

export function hasValidConsent(): boolean {
  return readStored() !== null;
}

export function setConsent(prefs: { analytics: boolean; marketing: boolean; personalization: boolean }) {
  const consent: ConsentState = {
    version: CONSENT_VERSION,
    timestamp: new Date().toISOString(),
    ...prefs,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
  applyConsent(consent);
  notify(consent);
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function openCookiePreferences() {
  window.dispatchEvent(new CustomEvent('nhm:open-cookie-preferences'));
}

// Applies consent to third-party trackers
export function applyConsent(consent: ConsentState | null) {
  if (consent?.marketing) {
    loadGoogleAds();
  } else {
    disableGoogleAds();
  }
}

// Google Ads — loaded only after explicit consent
export function loadGoogleAds() {
  if (googleAdsLoaded) return;

  (window as any).dataLayer = (window as any).dataLayer || [];
  if (typeof (window as any).gtag !== 'function') {
    (window as any).gtag = function gtag(..._args: unknown[]) {
      (window as any).dataLayer.push(arguments);
    };
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
    script.id = 'nhm-google-ads-gtag';
    document.head.appendChild(script);
    (window as any).gtag('js', new Date());
  }
  (window as any).gtag('config', GOOGLE_ADS_ID);
  googleAdsLoaded = true;
}

export function disableGoogleAds() {
  (window as any)[`ga-disable-${GOOGLE_ADS_ID}`] = true;
}

export const CONSENT_DURATION_LABEL = '6 mois';
