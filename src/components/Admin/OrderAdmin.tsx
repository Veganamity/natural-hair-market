import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { AlertCircle, Package, User, Truck, FileText, Search, CreditCard, MapPin, Phone, Mail, Clock, RefreshCw, Download } from 'lucide-react';
import { downloadInvoicePDF } from '../../lib/invoiceGenerator';

interface OrderTransaction {
  id: string;
  created_at: string;
  amount: number;
  seller_amount: number;
  platform_fee: number;
  status: string;
  delivery_status: string | null;
  shipping_status: string | null;
  shipping_method: string | null;
  shipping_carrier: string | null;
  shipping_cost: number | null;
  tracking_number: string | null;
  shipping_label_tracking_number: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  captured_at: string | null;
  cancelled_at: string | null;
  transfer_id: string | null;
  stripe_payment_intent_id: string | null;
  sendcloud_parcel_id: string | null;
  shipping_address: string | null;
  relay_point_name: string | null;
  relay_point_address: string | null;
  relay_point_postal_code: string | null;
  relay_point_city: string | null;
  sender_address: Record<string, unknown> | null;
  dispute_opened_at: string | null;
  dispute_reason: string | null;
  listing_id: string | null;
  buyer_id: string | null;
  seller_id: string | null;
  listing: { title: string } | null;
  buyer_profile: OrderParty | null;
  seller_profile: OrderParty | null;
}

interface OrderParty {
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  postal_code: string | null;
  city: string | null;
  country: string | null;
}

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  pending: { label: 'En attente', className: 'bg-yellow-100 text-yellow-700' },
  processing: { label: 'En traitement', className: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Payée', className: 'bg-emerald-100 text-emerald-700' },
  shipped: { label: 'Expédiée', className: 'bg-indigo-100 text-indigo-700' },
  delivered: { label: 'Livrée', className: 'bg-green-100 text-green-700' },
  completed: { label: 'Terminée', className: 'bg-green-100 text-green-800' },
  captured: { label: 'Paiement capturé', className: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: 'Annulée', className: 'bg-gray-100 text-gray-600' },
  auto_cancelled: { label: 'Annulée auto', className: 'bg-gray-100 text-gray-600' },
  refunded: { label: 'Remboursée', className: 'bg-red-100 text-red-700' },
  disputed: { label: 'Litige', className: 'bg-red-100 text-red-800' },
};

