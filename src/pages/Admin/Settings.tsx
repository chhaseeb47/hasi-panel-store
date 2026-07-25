import { useState } from 'react';
import { Loader2, KeyRound, Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';

// ============================================================
// Settings — admin password change. Payment gateway setup has
// moved to the Payment Methods section.
// ============================================================

export function Settings() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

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

  return (
    <div className="hps-fade-up space-y-6">
      <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        <span className="text-cyan-400">Settings</span>
      </h2>

      <p className="text-sm text-slate-400">
        Payment gateway setup (UPI ID, QR image, gateway visibility, and API key) has moved to the{' '}
        <span className="font-semibold text-cyan-300">Payment Methods</span> section.
      </p>

      {/* Change Password card */}
      {user && (
        <div className="hps-card p-6">
          <h3 className="mb-1 flex items-center gap-2 font-display text-base font-bold text-cyan-400">
            <Lock size={18} /> Change Password
          </h3>
          <p className="mb-4 text-sm text-slate-400">Update your admin password. Use at least 6 characters.</p>
          <div className="space-y-4">
            <Field label="New Password">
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
            </Field>
            <Field label="Confirm New Password">
              <div className="relative">
                <CheckCircle2 className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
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
            </Field>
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
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-300">{label}</span>
      {children}
    </label>
  );
}
