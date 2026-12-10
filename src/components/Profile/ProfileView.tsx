import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useUnreadOffersCount } from '../../hooks/useUnreadOffers';
import { Database } from '../../lib/database.types';
import { CreditCard as Edit, Trash2, Package, CreditCard, CheckCircle, AlertCircle, MapPin, LogOut, BadgeCheck, Shield, Scissors, AlertOctagon, Bell, Tag } from 'lucide-react';
import { EditListingForm } from '../Listings/EditListingForm';
import { Loader2 } from 'lucide-react';
import { COUNTRIES } from '../../lib/countries';

type Listing = Database['public']['Tables']['listings']['Row'];
type Profile = Database['public']['Tables']['profiles']['Row'];

interface ProfileViewProps {
  onNavigate?: (view: string) => void;
}

export function ProfileView({ onNavigate }: ProfileViewProps = {}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { unreadCount } = useUnreadOffersCount();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    location: '',
    bio: '',
    address_line1: '',
    address_line2: '',
    postal_code: '',
    city: '',
    country: 'FR',
    siret: '',
  });
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [stripeLoading, setStripeLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  useEffect(() => {
    fetchProfile();
    fetchUserListings();
    checkStripeOnboarding();
  }, [user]);

  const [stripeOnboardingLoading, setStripeOnboardingLoading] = useState(false);

  const checkStripeOnboarding = () => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('stripe_onboarding') || params.has('stripe_refresh')) {
      window.history.replaceState({}, '', '/profile');
    }

    if (params.get('stripe_refresh') === 'true') {
      setStripeRefreshNeeded(true);
    }

    verifyStripeAccountStatus();
  };

  const [stripeRefreshNeeded, setStripeRefreshNeeded] = useState(false);
  const [stripePendingVerification, setStripePendingVerification] = useState(false);

  const verifyStripeAccountStatus = async () => {
    if (!user) return;
    setStripeOnboardingLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error(t('profile.sessionExpired'));

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-stripe-account-status`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || t('profile.stripeLinkError'));
      }

      const result = await response.json();

      setStripeRefreshNeeded(result.status === 'incomplete');
      setStripePendingVerification(result.status === 'pending' && !result.onboarding_completed);
      await fetchProfile();
    } catch (err: any) {
      console.error('Stripe status check error:', err);
      setError(err.message || t('profile.stripeConnectionError'));
      fetchProfile();
    } finally {
      setStripeOnboardingLoading(false);
    }
  };

  const fetchProfile = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (fetchError) {
        console.error('Error fetching profile:', fetchError);
        setError(t('profile.errorLoadProfile').replace('{error}', fetchError.message));
        setLoading(false);
        return;
      }

      if (!data) {
        console.log('Profile not found, creating it...');
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            email: user.email,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as any);

        if (insertError) {
          console.error('Error creating profile:', insertError);
          setError(t('profile.errorCreateProfile'));
          setLoading(false);
          return;
        }

        fetchProfile();
        return;
      } else {
        setProfile(data);
        const parts = (data.full_name || '').split(' ');
        const derivedFirst = data.first_name || parts[0] || '';
        const derivedLast = data.last_name || parts.slice(1).join(' ') || '';
        setFormData({
          first_name: derivedFirst,
          last_name: derivedLast,
          phone: data.phone || '',
          location: data.location || '',
          bio: data.bio || '',
          address_line1: data.address_line1 || '',
          address_line2: data.address_line2 || '',
          postal_code: data.postal_code || '',
          city: data.city || '',
          country: data.country || 'FR',
          siret: data.siret || '',
        });
      }
      setLoading(false);
    } catch (err: any) {
      console.error('Unexpected error:', err);
      setError(t('profile.errorUnexpected').replace('{error}', err.message));
      setLoading(false);
    }
  };

  const fetchUserListings = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('listings')
      .select('*')
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false });

    if (data) {
      setListings(data);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    console.log('=== Starting profile update ===');
    console.log('User ID:', user?.id);
    console.log('Form data:', formData);

    setLoading(true);
    setError(null);
    setSaveSuccess(false);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          first_name: formData.first_name.trim(),
          last_name: formData.last_name.trim(),
          full_name: `${formData.first_name.trim()} ${formData.last_name.trim()}`.trim(),
          phone: formData.phone,
          location: formData.location,
          bio: formData.bio,
          address_line1: formData.address_line1,
          address_line2: formData.address_line2,
          postal_code: formData.postal_code,
          city: formData.city,
          country: formData.country,
          siret: formData.siret,
        })
        .eq('id', user!.id)
        .select();

      console.log('Update response:', { data, error });

      if (error) {
        console.error('Error updating profile:', error);
        setError(t('profile.errorUpdateProfile').replace('{error}', error.message));
        setLoading(false);
        return;
      }

      console.log('Profile updated successfully!');
      setSaveSuccess(true);
      setEditing(false);
      setLoading(false);
      await fetchProfile();

      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('Unexpected error:', err);
      setError(t('profile.errorUnexpected').replace('{error}', err.message));
      setLoading(false);
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    if (!confirm(t('common.deleteAccountConfirm'))) return;

    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', listingId);

    if (!error) {
      fetchUserListings();
    }
  };

  const handleUpdateListingStatus = async (listingId: string, status: string) => {
    const { error } = await supabase
      .from('listings')
      .update({ status })
      .eq('id', listingId);

    if (!error) {
      if (status === 'active') {
        await supabase
          .from('transactions')
          .update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
          })
          .eq('listing_id', listingId)
          .in('status', ['pending', 'processing']);
      }
      fetchUserListings();
    }
  };

  const handleStartOnboarding = async () => {
    if (!user) return;
    setStripeLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error(t('profile.sessionExpired'));

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-stripe-account-link`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        // Fallback: try login link (dashboard) which handles already-onboarded accounts
        try {
          const fallbackResponse = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-stripe-login-link`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({}),
            }
          );
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json();
            window.location.href = fallbackData.url;
            return;
          }
        } catch (_fallbackErr) {
          // ignore fallback failure, show original error
        }
        throw new Error(data.error || t('profile.stripeLinkError'));
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (err: any) {
      console.error('Onboarding error:', err);
      setError(err.message || t('profile.stripeConnectionError'));
      setStripeLoading(false);
    }
  };

  const handleOpenStripeDashboard = async () => {
    if (!user) return;
    setStripeLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error(t('profile.sessionExpired'));

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-stripe-login-link`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        // Fallback: try account-link (onboarding) which handles accounts without onboarding
        try {
          const fallbackResponse = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-stripe-account-link`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({}),
            }
          );
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json();
            window.location.href = fallbackData.url;
            return;
          }
        } catch (_fallbackErr) {
          // ignore fallback failure, show original error
        }
        throw new Error(data.error || t('profile.stripeLinkError'));
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (err: any) {
      console.error('Dashboard link error:', err);
      setError(err.message || t('profile.stripeConnectionError'));
      setStripeLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!confirm(t('common.logoutConfirm'))) return;
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const handleDeleteAccount = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error(t('profile.sessionExpired'));
      }

      const { error: deleteError } = await (supabase.rpc as any)('delete_user_account');

      if (deleteError) {
        throw deleteError;
      }

      await supabase.auth.signOut();
      window.location.href = '/';
    } catch (error: any) {
      console.error('Error deleting account:', error);
      setError(t('profile.errorDeleteAccount').replace('{error}', error.message));
      setLoading(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t('common.loadingProfile')}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-red-600 text-center">
          <p className="font-semibold">{t('common.error')}</p>
          <p className="text-sm">{error}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => fetchProfile()}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
          >
            {t('common.retry')}
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t('nav.logout')}
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t('common.noProfileFound')}</div>
      </div>
    );
  }

  return (
    <>
      {editingListing && (
        <EditListingForm
          listing={editingListing}
          onClose={() => setEditingListing(null)}
          onSuccess={() => {
            fetchUserListings();
            setEditingListing(null);
          }}
        />
      )}

      <div className="space-y-6">
      {unreadCount > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => onNavigate?.('offers')}>
          <div className="relative">
            <Bell className="w-6 h-6 text-red-600" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-[8px] text-white font-bold leading-none">{unreadCount > 9 ? '9+' : unreadCount}</span>
            </span>
          </div>
          <div className="flex-1">
            <p className="font-semibold text-red-800">
              {unreadCount} {t('profile.offersNotification')}
            </p>
            <p className="text-sm text-red-600">{t('profile.offersNotificationDesc')}</p>
          </div>
          <span className="text-red-600 text-sm font-medium">{t('profile.seeOffers')}</span>
        </div>
      )}
      {saveSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle className="w-6 h-6 text-green-600" />
          <p className="text-green-800 font-semibold">{t('profile.profileUpdatedSuccess')}</p>
        </div>
      )}
      {stripeOnboardingLoading && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
          <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          <p className="text-blue-800 font-semibold">{t('profile.stripeCheckingStatus')}</p>
        </div>
      )}
      {stripeRefreshNeeded && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-amber-800">{t('profile.stripeIncompleteTitle')}</p>
            <p className="text-sm text-amber-700 mt-1">{t('profile.stripeIncompleteDesc')}</p>
          </div>
          <button
            onClick={() => { setStripeRefreshNeeded(false); handleStartOnboarding(); }}
            disabled={stripeLoading}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 transition-colors text-sm whitespace-nowrap disabled:opacity-50"
          >
            {t('profile.stripeRetryOnboarding')}
          </button>
        </div>
      )}
      {stripePendingVerification && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
          <Loader2 className="w-6 h-6 text-blue-600 flex-shrink-0 animate-spin" />
          <div className="flex-1">
            <p className="font-semibold text-blue-800">{t('profile.stripePendingTitle')}</p>
            <p className="text-sm text-blue-700 mt-1">{t('profile.stripePendingDesc')}</p>
          </div>
          <button
            onClick={verifyStripeAccountStatus}
            disabled={stripeOnboardingLoading}
            className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
          >
            {t('common.retry')}
          </button>
        </div>
      )}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">{t('profile.title')}</h2>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-2 px-4 py-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
            >
              <Edit className="w-4 h-4" />
              {t('common.edit')}
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                <div>
                  <p className="text-red-800 font-semibold">{t('common.error')}</p>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('profile.firstName')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  placeholder="Marie"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('profile.lastName')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  placeholder="Dupont"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('profile.phone')}
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder={t('profile.phonePlaceholder')}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                {t('profile.phoneHelper')}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('profile.location')}
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('profile.bio')}
              </label>
              <textarea
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                rows={4}
              />
            </div>

            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                  {t('profile.mailingAddress')}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      address_line1: '',
                      address_line2: '',
                      postal_code: '',
                      city: '',
                      country: 'FR',
                    });
                  }}
                  className="text-sm text-red-600 hover:text-red-700 font-medium"
                >
                  {t('profile.clearAddress')}
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('profile.addressLine1')}
                  </label>
                  <input
                    type="text"
                    value={formData.address_line1}
                    onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('profile.addressLine2')}
                  </label>
                  <input
                    type="text"
                    value={formData.address_line2}
                    onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('profile.postalCode')}
                    </label>
                    <input
                      type="text"
                      value={formData.postal_code}
                      onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('profile.city')}
                    </label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('profile.country')}
                  </label>
                  <select
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <BadgeCheck className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-bold text-gray-800 mb-2">{t('profile.salonVerificationTitle')}</h3>
                    <p className="text-sm text-gray-700 mb-3">
                      {t('profile.salonVerificationDesc')}
                    </p>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('profile.siret')}
                    </label>
                    <input
                      type="text"
                      value={formData.siret}
                      onChange={(e) => setFormData({ ...formData, siret: e.target.value })}
                      placeholder={t('profile.siretPlaceholder')}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-600 mt-2">
                      {t('profile.siretHelper')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={loading}
                className="px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {t('profile.saving')}
                  </>
                ) : (
                  t('common.save')
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600">{t('profile.firstName')}</label>
                <p className="font-semibold text-gray-800">{profile.first_name || (profile.full_name ? profile.full_name.split(' ')[0] : t('common.notProvided'))}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">{t('profile.lastName')}</label>
                <p className="font-semibold text-gray-800">{profile.last_name || (profile.full_name ? profile.full_name.split(' ').slice(1).join(' ') : t('common.notProvided')) || t('common.notProvided')}</p>
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-600">{t('profile.email')}</label>
              <p className="font-semibold text-gray-800">{profile.email}</p>
            </div>
            {profile.phone && (
              <div>
                <label className="text-sm text-gray-600">{t('profile.phone')}</label>
                <p className="font-semibold text-gray-800">{profile.phone}</p>
              </div>
            )}
            {profile.location && (
              <div>
                <label className="text-sm text-gray-600">{t('profile.location')}</label>
                <p className="font-semibold text-gray-800">{profile.location}</p>
              </div>
            )}
            {profile.bio && (
              <div>
                <label className="text-sm text-gray-600">{t('profile.bio')}</label>
                <p className="text-gray-800">{profile.bio}</p>
              </div>
            )}

            {(profile.address_line1 || profile.postal_code || profile.city) && (
              <div className="border-t pt-4">
                <label className="text-sm text-gray-600 flex items-center gap-2 mb-2">
                  <MapPin className="w-4 h-4" />
                  {t('profile.mailingAddress')}
                </label>
                <div className="text-gray-800">
                  {profile.address_line1 && <p>{profile.address_line1}</p>}
                  {profile.address_line2 && <p>{profile.address_line2}</p>}
                  {(profile.postal_code || profile.city) && (
                    <p>{profile.postal_code} {profile.city}</p>
                  )}
                </div>
              </div>
            )}

            {profile.is_certified_salon && (
              <div className="border-t pt-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <BadgeCheck className="w-8 h-8 text-blue-600" />
                    <div>
                      <h3 className="font-bold text-blue-800">{t('profile.certifiedSalonTitle')}</h3>
                      <p className="text-sm text-gray-700">
                        {t('profile.certifiedSalonDesc')}
                      </p>
                      {profile.siret && (
                        <p className="text-xs text-gray-600 mt-1">
                          {t('profile.siret')}: {profile.siret}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mes demandes de rachat */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center">
              <Scissors className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">{t('profile.buybackRequests')}</h2>
              <p className="text-sm text-gray-600">{t('profile.buybackRequestsDesc')}</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate?.('my-buybacks')}
            className="px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2"
          >
            <Scissors className="w-5 h-5" />
            {t('profile.viewRequests')}
          </button>
        </div>
      </div>

      {!profile.is_certified_salon && (
        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-xl shadow-md p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">{t('profile.becomeCertifiedTitle')}</h2>
                <p className="text-sm text-gray-600">{t('profile.becomeCertifiedDesc')}</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate?.('salon-certifie')}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Shield className="w-5 h-5" />
              {t('profile.requestBadge')}
            </button>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            <p>{t('profile.certifyDescLine')}</p>
          </div>
        </div>
      )}

      {profile.is_certified_salon && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl shadow-md p-6 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                {t('profile.certifiedBadgeTitle')}
                <Shield className="w-6 h-6 text-green-600" />
              </h2>
              <p className="text-sm text-gray-600">{t('profile.certifiedBadgeDesc')}</p>
            </div>
          </div>
        </div>
      )}

      {profile.email === 'stephaniebuisson1115@gmail.com' && (
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-xl shadow-md p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">{t('profile.administration')}</h2>
                <p className="text-sm text-gray-600">{t('profile.manageSalonCerts')}</p>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => onNavigate?.('admin-salons')}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors flex items-center gap-2"
              >
                <Shield className="w-5 h-5" />
                {t('profile.salonCerts')}
              </button>
              <button
                onClick={() => onNavigate?.('admin-listings')}
                className="px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2"
              >
                <Package className="w-5 h-5" />
                {t('profile.listingManagement')}
              </button>
              <button
                onClick={() => onNavigate?.('admin-buybacks')}
                className="px-6 py-3 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
              >
                <Scissors className="w-5 h-5" />
                {t('profile.buybacks')}
              </button>
              <button
                onClick={() => onNavigate?.('admin-disputes')}
                className="px-6 py-3 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 transition-colors flex items-center gap-2"
              >
                <AlertOctagon className="w-5 h-5" />
                {t('profile.disputeManagement')}
              </button>
              <button
                onClick={() => onNavigate?.('admin-offers')}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center gap-2"
              >
                <Tag className="w-5 h-5" />
                {t('profile.offerManagement')}
              </button>
              <button
                onClick={() => onNavigate?.('admin-orders')}
                className="px-6 py-3 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
              >
                <Package className="w-5 h-5" />
                Suivi des commandes
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-emerald-600" />
              <h2 className="text-2xl font-bold text-gray-800">{t('profile.bankingInfo')}</h2>
            </div>
            {profile.stripe_onboarding_completed ? (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">{t('profile.accountVerified')}</span>
              </div>
            ) : profile.stripe_account_id && (profile.stripe_account_status === 'pending' || profile.stripe_account_status === 'incomplete') ? (
              <div className="flex items-center gap-2 text-blue-600">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="font-semibold">{t('profile.stripePendingTitle')}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-yellow-600">
                <AlertCircle className="w-5 h-5" />
                <span className="font-semibold">{t('profile.setupRequired')}</span>
              </div>
            )}
          </div>

          {profile.stripe_onboarding_completed && profile.stripe_account_id ? (
            <div className="space-y-4">
              <p className="text-gray-600">
                {t('profile.bankAccountConfigured')}
              </p>
              <button
                onClick={handleOpenStripeDashboard}
                disabled={stripeLoading}
                className="px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {stripeLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <CreditCard className="w-5 h-5" />
                )}
                {t('profile.manageBankInfo')}
              </button>
            </div>
          ) : profile.stripe_account_id && (profile.stripe_account_status === 'pending' || profile.stripe_account_status === 'incomplete') ? (
            <div className="space-y-4">
              {profile.stripe_account_status === 'incomplete' ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">
                      {t('profile.stripeIncompleteTitle')}
                    </p>
                    <p className="text-sm text-amber-800 mt-1">
                      {t('profile.stripeIncompleteDesc')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
                  <Loader2 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5 animate-spin" />
                  <div>
                    <p className="text-sm font-semibold text-blue-900">
                      {t('profile.stripePendingTitle')}
                    </p>
                    <p className="text-sm text-blue-800 mt-1">
                      {t('profile.stripePendingDesc')}
                    </p>
                  </div>
                </div>
              )}
              <p className="text-gray-600">
                {t('profile.stripePendingInfo')}
              </p>
              <div className="flex gap-3 flex-wrap">
                <button
                  onClick={handleStartOnboarding}
                  disabled={stripeLoading}
                  className="px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {stripeLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CreditCard className="w-5 h-5" />
                  )}
                  {profile.stripe_account_status === 'incomplete' ? t('profile.stripeRetryOnboarding') : t('profile.manageBankInfo')}
                </button>
                <button
                  onClick={handleOpenStripeDashboard}
                  disabled={stripeLoading}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {stripeLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CreditCard className="w-5 h-5" />
                  )}
                  {t('profile.manageBankInfo')}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-800">
                    {t('profile.noBankWarning')}
                  </p>
                </div>
              </div>
              <p className="text-gray-600">
                {t('profile.toReceivePayments')}
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-900">
                  {t('profile.sellersProAndIndividual')}
                </p>
                <p className="text-sm text-blue-800 mt-1">
                  {t('profile.proAccountDesc')}
                </p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <p className="text-sm text-emerald-800">
                  <strong>{t('profile.requiredInfo')}</strong>
                </p>
                <ul className="list-disc list-inside text-sm text-emerald-800 mt-2 space-y-1">
                  <li>{t('profile.reqId')}</li>
                  <li>{t('profile.reqBankDetails')}</li>
                  <li>{t('profile.reqPersonalInfo')}</li>
                </ul>
              </div>
              <button
                onClick={handleStartOnboarding}
                disabled={stripeLoading}
                className="px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {stripeLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <CreditCard className="w-5 h-5" />
                )}
                {t('profile.setupBankAccount')}
              </button>
            </div>
          )}
        </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-2 mb-6">
          <Package className="w-6 h-6 text-emerald-600" />
          <h2 className="text-2xl font-bold text-gray-800">{t('profile.myListings')}</h2>
          <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-sm font-semibold">
            {listings.length}
          </span>
        </div>

        {listings.length === 0 ? (
          <p className="text-gray-500 text-center py-8">{t('profile.noListingsYet')}</p>
        ) : (
          <div className="space-y-4">
            {listings.map((listing) => {
              const images = Array.isArray(listing.images) ? listing.images as string[] : [];
              const mainImage = images[0] || 'https://images.pexels.com/photos/3993449/pexels-photo-3993449.jpeg';

              return (
                <div
                  key={listing.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-emerald-300 transition-colors"
                >
                  <div className="flex gap-4">
                    <img
                      src={mainImage}
                      alt={listing.title}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-800 text-lg">{listing.title}</h3>
                          <p className="text-emerald-600 font-bold text-xl">{listing.price}€</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingListing(listing)}
                            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title={t('common.edit')}
                          >
                            <Edit className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDeleteListing(listing.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title={t('common.delete')}
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            listing.status === 'active'
                              ? 'bg-green-100 text-green-700'
                              : listing.status === 'sold'
                              ? 'bg-gray-100 text-gray-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {listing.status === 'active'
                            ? t('listing.active')
                            : listing.status === 'sold'
                            ? t('listing.sold')
                            : t('listing.reserved')}
                        </span>
                        {listing.status === 'active' && (
                          <>
                            <button
                              onClick={() => handleUpdateListingStatus(listing.id, 'reserved')}
                              className="text-sm text-yellow-600 hover:underline"
                            >
                              {t('listing.markReserved')}
                            </button>
                            <button
                              onClick={() => handleUpdateListingStatus(listing.id, 'sold')}
                              className="text-sm text-gray-600 hover:underline"
                            >
                              {t('listing.markSold')}
                            </button>
                          </>
                        )}
                        {listing.status !== 'active' && (
                          <button
                            onClick={() => handleUpdateListingStatus(listing.id, 'active')}
                            className="text-sm text-emerald-600 hover:underline"
                          >
                            {t('listing.reactivate')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <LogOut className="w-6 h-6 text-gray-600" />
            <h2 className="text-2xl font-bold text-gray-800">{t('nav.logout')}</h2>
          </div>
          <button
            onClick={handleLogout}
            className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
          >
            {t('nav.logout')}
          </button>
        </div>

        <div className="border-t pt-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-3 mb-3">
              <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-bold text-red-800 mb-1">{t('profile.dangerZone')}</h3>
                <p className="text-sm text-red-700 mb-3">
                  {t('profile.deleteAccountDesc')}
                </p>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  disabled={loading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  {t('profile.deletePermanently')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

      {/* Modal de confirmation de suppression de compte */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-red-600 px-6 py-5 text-white text-center">
              <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-lg font-bold">{t('profile.deleteAccountTitle')}</h3>
              <p className="text-red-100 text-sm mt-1">{t('profile.deleteAccountWarning')}</p>
            </div>
            <div className="px-6 py-5">
              <ul className="text-sm text-gray-600 space-y-2 bg-red-50 border border-red-100 rounded-xl p-4 mb-5">
                {t('profile.deleteAccountItems').split(';').map((item, i) => (
                  <li key={i} className="flex items-center gap-2"><AlertCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" /> {item}</li>
                ))}
              </ul>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={loading}
                  className="flex-1 py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-all disabled:opacity-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={loading}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading
                    ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <><Trash2 className="w-4 h-4" /> {t('profile.deleteAccountConfirmBtn')}</>
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
