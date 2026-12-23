import { useState, useEffect, useRef } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { LanguageSelector } from './components/LanguageSelector';
import { LoginForm } from './components/Auth/LoginForm';
import { SignUpForm } from './components/Auth/SignUpForm';
import { ForgotPasswordForm } from './components/Auth/ForgotPasswordForm';
import { ResetPasswordForm } from './components/Auth/ResetPasswordForm';
import { MarketplaceView } from './components/Marketplace/MarketplaceView';
import { CreateListingForm } from './components/Listings/CreateListingForm';
import { ProfileView } from './components/Profile/ProfileView';
import { ProfileCompletionModal } from './components/Profile/ProfileCompletionModal';
import { FavoritesView } from './components/Favorites/FavoritesView';
import { OffersView } from './components/Offers/OffersView';
import { TransactionsView } from './components/Transactions/TransactionsView';
import { OrderManagement } from './components/Orders/OrderManagement';
import { PrivacyPolicy } from './components/Legal/PrivacyPolicy';
import { CookiePolicy } from './components/Legal/CookiePolicy';
import { CookieBanner } from './components/CookieBanner';
import { TermsOfService } from './components/Legal/TermsOfService';
import { SalesTerms } from './components/Legal/SalesTerms';
import { RefundPolicy } from './components/Legal/RefundPolicy';
import { SafetyQuality } from './components/Legal/SafetyQuality';
import { SellerRules } from './components/Legal/SellerRules';
import { SellMyHair } from './components/Legal/SellMyHair';
import { BuyerRules } from './components/Legal/BuyerRules';
import { FAQ } from './components/Legal/FAQ';
import { AboutUs } from './components/Legal/AboutUs';
import { GuideCoupe } from './components/Legal/GuideCoupe';
import { Partners } from './components/Legal/Partners';
import { BuyEuropeanHair } from './components/Legal/BuyEuropeanHair';
import SalonVerificationAdmin from './components/Admin/SalonVerificationAdmin';
import ListingAdmin from './components/Admin/ListingAdmin';
import BuybackAdmin from './components/Admin/BuybackAdmin';
import DisputeAdmin from './components/Admin/DisputeAdmin';
import OfferAdmin from './components/Admin/OfferAdmin';
import OrderAdmin from './components/Admin/OrderAdmin';
import MyBuybackRequests from './components/Buyback/MyBuybackRequests';
import SalonCertificationForm from './components/Salon/SalonCertificationForm';
import { LandingPage } from './components/Landing/LandingPage';
import { ListingPage } from './components/Listings/ListingPage';
import { AppFooter } from './components/AppFooter';
import { NotFound } from './components/NotFound';
import { CartView } from './components/Cart/CartView';
import { CartProvider, useCart } from './contexts/CartContext';
import { SellerStorePage } from './components/Seller/SellerStorePage';
import { supabase } from './lib/supabaseClient';
import { extractListingIdFromPath, buildListingPath } from './lib/listingSlug';
import { useUnreadOffersCount } from './hooks/useUnreadOffers';
import { usePendingShipmentsCount } from './hooks/usePendingShipments';
import { Home, User, LogOut, Menu, X, Heart, Tag, Receipt, Package, ArrowLeft, ChevronDown, ShoppingCart, Search, Scissors } from 'lucide-react';



// Mapping complet path → view (toutes les vues ont une vraie URL propre)
const PATH_TO_VIEW: Record<string, string> = {
  '/': 'landing',
  '/marketplace': 'marketplace',
  '/profile': 'profile',
  '/favorites': 'favorites',
  '/offers': 'offers',
  '/transactions': 'transactions',
  '/orders': 'orders',
  '/cart': 'cart',
  '/privacy': 'privacy',
  '/politique-cookies': 'cookie-policy',
  '/terms': 'terms',
  '/mentions-legales': 'terms',
  '/sales': 'sales',
  '/refund': 'refund',
  '/safety': 'safety',
  '/seller-rules': 'seller-rules',
  '/vendre-mes-cheveux': 'sell-my-hair',
  '/sell-my-hair': 'sell-my-hair',
  '/buyer-rules': 'buyer-rules',
  '/faq': 'faq',
  '/about': 'about',
  '/guide-coupe-conservation': 'guide-coupe',
  '/admin-salons': 'admin-salons',
  '/my-buybacks': 'my-buybacks',
  '/admin-listings': 'admin-listings',
  '/admin-buybacks': 'admin-buybacks',
  '/admin-disputes': 'admin-disputes',
  '/admin-offers': 'admin-offers',
  '/admin-orders': 'admin-orders',
  '/admin': 'admin-buybacks',
  '/salon-certifie': 'salon-certifie',
  '/seller-store': 'seller-store',
  '/partenaires': 'partners',
  '/achat-cheveux-naturels-europeens': 'buy-european-hair',
  // Pages anglaises et italiennes (SEO) → mêmes vues, langue forcée plus bas
  '/en': 'landing',
  '/en/marketplace': 'marketplace',
  '/en/sell-your-hair': 'sell-my-hair',
  '/en/buy-european-hair': 'buy-european-hair',
  '/it': 'landing',
  '/it/marketplace': 'marketplace',
  '/it/vendi-i-tuoi-capelli': 'sell-my-hair',
  '/it/compra-capelli-europei': 'buy-european-hair',
  '/es': 'landing',
  '/es/marketplace': 'marketplace',
  '/es/vende-tu-cabello': 'sell-my-hair',
  '/es/compra-cabello-europeo': 'buy-european-hair',
};

