import { useEffect, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Promotion } from '@/lib/types';

// ============================================================
// PromotionBanner — premium 16:9 advertisement cards shown
// to users at the top of every page. Image banner on top,
// title + description + CTA button below, close button
// top-right. Dismissible per session without affecting the
// admin-side record. Subscribes to realtime updates.
// ============================================================

export function PromotionBanner() {
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    function load() {
      const now = new Date().toISOString();
      supabase
        .from('promotions')
        .select('*')
        .eq('status', true)
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order('created_at', { ascending: false })
        .then(({ data }) => setPromos((data as Promotion[]) || []));
    }
    load();
    const sub = supabase
      .channel('promotions-user')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'promotions' }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  const visible = promos.filter((p) => !dismissed.has(p.id));
  if (visible.length === 0) return null;

  return (
    <div className="px-4 pt-2 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-3">
        {visible.map((p) => {
          const btnLink = p.button_link || p.link;
          const btnText = p.button_text || 'Learn More';
          return (
            <div
              key={p.id}
              className="hps-fade-up group relative flex w-full flex-col overflow-hidden rounded-xl border border-[var(--hps-border)] bg-[var(--hps-surface)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl sm:w-[calc(50%-6px)] lg:w-[calc(33.333%-8px)] xl:w-64"
              style={{ boxShadow: '0 2px 8px var(--hps-shadow)' }}
            >
              {/* Close */}
              <button
                onClick={() => setDismissed(new Set([...dismissed, p.id]))}
                className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur-sm transition-all duration-200 hover:bg-black/90 group-hover:opacity-100"
                aria-label="Dismiss"
              >
                <X size={12} />
              </button>

              {/* 16:9 thumbnail image */}
              <div className="relative aspect-video w-full overflow-hidden">
                {p.image ? (
                  <img
                    src={p.image}
                    alt={p.title || 'Promotion'}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, var(--hps-primary), var(--hps-success))' }}
                  >
                    <span className="font-display text-2xl font-extrabold text-white/90">
                      {p.title ? p.title.charAt(0).toUpperCase() : 'P'}
                    </span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex flex-1 flex-col px-3 py-2">
                {p.title && (
                  <p className="mb-0.5 font-display text-sm font-bold leading-snug" style={{ color: 'var(--hps-text)' }}>
                    {p.title}
                  </p>
                )}
                {p.description && (
                  <p className="mb-1.5 line-clamp-1 text-xs leading-relaxed" style={{ color: 'var(--hps-text-muted)' }}>
                    {p.description}
                  </p>
                )}
                {btnLink && (
                  <a
                    href={btnLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-auto inline-flex w-fit items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition-all hover:opacity-90"
                    style={{ background: 'var(--hps-primary)', color: '#fff' }}
                  >
                    {btnText} <ArrowRight size={12} />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