export default function OrderAdmin() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<OrderTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const isAdmin = profile?.email === 'stephaniebuisson1115@gmail.com';

  useEffect(() => {
    if (isAdmin) loadOrders();
  }, [isAdmin]);

  const loadOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('transactions')
      .select(`
        id, created_at, amount, seller_amount, platform_fee, status, delivery_status,
        shipping_status, shipping_method, shipping_carrier, shipping_cost,
        tracking_number, shipping_label_tracking_number, shipped_at, delivered_at,
        captured_at, cancelled_at, transfer_id, stripe_payment_intent_id,
        sendcloud_parcel_id, shipping_address, relay_point_name, relay_point_address,
        relay_point_postal_code, relay_point_city, sender_address,
        dispute_opened_at, dispute_reason, listing_id, buyer_id, seller_id,
        listing:listings(title)
      `)
      .order('created_at', { ascending: false })
      .limit(500);

    if (error || !data) {
      console.error('Erreur chargement commandes:', error?.message);
      setLoading(false);
      return;
    }

    const rows = data as any[];
    const allUserIds = [...new Set([
      ...rows.map((r) => r.buyer_id),
      ...rows.map((r) => r.seller_id),
    ].filter(Boolean))];

    let profileMap: Record<string, OrderParty> = {};
    if (allUserIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, first_name, last_name, email, phone, address_line1, address_line2, postal_code, city, country')
        .in('id', allUserIds);
      for (const p of profilesData || []) {
        profileMap[p.id] = p;
      }
    }

    setOrders(rows.map((r) => ({
      ...r,
      buyer_profile: profileMap[r.buyer_id] || null,
      seller_profile: profileMap[r.seller_id] || null,
    })));
    setLoading(false);
  };

  const invoiceRef = (tx: OrderTransaction) => {
    const d = new Date(tx.created_at);
    return `FAC-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${tx.id.substring(0, 8).toUpperCase()}`;
  };

  const trackingNumber = (tx: OrderTransaction) =>
    tx.shipping_label_tracking_number || tx.tracking_number;

  const handleDownloadInvoice = async (tx: OrderTransaction) => {
    if (!tx.buyer_profile || !tx.seller_profile) {
      alert('Coordonnées acheteur/vendeur incomplètes : facture indisponible.');
      return;
    }
    const { data: listing } = await supabase
      .from('listings')
      .select('*')
      .eq('id', tx.listing_id)
      .maybeSingle();

    downloadInvoicePDF({
      transaction: {
        ...(tx as unknown as Record<string, unknown>),
        marketplace_commission_rate: Number(tx.amount) > 0 ? Number(tx.platform_fee) / Number(tx.amount) : 0,
      },
      listing: (listing as unknown as OrderTransaction['listing'] & Record<string, unknown>) || null,
      buyer: tx.buyer_profile,
      seller: tx.seller_profile,
    } as unknown as Parameters<typeof downloadInvoicePDF>[0]);
  };

  const filtered = orders.filter((tx) => {
    if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      tx.id.toLowerCase().includes(q) ||
      (tx.listing?.title || '').toLowerCase().includes(q) ||
      (tx.buyer_profile?.email || '').toLowerCase().includes(q) ||
      (tx.buyer_profile?.full_name || '').toLowerCase().includes(q) ||
      (tx.seller_profile?.email || '').toLowerCase().includes(q) ||
      (tx.seller_profile?.full_name || '').toLowerCase().includes(q) ||
      (trackingNumber(tx) || '').toLowerCase().includes(q) ||
      (tx.stripe_payment_intent_id || '').toLowerCase().includes(q)
    );
  });

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  const PartyCard = ({ title, party, accent }: { title: string; party: OrderParty | null; accent: string }) => (
    <div className={`border rounded-lg p-4 ${accent}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2 flex items-center gap-1.5">
        <User className="w-3.5 h-3.5" /> {title}
      </p>
      {party ? (
        <div className="space-y-1.5 text-sm text-gray-800">
          <p className="font-bold">{party.first_name || party.last_name ? `${party.first_name || ''} ${party.last_name || ''}`.trim() : party.full_name || '—'}</p>
          {party.email && (
            <p className="flex items-center gap-1.5 text-gray-600">
              <Mail className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
              <a href={`mailto:${party.email}`} className="hover:text-emerald-600 break-all">{party.email}</a>
            </p>
          )}
          {party.phone && (
            <p className="flex items-center gap-1.5 text-gray-600">
              <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
              <a href={`tel:${party.phone}`} className="hover:text-emerald-600">{party.phone}</a>
            </p>
          )}
          {(party.address_line1 || party.city) && (
            <p className="flex items-start gap-1.5 text-gray-600">
              <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
              <span>
                {party.address_line1}{party.address_line2 ? `, ${party.address_line2}` : ''}
                {party.postal_code || party.city ? <><br />{party.postal_code} {party.city}</> : null}
                {party.country ? <><br />{party.country}</> : null}
              </span>
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-400">Informations indisponibles</p>
      )}
    </div>
  );

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Accès refusé</h2>
          <p className="text-gray-600">Vous n'avez pas les permissions pour accéder à cette page.</p>
        </div>
      </div>
    );
  }

  const activeStatuses = ['pending', 'processing', 'paid', 'shipped', 'disputed'];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8 text-emerald-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Suivi des commandes</h1>
              <p className="text-sm text-gray-500">{filtered.length} commande{filtered.length > 1 ? 's' : ''} — colis, facture, coordonnées</p>
            </div>
          </div>
          <button
            onClick={loadOrders}
            className="flex items-center gap-2 px-4 py-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors text-sm font-medium self-start"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher : n° commande, nom, email, n° de suivi, référence paiement..."
              className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
          >
            <option value="all">Tous les statuts</option>
            {activeStatuses.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]?.label || s}</option>
            ))}
            <option value="completed">Terminées</option>
            <option value="refunded">Remboursées</option>
            <option value="cancelled">Annulées</option>
            <option value="auto_cancelled">Annulées auto</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mb-3" />
            <p className="text-gray-500">Chargement des commandes...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">Aucune commande trouvée.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((tx) => {
              const st = STATUS_LABELS[tx.status] || { label: tx.status, className: 'bg-gray-100 text-gray-600' };
              const isExpanded = expandedId === tx.id;
              const hasDispute = !!tx.dispute_opened_at;
              return (
                <div key={tx.id} className={`border rounded-xl overflow-hidden transition-colors ${hasDispute ? 'border-red-200' : 'border-gray-200'} hover:border-emerald-300`}>
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : tx.id)}
                    className="w-full text-left p-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${st.className}`}>{st.label}</span>
                        <span className="font-semibold text-gray-900 truncate">{tx.listing?.title || 'Annonce supprimée'}</span>
                        <span className="text-xs font-mono text-gray-400">#{tx.id.substring(0, 8)}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(tx.created_at)} · Acheteur : {tx.buyer_profile?.full_name || tx.buyer_profile?.email || '—'} · Vendeur : {tx.seller_profile?.full_name || tx.seller_profile?.email || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <div className="text-right">
                        <p className="font-bold text-gray-900">{Number(tx.amount).toFixed(2)}€</p>
                        <p className="text-xs text-emerald-600">Vendeur : {Number(tx.seller_amount).toFixed(2)}€</p>
                      </div>
                      {trackingNumber(tx) && (
                        <Truck className="w-5 h-5 text-indigo-500" title="Colis avec suivi" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-4">
                      {hasDispute && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                          <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-1">Litige ouvert le {formatDate(tx.dispute_opened_at)}</p>
                          {tx.dispute_reason && <p className="text-sm text-red-800 italic">"{tx.dispute_reason}"</p>}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <PartyCard title="Acheteur" party={tx.buyer_profile} accent="bg-blue-50/50 border-blue-200" />
                        <PartyCard title="Vendeur" party={tx.seller_profile} accent="bg-emerald-50/50 border-emerald-200" />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2 flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5" /> Livraison
                          </p>
                          <div className="space-y-1 text-sm text-gray-700">
                            <p><span className="text-gray-500">Transporteur :</span> {tx.shipping_carrier || tx.shipping_method || '—'}</p>
                            <p><span className="text-gray-500">Suivi :</span> <span className="font-mono">{trackingNumber(tx) || '—'}</span></p>
                            <p><span className="text-gray-500">Colis SendCloud :</span> <span className="font-mono">{tx.sendcloud_parcel_id || '—'}</span></p>
                            <p><span className="text-gray-500">Expédié le :</span> {formatDate(tx.shipped_at)}</p>
                            <p><span className="text-gray-500">Livré le :</span> {formatDate(tx.delivered_at)}</p>
                            {tx.relay_point_name && (
                              <p className="flex items-start gap-1.5 mt-1 text-gray-600">
                                <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
                                <span>Point relais : {tx.relay_point_name}<br />{tx.relay_point_address} {tx.relay_point_postal_code} {tx.relay_point_city}</span>
                              </p>
                            )}
                            {tx.shipping_address && !tx.relay_point_name && (
                              <p className="flex items-start gap-1.5 mt-1 text-gray-600">
                                <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
                                <span>Adresse de livraison :<br />{tx.shipping_address}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2 flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5" /> Paiement
                          </p>
                          <div className="space-y-1 text-sm text-gray-700">
                            <p><span className="text-gray-500">Total acheteur :</span> <span className="font-bold">{Number(tx.amount).toFixed(2)}€</span></p>
                            <p><span className="text-gray-500">Vendeur :</span> <span className="font-bold text-emerald-600">{Number(tx.seller_amount).toFixed(2)}€</span></p>
                            <p><span className="text-gray-500">Commission :</span> {Number(tx.platform_fee).toFixed(2)}€</p>
                            <p><span className="text-gray-500">Frais de port :</span> {tx.shipping_cost ? `${Number(tx.shipping_cost).toFixed(2)}€` : '—'}</p>
                            <p><span className="text-gray-500">Capturé le :</span> {formatDate(tx.captured_at)}</p>
                            <p><span className="text-gray-500">Transfert :</span> <span className="font-mono text-xs">{tx.transfer_id || '—'}</span></p>
                            <p><span className="text-gray-500">Payment Intent :</span> <span className="font-mono text-xs">{tx.stripe_payment_intent_id || '—'}</span></p>
                          </div>
                        </div>

                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" /> Documents & références
                          </p>
                          <div className="space-y-1 text-sm text-gray-700">
                            <p><span className="text-gray-500">Facture :</span> <span className="font-mono">{invoiceRef(tx)}</span></p>
                            <p><span className="text-gray-500">N° commande :</span> <span className="font-mono">{tx.id}</span></p>
                            <p className="flex items-center gap-1.5"><span className="text-gray-500">Créée le :</span> {formatDate(tx.created_at)} <Clock className="w-3 h-3 text-gray-400" /></p>
                            {tx.cancelled_at && <p><span className="text-gray-500">Annulée le :</span> {formatDate(tx.cancelled_at)}</p>}
                            <button
                              onClick={() => handleDownloadInvoice(tx)}
                              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Télécharger la facture
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
