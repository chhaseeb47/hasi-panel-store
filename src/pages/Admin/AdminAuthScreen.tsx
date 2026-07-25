import { useState } from 'react';
import { Shield, Lock, User, Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { STORE_NAME } from '@/lib/constants';
import { usernameToEmail } from '@/lib/utils';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';

// ============================================================
// AdminAuthScreen — login for the admin panel.
// Accepts either:
//  - a full email (main admin, registered on the user panel)
//  - a username (secondary admin → synthetic @hasi-panel-store.local email)
// ============================================================

export function AdminAuthScreen({ onBack }: { onBack: () => void }) {
  const { signIn } = useAuth();
  const { toast } = useToast();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const id = identifier.trim();
    if (!id || !password) return toast('Enter credentials.', 'error');
    setBusy(true);
    const email = id.includes('@') ? id : usernameToEmail(id);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) {
      toast('Invalid credentials.', 'error');
    } else {
      toast('Welcome, admin.', 'success');
    }
  }

  return (
    <div className="hps-ambient relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeSwitcher />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-500 shadow-lg shadow-cyan-500/30">
            <Shield className="h-8 w-8 text-slate-950" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
            Admin <span className="text-cyan-400">Panel</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">{STORE_NAME} · Key Management</p>
        </div>

        <div className="hps-card p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Email or Username
              </span>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@example.com or username"
                  className="hps-input pl-11"
                  autoComplete="username"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Password
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="hps-input pl-11"
                  autoComplete="current-password"
                />
              </div>
            </label>

            <button type="submit" disabled={busy} className="hps-btn-primary w-full">
              {busy ? <Loader2 className="hps-spin h-5 w-5" /> : <Shield className="h-5 w-5" />}
              Admin Login
            </button>
          </form>
        </div>

        <button
          onClick={onBack}
          className="mx-auto mt-6 flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Store
        </button>
      </div>
    </div>
  );
}
