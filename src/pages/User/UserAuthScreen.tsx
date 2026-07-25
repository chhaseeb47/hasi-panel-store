import { useState } from 'react';
import { Mail, Lock, LogIn, UserPlus, Shield, Send, Loader2, Eye, EyeOff, MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { useSupportLinks } from '@/hooks/useSupportLinks';
import { useSiteBranding } from '@/hooks/useSiteBranding';
import { DEVELOPER_NAME, DEVELOPER_LINK } from '@/lib/constants';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';

// ============================================================
// UserAuthScreen — login / signup for the user panel.
// Also reachable for admin login via the toggle at the bottom.
// ============================================================

export function UserAuthScreen({ onAdminLogin }: { onAdminLogin: () => void }) {
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const { links } = useSupportLinks();
  const { branding } = useSiteBranding();
  const siteName = branding.site_name;
  const logoUrl = branding.logo_url;

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || password.length < 6) {
      toast('Enter a valid email and a password of at least 6 characters.', 'error');
      return;
    }
    if (mode === 'signup' && !whatsapp.trim()) {
      toast('WhatsApp number is required.', 'error');
      return;
    }
    if (mode === 'signup') {
      const digits = whatsapp.replace(/\D/g, '');
      if (digits.length < 7) {
        toast('WhatsApp number must be at least 7 digits.', 'error');
        return;
      }
    }
    setBusy(true);
    if (mode === 'login') {
      const { error } = await signIn(email.trim(), password);
      setBusy(false);
      if (error) {
        toast(error, 'error');
      } else {
        toast('Welcome back.', 'success');
      }
    } else {
      const { error } = await signUp(email.trim(), password, whatsapp.trim());
      setBusy(false);
      if (error) {
        toast(error, 'error');
      } else {
        toast('Account created. Please log in.', 'success');
        setMode('login');
        setPassword('');
        setWhatsapp('');
      }
    }
  }

  return (
    <div className="hps-ambient relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeSwitcher />
      </div>
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-500 shadow-lg shadow-cyan-500/30">
            {logoUrl ? (
              <img src={logoUrl} alt={siteName} className="h-full w-full object-cover" />
            ) : (
              <Shield className="h-8 w-8 text-slate-950" />
            )}
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
            {siteName.split(' ')[0]}{' '}
            <span className="text-cyan-400">{siteName.split(' ').slice(1).join(' ')}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Premium license keys · Instant delivery
          </p>
        </div>

        {/* Auth card */}
        <div className="hps-card p-7">
          {/* Mode tabs */}
          <div className="mb-6 flex rounded-xl bg-slate-950/60 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all ${
                mode === 'signup'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email field */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Email Address
              </span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="hps-input pl-11"
                  autoComplete="email"
                />
              </div>
            </label>

            {/* WhatsApp field — signup only */}
            {mode === 'signup' && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  WhatsApp Number <span className="text-rose-400">*</span>
                </span>
                <div className="relative">
                  <MessageCircle className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Enter WhatsApp number"
                    className="hps-input pl-11"
                    autoComplete="tel"
                    required
                  />
                </div>
              </label>
            )}

            {/* Password field with show/hide */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Password
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="hps-input pl-11 pr-11"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition-colors hover:text-cyan-300"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <button type="submit" disabled={busy} className="hps-btn-primary w-full">
              {busy ? (
                <Loader2 className="hps-spin h-5 w-5" />
              ) : mode === 'login' ? (
                <LogIn className="h-5 w-5" />
              ) : (
                <UserPlus className="h-5 w-5" />
              )}
              {mode === 'login' ? 'Secure Login' : 'Create Account'}
            </button>
          </form>

          {/* Support quick links on the auth screen */}
          <div className="mt-6 flex gap-3">
            {links?.whatsapp && (
              <a
                href={links.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="hps-btn-outline flex-1 !border-emerald-500/40 !text-emerald-300"
              >
                <Send className="h-4 w-4" /> WhatsApp
              </a>
            )}
            {links?.telegram_login && (
              <a
                href={links.telegram_login}
                target="_blank"
                rel="noreferrer"
                className="hps-btn-outline flex-1 !border-cyan-500/40 !text-cyan-300"
              >
                <Send className="h-4 w-4" /> Telegram
              </a>
            )}
          </div>
        </div>

        {/* Admin login entry + developer credit */}
        <div className="mt-6 flex items-center justify-between text-center">
          <button
            onClick={onAdminLogin}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-cyan-400"
          >
            <Shield className="h-3.5 w-3.5" /> Admin Login
          </button>
          <a
            href={DEVELOPER_LINK}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-slate-600 transition-colors hover:text-cyan-400"
          >
            Developed by <span className="font-semibold text-slate-400">{DEVELOPER_NAME}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
