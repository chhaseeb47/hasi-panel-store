import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { PaymentMethod } from '@/lib/types';

// ============================================================
// usePaymentMethods — fetches all payment methods ordered by
// sort_order. Used by the admin CRUD page and the user deposit
// page.
// ============================================================

export function usePaymentMethods(activeOnly = false) {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let query = supabase.from('payment_methods').select('*').order('sort_order', { ascending: true });
    if (activeOnly) query = query.eq('status', 'active');
    query.then(({ data }) => {
      if (active) {
        setMethods((data as PaymentMethod[]) || []);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [activeOnly]);

  return { methods, loading, setMethods };
}
