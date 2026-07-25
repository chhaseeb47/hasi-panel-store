import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { PaymentSettings } from '@/lib/types';

// ============================================================
// usePaymentSettings — fetches the single-row payment_settings
// config (UPI id, QR image, gateway API key).
// ============================================================

export function usePaymentSettings() {
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase
      .from('payment_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (active) {
          setSettings(data as PaymentSettings | null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { settings, loading, setSettings };
}
