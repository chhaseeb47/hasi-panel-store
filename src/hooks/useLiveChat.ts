import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { LiveChatConfig } from '@/lib/types';

// ============================================================
// useLiveChat — fetches the single-row live_chat config.
// Used by the admin editor (write) and the user-panel widget
// loader (read-only).
// ============================================================

export function useLiveChat() {
  const [config, setConfig] = useState<LiveChatConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase
      .from('live_chat')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (active) {
          setConfig(data as LiveChatConfig | null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { config, loading, setConfig };
}
