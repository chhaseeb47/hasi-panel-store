import { useState } from 'react';
import {
  LayoutDashboard,
  KeyRound,
  Boxes,
  History,
  Megaphone,
  Wallet,
  Settings,
  CreditCard,
  Users,
  Headset,
  Download,
  MessageSquare,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  SlidersHorizontal,
  Palette,
  FileCode,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ADMIN_FEATURES, STORE_NAME } from '@/lib/constants';
import { useSiteBranding } from '@/hooks/useSiteBranding';
import type { SecondaryAdmin } from '@/lib/types';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';

// ============================================================
// Admin sidebar navigation.
// Pages are gated by the secondary-admin permission map; the
// main admin sees everything. 'manage-admins' is main-admin only.
// ============================================================

export type AdminPage =
  | 'dashboard'
  | 'manage-keys'
  | 'panels'
  | 'key-delivery'
  | 'promotions'
  | 'payments'
  | 'payment-methods'
  | 'settings'
  | 'users'
  | 'tg-config'
  | 'dl-config'
  | 'live-chat'
  | 'controls'
  | 'branding'
  | 'sitemap'
  | 'manage-admins';

const NAV: { id: AdminPage; feature: string; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', feature: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'manage-keys', feature: 'manage-keys', label: 'Stock Keys', icon: KeyRound },
  { id: 'panels', feature: 'panels', label: 'Panel Management', icon: Boxes },
  { id: 'key-delivery', feature: 'key-delivery', label: 'Delivery History', icon: History },
  { id: 'promotions', feature: 'promotions', label: 'Promotions', icon: Megaphone },
  { id: 'payments', feature: 'payments', label: 'Payments', icon: Wallet },
  { id: 'payment-methods', feature: 'settings', label: 'Payment Methods', icon: CreditCard },
  { id: 'settings', feature: 'settings', label: 'Settings', icon: Settings },
  { id: 'users', feature: 'users', label: 'Users', icon: Users },
  { id: 'tg-config', feature: 'tg-config', label: 'Support Channels', icon: Headset },
  { id: 'dl-config', feature: 'dl-config', label: 'Downloads', icon: Download },
  { id: 'live-chat', feature: 'live-chat', label: 'Live Chat', icon: MessageSquare },
  { id: 'controls', feature: 'settings', label: 'Controls', icon: SlidersHorizontal },
  { id: 'branding', feature: 'settings', label: 'Website Branding', icon: Palette },
  { id: 'sitemap', feature: 'settings', label: 'Sitemap Generator', icon: FileCode },
];

function canAccess(
  page: AdminPage,
  isMainAdmin: boolean,
  secAdmin: SecondaryAdmin | null,
): boolean {
  if (page === 'manage-admins') return isMainAdmin;
  if (isMainAdmin) return true;
  if (!secAdmin) return false;
  if (secAdmin.status !== 'active' || new Date(secAdmin.expiry_date) < new Date()) return false;
  return secAdmin.permissions[page] === 'true';
}

export function accessiblePages(
  isMainAdmin: boolean,
  secAdmin: SecondaryAdmin | null,
): AdminPage[] {
  return [...NAV.map((n) => n.id), 'manage-admins' as AdminPage].filter((p) =>
    canAccess(p, isMainAdmin, secAdmin),
  );
}

interface Props {
  page: AdminPage;
  onNavigate: (p: AdminPage) => void;
}

export function AdminSidebar({ page, onNavigate }: Props) {
  const { profile, secAdmin, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { branding } = useSiteBranding();
  const isMainAdmin = !!profile?.is_admin;
  const siteName = branding.site_name;
  const siteFirst = siteName.split(' ')[0];

  const visibleNav = NAV.filter((n) => canAccess(n.id, isMainAdmin, secAdmin));
  const showManageAdmins = canAccess('manage-admins', isMainAdmin, secAdmin);

  const badge = isMainAdmin ? 'Main Admin' : 'Secondary Admin';

  const sidebar = (
    <nav className="flex h-full flex-col">
      <div className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNav.map((n) => (
          <button
            key={n.id}
            onClick={() => {
              onNavigate(n.id);
              setMobileOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors ${
              page === n.id
                ? 'bg-cyan-400/15 text-cyan-300'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <n.icon size={18} className="shrink-0" />
            <span className="truncate">{n.label}</span>
          </button>
        ))}

        {showManageAdmins && (
          <>
            <div className="my-3 h-px bg-slate-800" />
            <button
              onClick={() => {
                onNavigate('manage-admins');
                setMobileOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold transition-colors ${
                page === 'manage-admins'
                  ? 'bg-emerald-400/15 text-emerald-300'
                  : 'text-emerald-400/80 hover:bg-emerald-400/10 hover:text-emerald-300'
              }`}
            >
              <ShieldCheck size={18} className="shrink-0" />
              Manage Admins
            </button>
          </>
        )}
      </div>

      {/* User footer */}
      <div className="border-t border-slate-800 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Theme</span>
          <ThemeSwitcher />
        </div>
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-800/40 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 text-slate-950">
            <ShieldCheck size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-slate-200">
              {isMainAdmin ? profile?.email : secAdmin?.username}
            </p>
            <p className="text-[10px] uppercase tracking-wide text-cyan-400">{badge}</p>
          </div>
          <button
            onClick={signOut}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
            aria-label="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed left-0 top-0 z-[1000] flex h-14 w-full items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <span className="font-display text-sm font-extrabold">
            <span className="text-cyan-400">{siteFirst}</span>{' '}
            <span className="text-slate-300">Admin</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeSwitcher />
          <span className="hps-badge border-cyan-400/30 bg-cyan-400/10 text-cyan-300">{badge}</span>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[1100] lg:hidden">
          <div className="absolute inset-0 bg-slate-950/70" onClick={() => setMobileOpen(false)} />
          <div className="hps-fade-up absolute left-0 top-0 h-full w-72 border-r border-slate-800 bg-slate-900 shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
              <span className="font-display text-sm font-extrabold text-cyan-400">Navigation</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X size={20} />
              </button>
            </div>
            <div className="h-[calc(100%-3.5rem)]">{sidebar}</div>
          </div>
        </div>
      )}

      {/* Desktop fixed sidebar */}
      <aside className="fixed left-0 top-0 z-[900] hidden h-screen w-64 border-r border-slate-800 bg-slate-950/60 backdrop-blur-xl lg:block">
        <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-5">
          <ShieldCheck className="h-6 w-6 text-cyan-400" />
          <span className="font-display text-base font-extrabold">
            <span className="text-cyan-400">{siteFirst}</span>{' '}
            <span className="text-slate-300">Admin</span>
          </span>
        </div>
        <div className="h-[calc(100%-4rem)]">{sidebar}</div>
      </aside>
    </>
  );
}

// Re-export for convenience in AdminPanel
export { ADMIN_FEATURES };
