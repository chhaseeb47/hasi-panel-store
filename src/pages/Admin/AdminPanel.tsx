import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AdminSidebar, accessiblePages, type AdminPage } from './AdminSidebar';
import { AdminDashboard } from './AdminDashboard';
import { ManageKeys } from './ManageKeys';
import { PanelsAdmin } from './PanelsAdmin';
import { DeliveryHistory } from './DeliveryHistory';
import { Promotions } from './Promotions';
import { Payments } from './Payments';
import { PaymentMethodsAdmin } from './PaymentMethodsAdmin';
import { Settings } from './Settings';
import { UsersAdmin } from './UsersAdmin';
import { SupportChannels } from './SupportChannels';
import { Downloads } from './Downloads';
import { LiveChatAdmin } from './LiveChatAdmin';
import { Controls } from './Controls';
import { WebsiteBranding } from './WebsiteBranding';
import { SitemapGenerator } from './SitemapGenerator';
import { ManageAdmins } from './ManageAdmins';

// ============================================================
// AdminPanel — container for the authenticated admin console.
// Renders the sidebar + active page, gated by the user's
// permissions (main admin = all pages; secondary admin =
// only their permitted features).
// ============================================================

export function AdminPanel() {
  const { profile, secAdmin } = useAuth();
  const isMainAdmin = !!profile?.is_admin;

  const allowed = accessiblePages(isMainAdmin, secAdmin);
  const [page, setPage] = useState<AdminPage>(allowed[0] || 'dashboard');

  // If the accessible set changes (e.g. after profile load),
  // make sure the active page is still allowed.
  useEffect(() => {
    if (!allowed.includes(page) && allowed.length > 0) {
      setPage(allowed[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMainAdmin, secAdmin]);

  // No accessible pages — show a locked state.
  if (allowed.length === 0) {
    return (
      <div className="hps-ambient flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <ShieldAlert size={48} className="mb-4 text-rose-400" />
        <h2 className="font-display text-xl font-bold text-white">No Access</h2>
        <p className="mt-2 text-sm text-slate-400">
          Your admin account has expired or has no assigned permissions.
        </p>
      </div>
    );
  }

  return (
    <div className="hps-ambient min-h-screen">
      <AdminSidebar page={page} onNavigate={setPage} />

      {/* Main content — offset for the desktop sidebar + mobile top bar */}
      <main className="px-4 pb-10 pt-20 lg:ml-64 lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-5xl">
          {page === 'dashboard' && <AdminDashboard />}
          {page === 'manage-keys' && <ManageKeys />}
          {page === 'panels' && <PanelsAdmin />}
          {page === 'key-delivery' && <DeliveryHistory />}
          {page === 'promotions' && <Promotions />}
          {page === 'payments' && <Payments />}
          {page === 'payment-methods' && <PaymentMethodsAdmin />}
          {page === 'settings' && <Settings />}
          {page === 'users' && <UsersAdmin />}
          {page === 'tg-config' && <SupportChannels />}
          {page === 'dl-config' && <Downloads />}
          {page === 'live-chat' && <LiveChatAdmin />}
          {page === 'manage-admins' && <ManageAdmins />}
          {page === 'controls' && <Controls />}
          {page === 'branding' && <WebsiteBranding />}
          {page === 'sitemap' && <SitemapGenerator />}
        </div>
      </main>
    </div>
  );
}
