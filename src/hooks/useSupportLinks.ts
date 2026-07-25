import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { SupportLinks } from '@/lib/types';

// ============================================================
// useSupportLinks — fetches the single-row support_links config.
// Used by the user panel (floating button + support overlay)
// and the admin support-channels editor.
// ============================================================

export function useSupportLinks() {
  const [links, setLinks] = useState<SupportLinks | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase
      .from('support_links')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (active) {
          setLinks(data as SupportLinks | null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { links, loading, setLinks };
}