// Préfixes d'URL par langue (SEO) : la langue correspondante est forcée à l'arrivée
const LANGUAGE_PATHS: Record<string, 'en' | 'it' | 'es'> = {
  '/en': 'en',
  '/en/marketplace': 'en',
  '/en/sell-your-hair': 'en',
  '/en/buy-european-hair': 'en',
  '/it': 'it',
  '/it/marketplace': 'it',
  '/it/vendi-i-tuoi-capelli': 'it',
  '/it/compra-capelli-europei': 'it',
  '/es': 'es',
  '/es/marketplace': 'es',
  '/es/vende-tu-cabello': 'es',
  '/es/compra-cabello-europeo': 'es',
};

// Mapping view → URL canonique
const VIEW_TO_PATH: Record<string, string> = {
  landing: '/',
  marketplace: '/marketplace',
  profile: '/profile',
  favorites: '/favorites',
  offers: '/offers',
  transactions: '/transactions',
  orders: '/orders',
  cart: '/cart',
  privacy: '/privacy',
  'cookie-policy': '/politique-cookies',
  terms: '/terms',
  sales: '/sales',
  refund: '/refund',
  safety: '/safety',
  'seller-rules': '/seller-rules',
  'sell-my-hair': '/vendre-mes-cheveux',
  'buyer-rules': '/buyer-rules',
  faq: '/faq',
  about: '/about',
  'guide-coupe': '/guide-coupe-conservation',
  'admin-salons': '/admin-salons',
  'admin-listings': '/admin-listings',
  'admin-buybacks': '/admin-buybacks',
  'admin-disputes': '/admin-disputes',
  'admin-offers': '/admin-offers',
  'admin-orders': '/admin-orders',
  'salon-certifie': '/salon-certifie',
  'my-buybacks': '/my-buybacks',
  'seller-store': '/seller-store',
  partners: '/partenaires',
  'buy-european-hair': '/achat-cheveux-naturels-europeens',
};

type ViewName =
  | 'landing' | 'marketplace' | 'profile' | 'favorites' | 'offers'
  | 'transactions' | 'orders' | 'cart' | 'privacy' | 'terms' | 'sales' | 'cookie-policy'
  | 'refund' | 'safety' | 'seller-rules' | 'sell-my-hair' | 'buyer-rules' | 'faq' | 'about'
  | 'guide-coupe'
  | 'admin-salons' | 'admin-listings' | 'admin-buybacks' | 'admin-disputes' | 'admin-offers' | 'admin-orders' | 'salon-certifie' | 'seller-store'
  | 'my-buybacks' | 'partners' | 'buy-european-hair' | 'listing-page' | 'not-found';

function normalizePath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
}

function getInitialView(): ViewName {
  const pathname = normalizePath(window.location.pathname);
  if (pathname.startsWith('/annonce/')) return 'listing-page';
  const hash = window.location.hash.slice(1).split('?')[0].split('&')[0];
  const pathView = PATH_TO_VIEW[pathname];
  if (pathView) return pathView as ViewName;
  if (hash && PATH_TO_VIEW[`/${hash}`]) return PATH_TO_VIEW[`/${hash}`] as ViewName;
  if (pathname === '/') return 'landing';
  return 'not-found';
}

