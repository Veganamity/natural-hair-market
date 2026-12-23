import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export function usePendingShipmentsCount() {
  const { user } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  const fetchCount = async () => {
    if (!user) {
      setPendingCount(0);
      return;
    }

    try {
      const { count } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', user.id)
        .in('status', ['pending', 'processing'])
        .eq('delivery_status', 'pending');

      setPendingCount(count || 0);
    } catch (error) {
      console.error('Error fetching pending shipments count:', error);
      setPendingCount(0);
    }
  };

  useEffect(() => {
    fetchCount();

    const subscription = supabase
      .channel('transactions_shipment_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
        },
        () => {
          fetchCount();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return { pendingCount, refresh: fetchCount };
}
