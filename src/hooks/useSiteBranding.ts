import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { STORE_NAME, STORE_TITLE, STORE_DESCRIPTION } from '@/lib/constants';

// ============================================================
// useSiteBranding — fetches the single-row site_branding config.
// Applies favicon, document title, and OG metadata live.
// ============================================================

export interface SiteBranding {
  site_name: string;
  site_title: string;
  site_description: string;
  favicon_url: string | null;
  logo_url: string | null;
  og_image_url: string | null;
}

const DEFAULTS: SiteBranding = {
  site_name: STORE_NAME,
  site_title: STORE_TITLE,
  site_description: STORE_DESCRIPTION,
  favicon_url: null,
  logo_url: null,
  og_image_url: null,
};

export function useSiteBranding() {
  const [branding, setBranding] = useState<SiteBranding>(DEFAULTS);

  useEffect(() => {
    let active = true;
    supabase
      .from('site_branding')
      .select('site_name, site_title, site_description, favicon_url, logo_url, og_image_url')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data) setBranding(data as SiteBranding);
      });
    return () => {
      active = false;
    };
  }, []);

  // Apply branding to the document live (title + favicon + OG tags).
  useEffect(() => {
    document.title = branding.site_title;

    // OG / Twitter metadata
    setMeta('property', 'og:title', branding.site_title);
    setMeta('property', 'og:description', branding.site_description);
    setMeta('property', 'og:site_name', branding.site_name);
    setMeta('name', 'twitter:title', branding.site_title);
    setMeta('name', 'twitter:description', branding.site_description);
    const ogImage = branding.og_image_url || branding.logo_url || branding.favicon_url;
    if (ogImage) {
      setMeta('property', 'og:image', ogImage);
      setMeta('name', 'twitter:image', ogImage);
    }
    setMeta('name', 'description', branding.site_description);

    // Favicon
    const fav = branding.favicon_url;
    if (fav) {
      document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]').forEach((l) => {
        l.href = fav;
      });
      ensureAppleTouchIcon(fav);
    }
  }, [branding]);

  return { branding, setBranding };
}

function setMeta(attr: 'property' | 'name', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function ensureAppleTouchIcon(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'apple-touch-icon';
    document.head.appendChild(el);
  }
  el.href = href;
}
