import { useEffect, useState } from 'react';
import { Mail, Wallet, ShoppingCart, TrendingUp, CalendarDays, KeyRound, Hash, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { EmptyState } from '@/components/EmptyState';
import { Avatar } from '@/components/Avatar';
import type { Purchase } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { Money } from '@/components/Money';
import { DEVELOPER_NAME, DEVELOPER_LINK, STORE_NAME } from '@/lib/constants';

// ============================================================
// Profile — user account summary, purchase stats, and
// self-service password change.
// ============================================================

export function Profile() {
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<Purchase[]>([]);

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!profile) return;
    supabase
      .from('purchases')
      .select('*')
      .eq('user_id', profile.id)
      .then(({ data }) => setPurchases((data as Purchase[]) || []));
  }, [profile]);

  const totalSpent = purchases.reduce((s, p) => s + Number(p.price || 0), 0);

  async function changePassword() {
    if (newPassword.length < 6) {
      toast('Password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast('Passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (error) {
      toast('Failed to change password: ' + error.message, 'error');
      return;
    }
    toast('Password changed successfully.', 'success');
    setNewPassword('');
    setConfirmPassword('');
  }

  if (!profile) return null;

  return (
    <div className="hps-fade-up px-4 pt-24 pb-28 sm:px-6">
      <div className="mx-auto max-w-lg">
        <h2 className="mb-8 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          My <span className="text-cyan-400">Profile</span>
        </h2>

        {/* Avatar header */}
        <div className="hps-card mb-6 flex flex-col items-center p-7 text-center">
          <div className="mb-3">
            <Avatar
              url={profile.avatar_url}
              email={profile.email || '?'}
              uid={profile.id}
              size="lg"
              editable
              onUpdated={() => refreshProfile()}
            />
          </div>
          <p className="font-display text-lg font-bold text-white">{profile.email}</p>
          <p className="mt-1 text-xs text-slate-500">
            Member of {STORE_NAME}
          </p>
          {profile.user_id_seq != null && (
            <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-cyan-400/10 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
              <Hash size={10} /> User ID: {profile.user_id_seq}
            </p>
          )}
        </div>

        {/* Stats list */}
        <div className="hps-card divide-y divide-slate-800">
          <StatRow icon={<Mail size={18} />} label="Email" value={profile.email || '-'} />
          <StatRow
            icon={<Wallet size={18} />}
            label="Balance"
            value={<Money amount={profile.balance} size="base" />}
          />
          <StatRow
            icon={<ShoppingCart size={18} />}
            label="Purchases"
            value={String(purchases.length)}
          />
          <StatRow
            icon={<TrendingUp size={18} />}
            label="Total Spent"
            value={<Money amount={totalSpent} size="base" />}
          />
          <StatRow
            icon={<CalendarDays size={18} />}
            label="Joined"
            value={formatDate(profile.created_at)}
          />
        </div>

        {/* Change Password card */}
        <div className="hps-card mt-6 p-6">
          <h3 className="mb-1 flex items-center gap-2 font-display text-base font-bold text-cyan-400">
            <Lock size={18} /> Change Password
          </h3>
          <p className="mb-4 text-sm text-slate-400">
            Update your account password. Use at least 6 characters.
          </p>
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-300">
                New Password
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="hps-input pl-11 pr-11"
                  placeholder="Enter new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition-colors hover:text-cyan-300"
                >
                  {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Confirm New Password
              </span>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="hps-input pl-11 pr-11"
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition-colors hover:text-cyan-300"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <button
              onClick={changePassword}
              disabled={savingPassword || !newPassword || !confirmPassword}
              className="hps-btn-primary w-full"
            >
              {savingPassword ? <Loader2 className="hps-spin h-5 w-5" /> : <KeyRound size={18} />}
              Change Password
            </button>
          </div>
        </div>

        {/* Footer credit */}
        <a
          href={DEVELOPER_LINK}
          target="_blank"
          rel="noreferrer"
          className="mt-8 block text-center text-xs text-slate-600 transition-colors hover:text-cyan-400"
        >
          {STORE_NAME} · Developed by {DEVELOPER_NAME}
        </a>

        {purchases.length === 0 && (
          <div className="mt-6">
            <EmptyState
              icon={<KeyRound size={26} />}
              title="No purchases yet"
              subtitle="Your order history will appear here."
            />
          </div>
        )}
      </div>
    </div>
  );
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-4">
      <span className="flex items-center gap-3 text-sm font-semibold text-slate-300">
        <span className="text-cyan-400">{icon}</span> {label}
      </span>
      <strong className="text-sm font-bold text-slate-100">{value}</strong>
    </div>
  );
}
