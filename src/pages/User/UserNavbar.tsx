import { useState } from 'react';
import {
  Menu,
  Wallet,
  Home,
  PlusCircle,
  KeyRound,
  Headset,
  User,
  LogOut,
  X,
  Send,
  MessageCircle,
  Instagram,
  Youtube,
  Hash,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSupportLinks } from '@/hooks/useSupportLinks';
import { useAppControls } from '@/hooks/useAppControls';
import { formatMoney } from '@/lib/utils';
import { STORE_NAME } from '@/lib/constants';
import { useSiteBranding } from '@/hooks/useSiteBranding';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { Avatar } from '@/components/Avatar';

// ============================================================
// UserNavbar — fixed top bar with brand, balance badge,
// and a dropdown menu for navigation + logout.
// ============================================================

export type UserPage = 'home' | 'add-money' | 'keys' | 'profile';

interface Props {
  page: UserPage;
  onNavigate: (p: UserPage) => void;
  onOpenSupport: () => void;
}

export function UserNavbar({ page, onNavigate, onOpenSupport }: Props) {
  const { profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const { controls } = useAppControls();
  const { branding } = useSiteBranding();
  const siteName = branding.site_name;

  const items: { id: UserPage; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'add-money', label: 'Add Funds', icon: PlusCircle },
    { id: 'keys', label: 'My Keys', icon: KeyRound },
  ];

  return (
    <nav className="fixed left-0 top-0 z-[1000] flex h-16 w-full items-center justify-between border-b border-slate-800/60 bg-slate-950/80 px-4 backdrop-blur-xl sm:px-6">
      {/* Left: menu button + logo */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-cyan-400/10 hover:text-cyan-300"
          aria-label="Menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <div className="font-display text-base font-extrabold tracking-tight sm:text-lg">
          <span className="text-cyan-400">{siteName.split(' ')[0]}</span>{' '}
          <span className="text-slate-200">{siteName.split(' ').slice(1).join(' ')}</span>
        </div>
      </div>

      {/* Right: Theme switcher + User ID + balance badge */}
      <div className="flex items-center gap-2">
        {controls.theme_switcher_enabled && <ThemeSwitcher />}
        {profile?.user_id_seq != null && (
          <span className="hidden items-center gap-1 rounded-full border border-slate-600/50 bg-slate-800/40 px-3 py-1.5 font-mono text-xs font-bold text-slate-300 sm:inline-flex">
            <Hash size={11} /> {profile.user_id_seq}
          </span>
        )}
        <div className="flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-bold text-cyan-300">
          <Wallet size={16} />
          {formatMoney(profile?.balance ?? 0)}
        </div>
        {profile && (
          <Avatar url={profile.avatar_url} email={profile.email || '?'} uid={profile.id} size="sm" />
        )}
      </div>

      {/* Dropdown menu */}
      {open && (
        <>
          <div className="fixed inset-0 z-[1009]" onClick={() => setOpen(false)} />
          <div className="hps-fade-up absolute left-4 top-[60px] z-[1010] w-64 overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900/95 shadow-2xl backdrop-blur-xl sm:left-6">
            {items.map((it) => (
              <button
                key={it.id}
                onClick={() => {
                  onNavigate(it.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-cyan-400/10 hover:text-cyan-300 ${
                  page === it.id ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-200'
                }`}
              >
                <it.icon size={18} /> {it.label}
              </button>
            ))}
            <button
              onClick={() => {
                if (controls.support_button_enabled) {
                  onOpenSupport();
                  setOpen(false);
                }
              }}
              className={`flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-semibold text-slate-200 transition-colors hover:bg-cyan-400/10 hover:text-cyan-300 ${!controls.support_button_enabled ? 'hidden' : ''}`}
            >
              <Headset size={18} /> Customer Support
            </button>
            <button
              onClick={() => {
                onNavigate('profile');
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-cyan-400/10 hover:text-cyan-300 ${
                page === 'profile' ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-200'
                }`}
            >
              <User size={18} /> Profile
            </button>
            <div className="my-1 h-px bg-slate-700/60" />
            <button
              onClick={() => signOut()}
              className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-semibold text-rose-300 transition-colors hover:bg-rose-500/10"
            >
              <LogOut size={18} /> Logout
            </button>
          </div>
        </>
      )}
    </nav>
  );
}

// ============================================================
// SupportOverlay — full-screen sheet showing all support links.
// ============================================================

export function SupportOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { links } = useSupportLinks();
  if (!open) return null;

  const cards: {
    href: string | null;
    label: string;
    icon: typeof Send;
    color: string;
  }[] = [
    { href: links?.telegram_login || null, label: 'Telegram Support', icon: Send, color: 'from-cyan-500 to-cyan-700' },
    { href: links?.telegram_dashboard || null, label: 'Official Channel', icon: Send, color: 'from-sky-500 to-sky-700' },
    { href: links?.whatsapp || null, label: 'WhatsApp Help', icon: MessageCircle, color: 'from-emerald-500 to-emerald-700' },
    { href: links?.instagram || null, label: 'Instagram Help', icon: Instagram, color: 'from-amber-500 via-rose-500 to-fuchsia-600' },
    { href: links?.youtube || null, label: 'YouTube Channel', icon: Youtube, color: 'from-rose-500 to-rose-700' },
  ];

  return (
    <div className="fixed inset-0 z-[2004] flex flex-col overflow-y-auto bg-slate-950 px-5 py-8">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between border-b border-slate-800 pb-5">
        <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-white sm:text-2xl">
          Customer <span className="text-cyan-400">Support</span>
        </h2>
        <button
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-400"
          aria-label="Close support"
        >
          <X size={24} />
        </button>
      </div>

      <div className="mx-auto mt-10 grid w-full max-w-2xl grid-cols-2 gap-4 sm:gap-6">
        {cards.map((c) => (
          <a
            key={c.label}
            href={c.href || '#'}
            target="_blank"
            rel="noreferrer"
            className="hps-card flex flex-col items-center justify-center gap-3 p-6 text-center transition-all hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-lg hover:shadow-cyan-500/10"
          >
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br ${c.color} text-white shadow-md`}
            >
              <c.icon size={24} />
            </div>
            <span className="text-sm font-bold tracking-wide text-slate-200">{c.label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// FloatingTelegram — sticky bottom-right support button.
// ============================================================

export function FloatingTelegram() {
  const { links } = useSupportLinks();
  const { controls } = useAppControls();
  const href = links?.telegram_channel_floating || links?.telegram_dashboard;
  if (!href || !controls.floating_channel_enabled) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-6 right-6 z-[999] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-cyan-700 text-white shadow-lg shadow-cyan-500/30 transition-transform hover:scale-110"
      aria-label="Telegram support"
    >
      <Send size={24} />
    </a>
  );
}
