import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { MessageSquare, X, Send, ImagePlus, Loader2, Languages } from 'lucide-react';

interface DisputeMessage {
  id: string;
  body: string;
  translation: string | null;
  translationLang: string | null;
  photos: string[];
  createdAt: string;
  senderId: string;
  senderName: string;
  senderEmail: string | null;
  isOwn: boolean;
}

interface DisputeThreadProps {
  transactionId: string;
  isAdmin?: boolean;
  mode?: 'dispute' | 'transaction';
}

const MAX_PHOTOS = 5;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export function DisputeThread({ transactionId, isAdmin = false, mode = 'dispute' }: DisputeThreadProps) {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const endpoint = mode === 'dispute' ? 'dispute-messages' : 'transaction-messages';
  const titleKey = mode === 'dispute' ? 'orders.disputeThreadTitle' : 'orders.transactionThreadTitle';
  const descKey = mode === 'dispute' ? 'orders.disputeThreadDesc' : 'orders.transactionThreadDesc';
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DisputeMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingPhotos, setPendingPhotos] = useState<File[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMessages = useCallback(async () => {
    if (!open || !user) return;
    setLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${endpoint}?transactionId=${encodeURIComponent(transactionId)}&lang=${encodeURIComponent(language)}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      }
      );

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to load messages');

      setMessages(result.messages || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [open, user, transactionId]);

  useEffect(() => {
    if (!open) return;
    loadMessages();
    const interval = setInterval(loadMessages, 15000);
    return () => clearInterval(interval);
  }, [open, loadMessages]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const uploadPhotos = async (files: File[]): Promise<string[]> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    const uploaded: string[] = [];
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${transactionId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('dispute-attachments')
        .upload(path, file, { contentType: file.type || 'image/jpeg' });
      if (uploadError) throw uploadError;
      uploaded.push(path);
    }
    return uploaded;
  };

  const handleSend = async () => {
    const hasText = draft.trim().length > 0;
    if ((!hasText && pendingPhotos.length === 0) || sending) return;

    setSending(true);
    setError(null);
    try {
      let photoPaths: string[] = [];
      if (pendingPhotos.length > 0) {
        setUploading(true);
        photoPaths = await uploadPhotos(pendingPhotos);
        setUploading(false);
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ transactionId, body: draft.trim(), photoPaths }),
        }
      );

      const result = await response.json();
      if (!response.ok) {
        if (result.error === 'CONTACT_BLOCKED') throw new Error(t('orders.contactBlocked'));
        throw new Error(result.error || 'Failed to send message');
      }

      setDraft('');
      setPendingPhotos([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadMessages();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      setSending(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter(f => f.type.startsWith('image/') && f.size <= MAX_SIZE_BYTES);
    if (valid.length !== files.length) {
      alert(t('orders.disputeThreadPhotoError'));
    }
    setPendingPhotos(prev => [...prev, ...valid].slice(0, MAX_PHOTOS));
  };

  const removePhoto = (index: number) => {
    setPendingPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-2 px-4 py-2 bg-white rounded-lg text-sm font-semibold transition-colors ${
          mode === 'dispute'
            ? 'border border-amber-300 text-amber-800 hover:bg-amber-50'
            : 'border border-teal-300 text-teal-800 hover:bg-teal-50'
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        {t(titleKey)}
      </button>

      {open && (
        <div className="mt-2 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
            <div>
              <p className="text-sm font-bold text-gray-800">{t(titleKey)}</p>
              <p className="text-xs text-gray-500">{t(descKey)}</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto p-4 space-y-3">
            {loading && messages.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4">{t('orders.disputeThreadLoading')}</p>
            )}
            {!loading && messages.length === 0 && !error && (
              <p className="text-sm text-gray-500 text-center py-4">{t('orders.disputeThreadEmpty')}</p>
            )}
            {error && (
              <p className="text-sm text-red-600 text-center py-2">{error}</p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.isOwn ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                  m.isOwn
                    ? 'bg-teal-600 text-white rounded-br-sm'
                    : isAdmin
                      ? 'bg-gray-100 text-gray-800 rounded-bl-sm'
                      : m.senderEmail === 'stephaniebuisson1115@gmail.com'
                        ? 'bg-amber-50 border border-amber-200 text-gray-800 rounded-bl-sm'
                        : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                }`}>
                  <p className={`text-xs font-semibold mb-1 ${m.isOwn ? 'text-teal-100' : 'text-gray-500'}`}>
                    {m.isOwn ? 'Vous' : m.senderName} · {formatDate(m.createdAt)}
                  </p>
                  {m.body && <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>}
                  {m.translation && (
                    <div className={`mt-2 pt-2 border-t text-sm whitespace-pre-wrap break-words ${
                      m.isOwn ? 'border-teal-400/50 text-teal-50' : 'border-gray-300 text-gray-500'
                    }`}>
                      <Languages className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                      {m.translation}
                    </div>
                  )}
                  {m.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {m.photos.map((url, i) => (
                        <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                          <img src={url} alt={`Photo ${i + 1}`} className="w-24 h-24 object-cover rounded-lg border border-white/30" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {pendingPhotos.length > 0 && (
            <div className="px-4 pt-2 flex flex-wrap gap-2">
              {pendingPhotos.map((f, i) => (
                <div key={i} className="relative">
                  <img src={URL.createObjectURL(f)} alt="" className="w-14 h-14 object-cover rounded-lg border border-gray-200" />
                  <button
                    onClick={() => removePhoto(i)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-3 border-t border-gray-200 bg-gray-50">
            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={pendingPhotos.length >= MAX_PHOTOS || sending}
                title={t('orders.disputeThreadPhotoLimit')}
                className="p-2.5 text-gray-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ImagePlus className="w-5 h-5" />
              </button>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                rows={1}
                placeholder={t('orders.disputeThreadPlaceholder')}
                maxLength={5000}
                className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none"
              />
              <button
                onClick={handleSend}
                disabled={sending || (!draft.trim() && pendingPhotos.length === 0)}
                className="p-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {sending || uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1.5">{t('orders.disputeThreadPhotoLimit')}</p>
          </div>
        </div>
      )}
    </div>
  );
}
