import { Send, MessageCircle, Instagram, Youtube, Facebook } from 'lucide-react';
import { useSupportLinks } from '@/hooks/useSupportLinks';
import { useAppControls } from '@/hooks/useAppControls';

// ============================================================
// SupportFooter — social icon row + optional developer credit.
// Visibility is controlled by app_controls settings.
// ============================================================

export function SupportFooter() {
  const { links } = useSupportLinks();
  const { controls } = useAppControls();

  const channels: { href: string | null; label: string; icon: typeof Send; color: string }[] = [
    { href: links?.telegram_login || null, label: 'Telegram Support', icon: Send, color: 'hover:text-cyan-400 hover:border-cyan-400/50' },
    { href: links?.telegram_dashboard || null, label: 'Official Channel', icon: Send, color: 'hover:text-sky-400 hover:border-sky-400/50' },
    { href: links?.whatsapp || null, label: 'WhatsApp', icon: MessageCircle, color: 'hover:text-emerald-400 hover:border-emerald-400/50' },
    { href: links?.instagram || null, label: 'Instagram', icon: Instagram, color: 'hover:text-pink-400 hover:border-pink-400/50' },
    { href: links?.facebook || null, label: 'Facebook', icon: Facebook, color: 'hover:text-blue-400 hover:border-blue-400/50' },
    { href: links?.youtube || null, label: 'YouTube', icon: Youtube, color: 'hover:text-rose-400 hover:border-rose-400/50' },
  ];

  const active = channels.filter((c) => c.href);
  const showIcons = controls.footer_icons_enabled && active.length > 0;
  const showCredit = controls.developer_credit_enabled;

  if (!showIcons && !showCredit) return null;

  return (
    <footer className="mt-8 border-t border-slate-800/60 px-4 py-6 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4">
        {showIcons && (
          <>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Connect with us
            </span>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {active.map((c) => (
                <a
                  key={c.label}
                  href={c.href as string}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={c.label}
                  title={c.label}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/60 text-slate-400 transition-all duration-200 hover:-translate-y-0.5 ${c.color}`}
                >
                  <c.icon size={18} />
                  <span className="sr-only">{c.label}</span>
                </a>
              ))}
            </div>
          </>
        )}

        {showCredit && (
          <p className="text-center text-xs text-slate-600">
            <a
              href={controls.developer_credit_url}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-slate-400"
            >
              {controls.developer_credit_text}
            </a>
          </p>
        )}
      </div>
    </footer>
  );
}
