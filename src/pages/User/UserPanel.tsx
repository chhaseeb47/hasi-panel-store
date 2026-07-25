import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { LiveChatWidget } from '@/components/LiveChatWidget';
import { SupportFooter } from '@/components/SupportFooter';
import { UserNavbar, SupportOverlay, FloatingTelegram, type UserPage } from './UserNavbar';
import { UserStore } from './UserStore';
import { AddFunds } from './AddFunds';
import { MyKeys } from './MyKeys';
import { Profile } from './Profile';
import { PromotionBanner } from '@/components/PromotionBanner';

// ============================================================
// UserPanel — container for the authenticated user storefront.
// Holds the active page state and renders the navbar + pages.
// Promotion banners appear on all pages at the top.
// ============================================================

export function UserPanel() {
  const [page, setPage] = useState<UserPage>('home');
  const [supportOpen, setSupportOpen] = useState(false);

  return (
    <div className="hps-ambient min-h-screen">
      <UserNavbar page={page} onNavigate={setPage} onOpenSupport={() => setSupportOpen(true)} />

      <div className="pt-14">
        <PromotionBanner />
      </div>

      {page === 'home' && <UserStore />}
      {page === 'add-money' && <AddFunds />}
      {page === 'keys' && <MyKeys />}
      {page === 'profile' && <Profile />}

      <SupportFooter />
      <SupportOverlay open={supportOpen} onClose={() => setSupportOpen(false)} />
      <FloatingTelegram />
      <LiveChatWidget />
    </div>
  );
}
