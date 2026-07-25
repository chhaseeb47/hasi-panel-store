import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/components/Toast';
import { FullscreenLoader } from '@/components/Loader';
import { UserAuthScreen } from '@/pages/User/UserAuthScreen';
import { UserPanel } from '@/pages/User/UserPanel';
import { AdminAuthScreen } from '@/pages/Admin/AdminAuthScreen';
import { AdminPanel } from '@/pages/Admin/AdminPanel';
import { STORE_NAME } from '@/lib/constants';
import { useSiteBranding } from '@/hooks/useSiteBranding';

// ============================================================
// App — root component.
// Routes between the user storefront and the admin console
// based on auth state + admin flag. A URL hash of "#admin"
// surfaces the admin login screen.
// ============================================================

type View = 'user-auth' | 'user-app' | 'admin-auth' | 'admin-app';

function AppRoutes() {
  const { user, profile, secAdmin, loading } = useAuth();
  const [adminRequested, setAdminRequested] = useState(false);
  useSiteBranding();

  // Keep adminRequested in sync with the URL hash so #admin deep-links work.
  useEffect(() => {
    const sync = () => setAdminRequested(window.location.hash === '#admin');
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  if (loading) {
    return <FullscreenLoader label={`Loading ${STORE_NAME}...`} />;
  }

  // Determine the active view.
  const isMainAdmin = !!profile?.is_admin;
  const isSecondaryAdmin = !!secAdmin;
  const isAdmin = isMainAdmin || isSecondaryAdmin;

  let view: View;
  if (user && isAdmin && adminRequested) {
    view = 'admin-app';
  } else if (user && isAdmin && !adminRequested) {
    // Admin who is logged in but not explicitly requesting the admin panel
    // → show the admin panel by default (admins don't shop).
    view = 'admin-app';
  } else if (user && !isAdmin) {
    view = adminRequested ? 'admin-auth' : 'user-app';
  } else {
    view = adminRequested ? 'admin-auth' : 'user-auth';
  }

  if (view === 'admin-app') return <AdminPanel />;
  if (view === 'admin-auth')
    return <AdminAuthScreen onBack={() => (window.location.hash = '')} />;
  if (view === 'user-app') return <UserPanel />;
  return <UserAuthScreen onAdminLogin={() => (window.location.hash = '#admin')} />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}
