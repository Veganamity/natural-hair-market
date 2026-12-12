import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Database } from '../../lib/database.types';
import { Check, X, Tag, Eye, CreditCard, ArrowLeftRight } from 'lucide-react';
import { ListingDetails } from '../Listings/ListingDetails';
import { PaymentModal } from '../Payment/PaymentModal';

type Offer = Database['public']['Tables']['offers']['Row'];
type Listing = Database['public']['Tables']['listings']['Row'];
type Profile = Database['public']['Tables']['profiles']['Row'];

interface OfferWithDetails extends Offer {
  listing: Listing;
  buyer: Profile;
}

export function OffersView() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [receivedOffers, setReceivedOffers] = useState<OfferWithDetails[]>([]);
  const [sentOffers, setSentOffers] = useState<OfferWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'received' | 'sent'>('received');
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedOfferForPayment, setSelectedOfferForPayment] = useState<OfferWithDetails | null>(null);
  const [counterOfferId, setCounterOfferId] = useState<string | null>(null);
  const [counterAmount, setCounterAmount] = useState('');
  const [counterMessage, setCounterMessage] = useState('');
  const [counterLoading, setCounterLoading] = useState(false);

  useEffect(() => {
    fetchOffers();
    fetchFavorites();
  }, [user]);

  useEffect(() => {
    if (activeTab === 'received' && receivedOffers.length > 0) {
      markOffersAsRead();
    } else if (activeTab === 'sent' && sentOffers.length > 0) {
      markSentOffersAsRead();
    }
  }, [activeTab, receivedOffers, sentOffers]);

  const fetchFavorites = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', user.id);

    if (data) {
      setFavorites(data.map((fav) => fav.listing_id));
    }
  };

  const fetchOffers = async () => {
    if (!user) return;

    setLoading(true);

    const { data: userListings } = await supabase
      .from('listings')
      .select('id')
      .eq('seller_id', user.id);

    const listingIds = userListings?.map((l) => l.id) || [];

    if (listingIds.length > 0) {
      const { data: received } = await supabase
        .from('offers')
        .select('*, listing:listings(*)')
        .in('listing_id', listingIds)
        .order('created_at', { ascending: false });

      if (received) {
        const offersWithBuyers = await Promise.all(
          received.map(async (offer: any) => {
            const { data: buyer } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', offer.buyer_id)
              .maybeSingle();
            return { ...offer, buyer };
          })
        );
        setReceivedOffers(offersWithBuyers as any);
      }
    }

    const { data: sent } = await supabase
      .from('offers')
      .select('*, listing:listings(*)')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false });

    if (sent) {
      const offersWithBuyers = await Promise.all(
        sent.map(async (offer: any) => {
          const { data: buyer } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', offer.buyer_id)
            .maybeSingle();
          return { ...offer, buyer };
        })
      );
      setSentOffers(offersWithBuyers as any);
    }
    setLoading(false);
  };

  const markOffersAsRead = async () => {
    if (!user || receivedOffers.length === 0) return;

    const unreadOfferIds = receivedOffers
      .filter(offer => !(offer as any).seller_read && offer.status === 'pending')
      .map(offer => offer.id);

    if (unreadOfferIds.length > 0) {
      await supabase
        .from('offers')
        .update({ seller_read: true } as any)
        .in('id', unreadOfferIds);
    }
  };

  const markSentOffersAsRead = async () => {
    if (!user || sentOffers.length === 0) return;

    const unreadCounterIds = sentOffers
      .filter((offer) => offer.status === 'countered' && !(offer as any).buyer_counter_read)
      .map((offer) => offer.id);

    const unreadOfferIds = sentOffers
      .filter((offer) => offer.status !== 'countered' && !(offer as any).buyer_read_status)
      .map((offer) => offer.id);

    if (unreadCounterIds.length > 0) {
      for (const id of unreadCounterIds) {
        await (supabase.rpc as any)('mark_counter_offer_read', { p_offer_id: id });
      }
    }

    if (unreadOfferIds.length > 0) {
      await supabase
        .from('offers')
        .update({ buyer_read_status: true })
        .in('id', unreadOfferIds);
    }
  };

  const sendBuyerOfferNotification = async (offerId: string, status: 'accepted' | 'rejected' | 'countered') => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-buyer-offer`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ offer_id: offerId, status }),
        }
      );
    } catch (_err) {
      // Notification failure should not block the offer flow
    }
  };

  const handleAcceptOffer = async (offerId: string) => {
    const { error } = await supabase
      .from('offers')
      .update({
        status: 'accepted',
        updated_at: new Date().toISOString(),
        buyer_read_status: false
      })
      .eq('id', offerId);

    if (!error) {
      sendBuyerOfferNotification(offerId, 'accepted');
      alert(t('offers.offerAccepted'));
      fetchOffers();
    }
  };

  const handleRejectOffer = async (offerId: string) => {
    const { error } = await supabase
      .from('offers')
      .update({
        status: 'rejected',
        updated_at: new Date().toISOString(),
        buyer_read_status: false
      })
      .eq('id', offerId);

    if (!error) {
      sendBuyerOfferNotification(offerId, 'rejected');
      alert(t('offers.offerRejected'));
      fetchOffers();
    }
  };

  const handleCounterOffer = async (offerId: string) => {
    const amount = parseFloat(counterAmount.replace(',', '.'));
    if (!amount || amount <= 0) {
      alert(t('offers.counterInvalidAmount'));
      return;
    }
    setCounterLoading(true);
    try {
      const { error } = await supabase
        .from('offers')
        .update({
          status: 'countered',
          counter_amount: amount,
          counter_message: counterMessage.trim() || null,
          countered_at: new Date().toISOString(),
          buyer_counter_read: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', offerId)
        .eq('status', 'pending');

      if (error) throw error;

      sendBuyerOfferNotification(offerId, 'countered');
      alert(t('offers.counterSent'));
      setCounterOfferId(null);
      setCounterAmount('');
      setCounterMessage('');
      fetchOffers();
    } catch (err: any) {
      alert(`${t('offers.counterError')} ${err.message || ''}`);
    } finally {
      setCounterLoading(false);
    }
  };

  const handleRespondToCounter = async (offerId: string, accept: boolean) => {
    setCounterLoading(true);
    try {
      const { data, error } = await (supabase.rpc as any)('respond_to_counter_offer', {
        p_offer_id: offerId,
        p_accept: accept,
      });
      if (error) throw error;
      if (!data?.success) throw new Error('unexpected response');
      alert(accept ? t('offers.counterAccepted') : t('offers.counterDeclined'));
      fetchOffers();
    } catch (err: any) {
      alert(`${t('offers.counterError')} ${err.message || ''}`);
    } finally {
      setCounterLoading(false);
    }
  };

  const handleWithdrawOffer = async (offerId: string) => {
    const { error } = await supabase
      .from('offers')
      .update({ status: 'withdrawn', updated_at: new Date().toISOString() })
      .eq('id', offerId);

    if (!error) {
      alert(t('offers.offerWithdrawn'));
      fetchOffers();
    }
  };



  const handleFavoriteToggle = async (listingId: string) => {
    if (!user) return;

    if (favorites.includes(listingId)) {
      await supabase
        .from('favorites')
        .delete()
        .eq('listing_id', listingId)
        .eq('user_id', user.id);
      setFavorites(favorites.filter((id) => id !== listingId));
    } else {
      await supabase
        .from('favorites')
        .insert({ listing_id: listingId, user_id: user.id });
      setFavorites([...favorites, listingId]);
    }
  };

  const handlePayForOffer = (offer: OfferWithDetails) => {
    setSelectedOfferForPayment(offer);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    setShowPaymentModal(false);
    setSelectedOfferForPayment(null);
    fetchOffers();
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      accepted: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      withdrawn: 'bg-gray-100 text-gray-800',
      countered: 'bg-orange-100 text-orange-800',
    };

    const labels = {
      pending: t('offers.pending'),
      accepted: t('offers.accepted'),
      rejected: t('offers.rejected'),
      withdrawn: t('offers.withdrawn'),
      countered: t('offers.countered'),
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badges[status as keyof typeof badges]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t('offers.loading')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2 mb-4">
          <Tag className="w-7 h-7 text-teal-600" />
          {t('offers.title')}
        </h2>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('received')}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'received'
                ? 'bg-teal-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {t('offers.received')} ({receivedOffers.length})
          </button>
          <button
            onClick={() => setActiveTab('sent')}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'sent'
                ? 'bg-teal-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {t('offers.sent')} ({sentOffers.length})
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {activeTab === 'received' && receivedOffers.length === 0 && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <p className="text-gray-500">{t('offers.noReceived')}</p>
          </div>
        )}

        {activeTab === 'sent' && sentOffers.length === 0 && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <p className="text-gray-500">{t('offers.noSent')}</p>
          </div>
        )}

        {activeTab === 'received' &&
          receivedOffers.map((offer) => (
            <div key={offer.id} className="bg-white rounded-xl shadow-md p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <button
                        onClick={() => setSelectedListing(offer.listing)}
                        className="font-bold text-gray-800 text-lg mb-1 hover:text-teal-600 transition-colors flex items-center gap-2"
                      >
                        {offer.listing.title}
                        <Eye className="w-4 h-4" />
                      </button>
                      <p className="text-sm text-gray-600 mb-2">
                        {t('offers.from')} <span className="font-semibold">{offer.buyer.full_name || t('common.user')}</span>
                      </p>
                    </div>
                    {getStatusBadge(offer.status)}
                  </div>
                  <div className="flex items-center gap-4 mb-2">
                    <div>
                      <span className="text-sm text-gray-600">{t('offers.askedPrice')}</span>
                      <span className="ml-2 font-semibold text-gray-800">{offer.listing.price}€</span>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">{t('offers.offerAmount')}</span>
                      <span className="ml-2 font-bold text-teal-600 text-lg">{offer.amount}€</span>
                    </div>
                  </div>
                  {offer.message && (
                    <p className="text-sm text-gray-600 italic bg-gray-50 p-3 rounded-lg">
                      "{offer.message}"
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {offer.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAcceptOffer(offer.id)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        {t('offers.accept')}
                      </button>
                      <button
                        onClick={() => {
                          setCounterOfferId(counterOfferId === offer.id ? null : offer.id);
                          setCounterAmount('');
                          setCounterMessage('');
                        }}
                        className="px-4 py-2 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
                      >
                        <ArrowLeftRight className="w-4 h-4" />
                        {t('offers.counterButton')}
                      </button>
                      <button
                        onClick={() => handleRejectOffer(offer.id)}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center gap-2"
                      >
                        <X className="w-4 h-4" />
                        {t('offers.refuse')}
                      </button>
                    </div>
                  )}
                  {offer.status === 'countered' && (
                    <p className="text-sm text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
                      {t('offers.counterWaitingBuyer')}
                    </p>
                  )}
                </div>
              </div>
              {offer.status === 'pending' && counterOfferId === offer.id && (
                <div className="mt-4 bg-teal-50 border border-teal-200 rounded-lg p-4 space-y-3">
                  <p className="text-sm font-semibold text-teal-800">
                    {t('offers.counterFormTitle')} {offer.listing.price}€
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-teal-800 mb-1">{t('offers.counterPriceLabel')}</label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={counterAmount}
                        onChange={(e) => setCounterAmount(e.target.value)}
                        className="w-full px-3 py-2 border border-teal-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                        placeholder={t('offers.counterPricePlaceholder')}
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-teal-800 mb-1">{t('offers.counterMessageLabel')}</label>
                      <input
                        type="text"
                        maxLength={300}
                        value={counterMessage}
                        onChange={(e) => setCounterMessage(e.target.value)}
                        className="w-full px-3 py-2 border border-teal-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                        placeholder={t('offers.counterMessagePlaceholder')}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleCounterOffer(offer.id)}
                      disabled={counterLoading}
                      className="px-4 py-2 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 transition-colors disabled:opacity-50"
                    >
                      {counterLoading ? t('offers.sending') : t('offers.counterSubmit')}
                    </button>
                    <button
                      onClick={() => setCounterOfferId(null)}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

        {activeTab === 'sent' &&
          sentOffers.map((offer) => (
            <div key={offer.id} className="bg-white rounded-xl shadow-md p-6 relative">
              {(offer.status === 'countered' ? !(offer as any).buyer_counter_read : !(offer as any).buyer_read_status) && (
                <div className="absolute top-4 right-4">
                  <div className="relative">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <div className="absolute inset-0 w-3 h-3 bg-red-500 rounded-full animate-ping opacity-75"></div>
                  </div>
                </div>
              )}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <button
                        onClick={() => setSelectedListing(offer.listing)}
                        className="font-bold text-gray-800 text-lg mb-1 hover:text-teal-600 transition-colors flex items-center gap-2"
                      >
                        {offer.listing.title}
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                    {getStatusBadge(offer.status)}
                  </div>
                  <div className="flex items-center gap-4 mb-2">
                    <div>
                      <span className="text-sm text-gray-600">{t('offers.askedPrice')}</span>
                      <span className="ml-2 font-semibold text-gray-800">{offer.listing.price}€</span>
                    </div>
                    {offer.status === 'countered' && offer.counter_amount != null ? (
                      <>
                        <div>
                          <span className="text-sm text-gray-600">{t('offers.yourOffer')}</span>
                          <span className="ml-2 font-semibold text-gray-500 line-through">{offer.amount}€</span>
                        </div>
                        <div>
                          <span className="text-sm text-gray-600">{t('offers.counterProposedPrice')}</span>
                          <span className="ml-2 font-bold text-orange-600 text-lg">{offer.counter_amount}€</span>
                        </div>
                      </>
                    ) : (
                      <div>
                        <span className="text-sm text-gray-600">{t('offers.yourOffer')}</span>
                        <span className="ml-2 font-bold text-teal-600 text-lg">{offer.amount}€</span>
                      </div>
                    )}
                  </div>
                  {offer.status === 'countered' && offer.counter_message && (
                    <p className="text-sm text-orange-800 bg-orange-50 border border-orange-200 p-3 rounded-lg">
                      {offer.counter_message}
                    </p>
                  )}
                  {offer.message && (
                    <p className="text-sm text-gray-600 italic bg-gray-50 p-3 rounded-lg">
                      "{offer.message}"
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {offer.status === 'pending' && (
                    <button
                      onClick={() => handleWithdrawOffer(offer.id)}
                      className="px-4 py-2 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors"
                    >
                      {t('offers.withdraw')}
                    </button>
                  )}
                  {offer.status === 'countered' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRespondToCounter(offer.id, true)}
                        disabled={counterLoading}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        {t('offers.counterAcceptButton')}
                      </button>
                      <button
                        onClick={() => handleRespondToCounter(offer.id, false)}
                        disabled={counterLoading}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                        {t('offers.counterDeclineButton')}
                      </button>
                    </div>
                  )}
                  {offer.status === 'accepted' && (
                    <button
                      onClick={() => handlePayForOffer(offer)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <CreditCard className="w-4 h-4" />
                      {t('offers.payNow')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
      </div>

      {selectedListing && (
        <ListingDetails
          listing={selectedListing}
          onClose={() => setSelectedListing(null)}
          onFavoriteToggle={handleFavoriteToggle}
          isFavorited={favorites.includes(selectedListing.id)}
        />
      )}

      {showPaymentModal && selectedOfferForPayment && (
        <PaymentModal
          listingId={selectedOfferForPayment.listing.id}
          listingTitle={selectedOfferForPayment.listing.title}
          amount={selectedOfferForPayment.amount}
          weightGrams={selectedOfferForPayment.listing.weight_grams || 100}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedOfferForPayment(null);
          }}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}
