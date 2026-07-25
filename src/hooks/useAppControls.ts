import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

// ============================================================
// AppControls type — mirrors the app_controls table row.
// ============================================================
export interface AppControls {
  support_button_enabled: boolean;
  footer_icons_enabled: boolean;
  theme_switcher_enabled: boolean;
  developer_credit_enabled: boolean;
  developer_credit_text: string;
  developer_credit_url: string;
  floating_channel_enabled: boolean;
}

const DEFAULTS: AppControls = {
  support_button_enabled: true,
  footer_icons_enabled: true,
  theme_switcher_enabled: true,
  developer_credit_enabled: true,
  developer_credit_text: 'Developed by Haseeb Rashid',
  developer_credit_url: 'https://whatsapp.com/channel/0029VaxTIEH1CYoSV4sZmq37',
  floating_channel_enabled: true,
};

export function useAppControls() {
  const [controls, setControls] = useState<AppControls>(DEFAULTS);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    const { data } = await supabase
      .from('app_controls')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (data) setControls(data as AppControls);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { controls, loading, refetch: fetch };
}