function AppContent() {
  const { user, profile, loading, signOut } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  // Si le visiteur arrive sur une URL anglaise, italienne ou espagnole (SEO), on force la langue une seule fois
  useEffect(() => {
    const pathLang = LANGUAGE_PATHS[normalizePath(window.location.pathname)];
    if (pathLang && language !== pathLang) {
      setLanguage(pathLang);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { unreadCount } = useUnreadOffersCount();
  const { pendingCount } = usePendingShipmentsCount();
  const { cartCount } = useCart();
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot-password' | 'reset-password'>('login');
  const [currentView, setCurrentView] = useState<ViewName>(getInitialView);
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [preselectedListingId, setPreselectedListingId] = useState<string | null>(null);
  const [listingPageId, setListingPageId] = useState<string | null>(() => {
    if (window.location.pathname.startsWith('/annonce/')) {
      return extractListingIdFromPath(window.location.pathname);
    }
    return null;
  });
  const [paymentSuccessMessage, setPaymentSuccessMessage] = useState<string | null>(null);
  const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
  const [headerSearch, setHeaderSearch] = useState('');
  const [showProfileRequired, setShowProfileRequired] = useState(false);

  const isProfileComplete = !!(
    profile?.full_name?.trim() &&
    profile?.phone?.trim() &&
    profile?.address_line1?.trim() &&
    profile?.postal_code?.trim() &&
    profile?.city?.trim()
  );

  const handleCreateListingClick = () => {
    if (!isProfileComplete) {
      setShowProfileRequired(true);
      return;
    }
    setShowCreateListing(true);
  };

  useEffect(() => {
    const hashPart = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
    const searchParams = new URLSearchParams(hashPart || window.location.search);
    const paymentIntentId = searchParams.get('payment_intent');
    const redirectStatus = searchParams.get('redirect_status');
    if (paymentIntentId && redirectStatus === 'succeeded') {
      setPaymentSuccessMessage(t('payment.successMessage'));
      window.history.replaceState({ view: 'orders' }, '', '/orders');
      setCurrentView('orders');
      setTimeout(() => setPaymentSuccessMessage(null), 8000);

      (async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/confirm-payment`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ paymentIntentId }),
            }
          );
        } catch (e) {
          console.error('Failed to confirm payment status:', e);
        }
      })();
    }
  }, []);

  // Logged-in users can stay on the landing page — no auto-redirect

  const initialAuthHandled = useRef(false);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordReset(true);
        setAuthMode('reset-password');
      }
      if (event === 'SIGNED_IN' && !initialAuthHandled.current) {
        initialAuthHandled.current = true;
        if (currentView === 'landing' || currentView === 'not-found') {
          setCurrentView('marketplace');
          window.history.replaceState({ view: 'marketplace' }, '', '/marketplace');
        }
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [currentView]);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.view) {
        if (event.state.view === 'listing-page' && event.state.listingId) {
          setListingPageId(event.state.listingId);
        }
        setCurrentView(event.state.view as ViewName);
        return;
      }
      const pathname = window.location.pathname;
      if (pathname.startsWith('/annonce/')) {
        const id = extractListingIdFromPath(pathname);
        if (id) setListingPageId(id);
        setCurrentView('listing-page');
        return;
      }
      const pathView = PATH_TO_VIEW[pathname];
      if (pathView) {
        setCurrentView(pathView as ViewName);
        return;
      }
      setCurrentView('landing');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (accountMenuOpen && !target.closest('.relative')) {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [accountMenuOpen]);

  const BASE_URL = 'https://www.naturalhairmarket.com';

  const PAGE_META: Record<string, { title: string; description: string }> = {
    landing: { title: t('pageMeta.landing.title'), description: t('pageMeta.landing.description') },
    marketplace: { title: t('pageMeta.marketplace.title'), description: t('pageMeta.marketplace.description') },
    'sell-my-hair': { title: t('pageMeta.sell-my-hair.title'), description: t('pageMeta.sell-my-hair.description') },
    faq: { title: t('pageMeta.faq.title'), description: t('pageMeta.faq.description') },
    about: { title: t('pageMeta.about.title'), description: t('pageMeta.about.description') },
    'guide-coupe': { title: t('pageMeta.guide-coupe.title'), description: t('pageMeta.guide-coupe.description') },
    privacy: { title: t('pageMeta.privacy.title'), description: t('pageMeta.privacy.description') },
    terms: { title: t('pageMeta.terms.title'), description: t('pageMeta.terms.description') },
    sales: { title: t('pageMeta.sales.title'), description: t('pageMeta.sales.description') },
    refund: { title: t('pageMeta.refund.title'), description: t('pageMeta.refund.description') },
    safety: { title: t('pageMeta.safety.title'), description: t('pageMeta.safety.description') },
    'seller-rules': { title: t('pageMeta.seller-rules.title'), description: t('pageMeta.seller-rules.description') },
    'buyer-rules': { title: t('pageMeta.buyer-rules.title'), description: t('pageMeta.buyer-rules.description') },
    partners: { title: t('pageMeta.partners.title'), description: t('pageMeta.partners.description') },
    'buy-european-hair': { title: t('pageMeta.buy-european-hair.title'), description: t('pageMeta.buy-european-hair.description') },
  };

  useEffect(() => {
    // Never set canonical to /not-found
    if (currentView === 'not-found') return;

    // For listing pages, use the actual /annonce/... URL already in the browser
    let path: string;
    if (currentView === 'listing-page' && window.location.pathname.startsWith('/annonce/')) {
      path = window.location.pathname;
    } else if (LANGUAGE_PATHS[normalizePath(window.location.pathname)]) {
      // Sur une URL de langue (EN/IT/ES), on ne réécrit pas l'adresse (canonical déjà correct côté statique)
      path = normalizePath(window.location.pathname);
    } else {
      path = VIEW_TO_PATH[currentView] ?? `/${currentView}`;
    }

    const canonical = document.getElementById('canonical-url') as HTMLLinkElement | null;
    if (canonical) canonical.href = `${BASE_URL}${path}`;

    const meta = PAGE_META[currentView];
    if (meta) {
      document.title = meta.title;
      const descEl = document.getElementById('meta-description') as HTMLMetaElement | null;
      if (descEl) descEl.content = meta.description;
    }
  }, [currentView]);

  const navigateToView = (view: ViewName, listingId?: string | null) => {
    if (view === 'marketplace' && listingId === undefined) {
      setPreselectedListingId(null);
    }
    setCurrentView(view);
    const path = VIEW_TO_PATH[view] ?? `/${view}`;
    window.history.pushState({ view }, '', path);
    window.scrollTo(0, 0);
  };

  const navigateToSellerStore = (sellerId: string) => {
    setSelectedSellerId(sellerId);
    setCurrentView('seller-store');
    window.history.pushState({ view: 'seller-store' }, '', '/seller-store');
    window.scrollTo(0, 0);
  };

  const navigateToListingPage = (listing: { id: string; hair_length: string; hair_type: string; hair_color: string }) => {
    const path = buildListingPath(listing);
    setListingPageId(listing.id);
    setCurrentView('listing-page');
    window.history.pushState({ view: 'listing-page', listingId: listing.id }, '', path);
    window.scrollTo(0, 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center">
        <div className="text-gray-600 text-lg">{t('common.loadingApp')}</div>
      </div>
    );
  }

  if (!user || isPasswordReset) {
    if (currentView === 'landing') {
      return <LandingPage
        onGetStarted={() => {
          navigateToView('marketplace');
        }}
        onSell={() => {
          setAuthMode('signup');
          setCurrentView('auth' as ViewName);
        }}
        onLogin={() => {
          setAuthMode('login');
          setCurrentView('auth' as ViewName);
        }}
        onNavigate={(view) => navigateToView(view)}
      >
        <CookieBanner />
      </LandingPage>;
    }

    if (currentView === 'listing-page' && listingPageId) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50">
          <nav className="bg-white shadow-md sticky top-0 z-40">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button onClick={() => navigateToView('marketplace')} className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent">NaturalHairMarket</h1>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => { setAuthMode('login'); navigateToView('profile'); }} className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium text-sm">{t('nav.login')}</button>
                <button onClick={() => { setAuthMode('signup'); navigateToView('profile'); }} className="px-3 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 text-sm">{t('nav.signup')}</button>
              </div>
            </div>
          </nav>
          <ListingPage
            key={listingPageId}
            listingId={listingPageId}
            onBack={() => navigateToView('marketplace')}
            onLoginClick={() => { setAuthMode('signup'); navigateToView('profile'); }}
          />
          <AppFooter onNavigate={(view) => navigateToView(view as ViewName)} />
          <CookieBanner />
        </div>
      );
    }

    const PUBLIC_VIEWS = new Set([
      'privacy', 'terms', 'sales', 'refund', 'safety', 'seller-rules',
      'sell-my-hair', 'buyer-rules', 'faq', 'about', 'guide-coupe', 'partners',
      'buy-european-hair', 'cookie-policy',
    ]);
    if (PUBLIC_VIEWS.has(currentView)) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50">
          <nav className="bg-white shadow-md sticky top-0 z-40">
            <div className="max-w-6xl mx-auto px-2 sm:px-4 lg:px-6">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <h1 className="text-base sm:text-xl md:text-2xl font-bold bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent truncate">
                    NaturalHairMarket
                  </h1>
                </div>
                <a
                  href="/"
                  onClick={(e) => { e.preventDefault(); setCurrentView('landing'); window.history.pushState({}, '', '/'); }}
                  className="px-2 py-1.5 sm:px-3 sm:py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
                >
                  {t('common.back')}
                </a>
              </div>
            </div>
          </nav>
          <main className="max-w-6xl mx-auto px-2 sm:px-4 lg:px-6 py-4 sm:py-8">
            {currentView === 'privacy' && <PrivacyPolicy />}
            {currentView === 'cookie-policy' && <CookiePolicy onNavigate={(view) => navigateToView(view as ViewName)} />}
            {currentView === 'terms' && <TermsOfService />}
            {currentView === 'sales' && <SalesTerms />}
            {currentView === 'refund' && <RefundPolicy />}
            {currentView === 'safety' && <SafetyQuality />}
            {currentView === 'seller-rules' && <SellerRules />}
            {currentView === 'sell-my-hair' && <SellMyHair onStartSelling={() => { setAuthMode('signup'); setCurrentView('auth' as ViewName); }} onNavigate={(view) => navigateToView(view as ViewName)} />}
            {currentView === 'buyer-rules' && <BuyerRules />}
            {currentView === 'faq' && <FAQ onNavigate={(view) => navigateToView(view as ViewName)} />}
            {currentView === 'about' && <AboutUs onNavigate={(view) => navigateToView(view as ViewName)} />}
            {currentView === 'guide-coupe' && <GuideCoupe onStartSelling={() => { setCurrentView('landing'); window.history.pushState({}, '', '/'); }} />}
            {currentView === 'partners' && <Partners />}
            {currentView === 'buy-european-hair' && (
              <BuyEuropeanHair
                onGoToMarketplace={() => { setCurrentView('marketplace'); window.history.pushState({}, '', '/marketplace'); }}
                onSignUp={() => { setAuthMode('signup'); setCurrentView('auth' as ViewName); }}
              />
            )}
          </main>
          <AppFooter onNavigate={(view) => navigateToView(view as ViewName)} />
          <CookieBanner />
        </div>
      );
    }

    if (currentView === 'marketplace') {
      return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50">
          <nav className="bg-white shadow-sm sticky top-0 z-40 border-b border-gray-100">
            <div className="max-w-6xl mx-auto px-2 sm:px-4 lg:px-6">
              <div className="flex items-center justify-between h-16 gap-3">
                <div className="flex items-center gap-1 min-w-0 flex-shrink-0">
                  <button
                    onClick={() => navigateToView('landing')}
                    className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                    title={t('nav.backToHome')}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <h1 className="text-base sm:text-lg font-bold bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent truncate">
                    NaturalHairMarket
                  </h1>
                </div>

                {/* Search bar */}
                <div className="hidden sm:flex flex-1 max-w-sm items-center bg-gray-50 border border-gray-200 rounded-lg px-3 gap-2 h-9">
                  <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <input
                    type="text"
                    placeholder={t('nav.searchPlaceholderHair')}
                    className="flex-1 bg-transparent text-sm outline-none text-gray-700 placeholder-gray-400"
                    onFocus={() => {}}
                  />
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <LanguageSelector />
                  <button
                    onClick={() => { setAuthMode('login'); navigateToView('profile'); }}
                    className="sm:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title={t('nav.loginTitle')}
                  >
                    <User className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setAuthMode('login'); navigateToView('profile'); }}
                    className="hidden sm:block px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors font-medium text-sm whitespace-nowrap"
                  >
                    {t('nav.login')}
                  </button>
                  <button
                    onClick={() => { setAuthMode('signup'); navigateToView('profile'); }}
                    className="p-2 sm:px-3 sm:py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-semibold transition-all flex items-center gap-1.5 shadow-sm flex-shrink-0"
                  >
                    <Scissors className="w-4 h-4 flex-shrink-0" />
                    <span className="hidden sm:inline text-sm">{t('nav.sell')}</span>
                  </button>
                </div>
              </div>
            </div>
          </nav>
          <main className="max-w-6xl mx-auto px-2 sm:px-4 lg:px-6 py-4 sm:py-8">
            <MarketplaceView onListingClick={() => {
              setAuthMode('signup');
              navigateToView('profile');
            }} isGuest={true} />
          </main>
          <CookieBanner />
        </div>
      );
    }

    if (currentView === 'not-found') {
      return <NotFound onGoHome={() => { setCurrentView('landing'); window.history.pushState({}, '', '/'); }} onGoBack={() => window.history.back()} />;
    }

    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-100/20 to-teal-100/20" />
        <div className="relative z-10">
          {authMode === 'login' ? (
            <LoginForm
              onToggleMode={() => setAuthMode('signup')}
              onForgotPassword={() => setAuthMode('forgot-password')}
            />
          ) : authMode === 'signup' ? (
            <SignUpForm onToggleMode={() => setAuthMode('login')} />
          ) : authMode === 'forgot-password' ? (
            <ForgotPasswordForm onBack={() => setAuthMode('login')} />
          ) : (
            <ResetPasswordForm />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50">
      {/* Profil incomplet — prompt non-bloquant, seulement sur les pages d'action */}
      {user && profile && currentView !== 'landing' && currentView !== 'marketplace' && currentView !== 'listing-page' && currentView !== 'favorites' && !(profile.full_name?.trim() && profile.phone?.trim() && profile.address_line1?.trim() && profile.postal_code?.trim() && profile.city?.trim()) && (
        <ProfileCompletionModal />
      )}
      <nav className="bg-white shadow-sm sticky top-0 z-40 border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-2 sm:px-4 lg:px-6">
          <div className="flex items-center justify-between h-16 gap-2">
            <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-shrink-0">
              {currentView !== 'marketplace' && (
                <button
                  onClick={() => navigateToView('marketplace')}
                  className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                  title={t('nav.backToMarketplace')}
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <h1 className="text-base sm:text-lg font-bold bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent truncate">
                NaturalHairMarket
              </h1>
              <div className="hidden lg:block ml-2">
                <LanguageSelector />
              </div>
            </div>

            {/* Search bar — visible only on marketplace */}
            {currentView === 'marketplace' && (
              <div className="hidden sm:flex flex-1 max-w-sm items-center bg-gray-50 border border-gray-200 rounded-lg px-3 gap-2 h-9">
                <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder={t('nav.searchPlaceholderHair')}
                  className="flex-1 bg-transparent text-sm outline-none text-gray-700 placeholder-gray-400"
                />
              </div>
            )}

            <div className="hidden md:flex items-center gap-0.5 flex-shrink-0">
              {/* Buyer group */}
              <button
                onClick={() => navigateToView('marketplace')}
                className={`px-3 py-2 rounded-lg font-medium transition-all flex items-center gap-1.5 text-sm ${
                  currentView === 'marketplace'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Home className="w-4 h-4" />
                {t('nav.marketplace')}
              </button>

              <button
                onClick={() => navigateToView('cart')}
                className={`px-3 py-2 rounded-lg font-medium transition-all flex items-center gap-1.5 text-sm relative ${
                  currentView === 'cart'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <div className="relative">
                  <ShoppingCart className="w-4 h-4" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-emerald-600 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {cartCount > 9 ? '9+' : cartCount}
                    </span>
                  )}
                </div>
                {t('nav.cart')}
              </button>

              <div className="relative">
                <button
                  onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                  className={`px-3 py-2 rounded-lg font-medium transition-all flex items-center gap-1.5 text-sm ${
                    ['favorites', 'offers', 'orders', 'transactions', 'profile'].includes(currentView)
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <User className="w-4 h-4" />
                  {t('nav.myAccount')}
                  <ChevronDown className={`w-4 h-4 transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <button
                      onClick={() => { navigateToView('profile'); setAccountMenuOpen(false); }}
                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                        currentView === 'profile' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <User className="w-4 h-4" />
                      {t('nav.profile')}
                    </button>
                    <button
                      onClick={() => { navigateToView('favorites'); setAccountMenuOpen(false); }}
                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                        currentView === 'favorites' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Heart className="w-4 h-4" />
                      {t('nav.favorites')}
                    </button>
                    <button
                      onClick={() => { navigateToView('offers'); setAccountMenuOpen(false); }}
                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                        currentView === 'offers' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <div className="relative">
                        <Tag className="w-4 h-4" />
                        {unreadCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse">
                            <span className="absolute inset-0 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                          </span>
                        )}
                      </div>
                      {t('nav.offers')}
                      {unreadCount > 0 && (
                        <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => { navigateToView('orders'); setAccountMenuOpen(false); }}
                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                        currentView === 'orders' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Package className="w-4 h-4" />
                      {t('nav.orders')}
                      {pendingCount > 0 && (
                        <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                          {pendingCount > 9 ? '9+' : pendingCount}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => { navigateToView('transactions'); setAccountMenuOpen(false); }}
                      className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
                        currentView === 'transactions' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Receipt className="w-4 h-4" />
                      {t('nav.history')}
                    </button>
                  </div>
                )}
              </div>

              {/* Seller CTA — amber to stand out */}
              <button
                onClick={handleCreateListingClick}
                className="ml-2 px-3 py-2 bg-amber-500 text-white rounded-lg font-semibold hover:bg-amber-600 transition-all transform hover:scale-105 flex items-center gap-1.5 text-sm shadow-sm whitespace-nowrap flex-shrink-0"
              >
                <Scissors className="w-4 h-4 flex-shrink-0" />
                <span className="hidden lg:inline">{t('nav.depositListing')}</span>
                <span className="lg:hidden">{t('nav.sell')}</span>
              </button>
              <button
                onClick={signOut}
                className="ml-1 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex items-center"
                title={t('nav.logoutTitle')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg relative"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              {!mobileMenuOpen && unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse">
                  <span className="absolute inset-0 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                </span>
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-gray-200 py-3 space-y-2">
              <div className="px-4 pb-3 border-b border-gray-200">
                <LanguageSelector />
              </div>
              {currentView !== 'marketplace' && (
                <button
                  onClick={() => { navigateToView('marketplace'); setMobileMenuOpen(false); }}
                  className="w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 text-gray-600 hover:bg-gray-100 border-b border-gray-200 pb-3"
                >
                  <ArrowLeft className="w-5 h-5" />
                  {t('nav.backToMarketplace')}
                </button>
              )}
              <button
                onClick={() => { navigateToView('marketplace'); setMobileMenuOpen(false); }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  currentView === 'marketplace' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Home className="w-5 h-5" />
                {t('nav.marketplace')}
              </button>
              <button
                onClick={() => { navigateToView('cart'); setMobileMenuOpen(false); }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  currentView === 'cart' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <div className="relative">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-emerald-600 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {cartCount > 9 ? '9+' : cartCount}
                    </span>
                  )}
                </div>
                {t('nav.cart')}
                {cartCount > 0 && (
                  <span className="ml-auto bg-emerald-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {cartCount > 9 ? '9+' : cartCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => { navigateToView('favorites'); setMobileMenuOpen(false); }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  currentView === 'favorites' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Heart className="w-5 h-5" />
                {t('nav.favorites')}
              </button>
              <button
                onClick={() => { navigateToView('offers'); setMobileMenuOpen(false); }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  currentView === 'offers' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <div className="relative">
                  <Tag className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse">
                      <span className="absolute inset-0 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                    </span>
                  )}
                </div>
                {t('nav.offers')}
                {unreadCount > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => { navigateToView('orders'); setMobileMenuOpen(false); }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  currentView === 'orders' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <div className="relative">
                  <Package className="w-5 h-5" />
                  {pendingCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse">
                      <span className="absolute inset-0 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                    </span>
                  )}
                </div>
                {t('nav.orders')}
                {pendingCount > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => { navigateToView('transactions'); setMobileMenuOpen(false); }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  currentView === 'transactions' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Receipt className="w-5 h-5" />
                {t('nav.transactions')}
              </button>
              <button
                onClick={() => { navigateToView('profile'); setMobileMenuOpen(false); }}
                className={`w-full px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                  currentView === 'profile' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <User className="w-5 h-5" />
                {t('nav.profile')}
              </button>
              <button
                onClick={() => { handleCreateListingClick(); setMobileMenuOpen(false); }}
                className="w-full px-4 py-2 bg-amber-500 text-white rounded-lg font-semibold hover:bg-amber-600 transition-colors flex items-center gap-2"
              >
                <Scissors className="w-5 h-5" />
                {t('nav.depositListing')}
              </button>
              <button
                onClick={() => { signOut(); setMobileMenuOpen(false); }}
                className="w-full px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-2"
              >
                <LogOut className="w-5 h-5" />
                {t('nav.logout')}
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-2 sm:px-4 lg:px-6 py-4 sm:py-8">
        {paymentSuccessMessage && (
          <div className="mb-4 p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-3 shadow-sm">
            <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-emerald-800 font-semibold text-sm">{paymentSuccessMessage}</p>
          </div>
        )}
        {currentView === 'marketplace' && (
          <MarketplaceView
            isGuest={false}
            initialListingId={preselectedListingId}
            key={preselectedListingId || 'marketplace'}
            onSellerClick={navigateToSellerStore}
            onListingNavigate={navigateToListingPage}
            externalSearch={headerSearch}
          />
        )}
        {currentView === 'seller-store' && selectedSellerId && (
          <SellerStorePage
            sellerId={selectedSellerId}
            onBack={() => navigateToView('marketplace')}
          />
        )}
        {currentView === 'listing-page' && listingPageId && (
          <ListingPage
            key={listingPageId}
            listingId={listingPageId}
            onBack={() => navigateToView('marketplace')}
            onLoginClick={() => navigateToView('profile')}
          />
        )}
        {currentView === 'cart' && <CartView />}
        {currentView === 'favorites' && <FavoritesView />}
        {currentView === 'offers' && <OffersView />}
        {currentView === 'orders' && <OrderManagement />}
        {currentView === 'transactions' && <TransactionsView />}
        {currentView === 'profile' && <ProfileView onNavigate={(view) => navigateToView(view as ViewName)} />}
        {currentView === 'admin-salons' && <SalonVerificationAdmin />}
        {currentView === 'admin-buybacks' && <BuybackAdmin />}
        {currentView === 'admin-disputes' && <DisputeAdmin />}
        {currentView === 'admin-orders' && <OrderAdmin />}
        {currentView === 'admin-offers' && (
          <OfferAdmin
            onViewListing={(listingId) => {
              setListingPageId(listingId);
              setCurrentView('listing-page');
              window.history.pushState({ view: 'listing-page', listingId }, '', `/listing/${listingId}`);
              window.scrollTo(0, 0);
            }}
          />
        )}
        {currentView === 'my-buybacks' && <MyBuybackRequests onBack={() => navigateToView('profile')} />}
        {currentView === 'admin-listings' && (
          <ListingAdmin
            onViewListing={(listingId) => {
              setListingPageId(listingId);
              setCurrentView('listing-page');
              window.history.pushState({ view: 'listing-page', listingId }, '', `/listing/${listingId}`);
              window.scrollTo(0, 0);
            }}
          />
        )}
        {currentView === 'salon-certifie' && <SalonCertificationForm />}
        {currentView === 'privacy' && <PrivacyPolicy />}
        {currentView === 'cookie-policy' && <CookiePolicy onNavigate={(view) => navigateToView(view as ViewName)} />}
        {currentView === 'terms' && <TermsOfService />}
        {currentView === 'sales' && <SalesTerms />}
        {currentView === 'refund' && <RefundPolicy />}
        {currentView === 'safety' && <SafetyQuality />}
        {currentView === 'seller-rules' && <SellerRules />}
        {currentView === 'sell-my-hair' && <SellMyHair onStartSelling={handleCreateListingClick} onNavigate={(view) => navigateToView(view as ViewName)} />}
        {currentView === 'buyer-rules' && <BuyerRules />}
        {currentView === 'faq' && <FAQ onNavigate={(view) => navigateToView(view as ViewName)} />}
        {currentView === 'about' && <AboutUs onNavigate={(view) => navigateToView(view as ViewName)} />}
        {currentView === 'guide-coupe' && <GuideCoupe onStartSelling={() => navigateToView('sell-my-hair')} />}
        {currentView === 'buy-european-hair' && (
          <BuyEuropeanHair
            onGoToMarketplace={() => navigateToView('marketplace')}
            onSignUp={() => navigateToView('marketplace')}
          />
        )}
        {currentView === 'not-found' && (
          <div className="-mx-2 sm:-mx-4 lg:-mx-6 -my-4 sm:-my-8">
            <NotFound onGoHome={() => navigateToView('landing')} onGoBack={() => window.history.back()} />
          </div>
        )}
      </main>

      {showCreateListing && (
        <CreateListingForm
          onClose={() => setShowCreateListing(false)}
          onSuccess={() => {
            setShowCreateListing(false);
            setCurrentView('marketplace');
          }}
        />
      )}

      {showProfileRequired && (
        <ProfileCompletionModal onClose={() => setShowProfileRequired(false)} />
      )}

      <AppFooter onNavigate={(view) => navigateToView(view as ViewName)} />
      <CookieBanner />
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
