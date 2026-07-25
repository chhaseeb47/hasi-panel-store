import { useEffect, useMemo, useState } from 'react';
import {
  Users as UsersIcon,
  Wallet,
  Save,
  Loader2,
  Search,
  Trash2,
  Pencil,
  UserPlus,
  Hash,
  Mail,
  Eye,
  KeyRound,
  Lock,
  EyeOff,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/EmptyState';
import type { Profile, Purchase } from '@/lib/types';
import { formatMoney, formatDate } from '@/lib/utils';
import { RemainingTimeBadge } from '@/components/RemainingTimeBadge';
import { Avatar } from '@/components/Avatar';

// ============================================================
// UsersAdmin — full user management for the admin.
// View all users, search, edit (email/whatsapp/balance),
// delete users, and create new users manually.
// Shows auto-assigned User IDs (#1, #2, ...).
// ============================================================

export function UsersAdmin() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editTarget, setEditTarget] = useState<Profile | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState<Profile | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setRows((data as Profile[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.email?.toLowerCase().includes(q) ||
        r.whatsapp_number?.toLowerCase().includes(q) ||
        String(r.user_id_seq || '').includes(q),
    );
  }, [rows, search]);

  async function handleDelete(p: Profile) {
    if (p.is_admin) return toast('Cannot delete the main admin.', 'error');
    if (!confirm(`Delete user #${p.user_id_seq} (${p.email})? This removes all their data.`)) return;
    const { data, error } = await supabase.rpc('admin_delete_user', { p_target_uid: p.id });
    if (error || data?.status === 'error') return toast(data?.message || 'Failed to delete user.', 'error');
    toast('User deleted.', 'success');
    load();
  }

  return (
    <div className="hps-fade-up">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Registered <span className="text-cyan-400">Users</span>
        </h2>
        <button onClick={() => setCreateOpen(true)} className="hps-btn-primary w-auto">
          <UserPlus size={18} /> Add User
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by User ID, email, or WhatsApp..."
          className="hps-input pl-11"
        />
      </div>

      <div className="hps-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="hps-skeleton h-14 rounded bg-slate-800/40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<UsersIcon size={28} />} title={search ? 'No users found' : 'No users yet'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700 text-left text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <th className="px-4 py-3">User ID</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">WhatsApp</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-slate-800/60 text-sm hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-md bg-cyan-400/10 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                        <Hash size={10} /> {r.user_id_seq ?? '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar url={r.avatar_url} email={r.email || '?'} uid={r.id} size="sm" />
                        <span className="font-semibold text-slate-100">{r.email || '-'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{r.whatsapp_number || '-'}</td>
                    <td className="px-4 py-3 font-bold text-emerald-400">{formatMoney(r.balance)}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDate(r.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setViewTarget(r)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-600 bg-transparent text-slate-300 transition-colors hover:border-cyan-400 hover:text-cyan-300"
                          aria-label="View"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => setEditTarget(r)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 transition-colors hover:bg-cyan-400/20"
                          aria-label="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        {!r.is_admin && (
                          <button
                            onClick={() => handleDelete(r)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 transition-colors hover:bg-rose-500/20"
                            aria-label="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit modal */}
      <EditUserModal target={editTarget} onClose={() => setEditTarget(null)} onSaved={load} />

      {/* Create modal */}
      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} onSaved={load} />

      {/* View detail modal */}
      <ViewUserModal target={viewTarget} onClose={() => setViewTarget(null)} />
    </div>
  );
}

// ============================================================
// EditUserModal — edit email, whatsapp, and balance.
// ============================================================

function EditUserModal({
  target,
  onClose,
  onSaved,
}: {
  target: Profile | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [balance, setBalance] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (target) {
      setEmail(target.email || '');
      setWhatsapp(target.whatsapp_number || '');
      setBalance(String(target.balance));
      setNewPassword('');
    }
  }, [target]);

  async function save() {
    if (!target) return;
    if (!email.trim()) return toast('Email is required.', 'error');
    if (whatsapp.trim() && whatsapp.replace(/\D/g, '').length < 7)
      return toast('WhatsApp number must be at least 7 digits.', 'error');
    const bal = parseFloat(balance);
    if (isNaN(bal) || bal < 0) return toast('Enter a valid balance.', 'error');
    setSaving(true);
    const { data, error } = await supabase.rpc('admin_update_user', {
      p_target_uid: target.id,
      p_email: email.trim(),
      p_whatsapp: whatsapp.trim(),
      p_balance: bal,
    });
    if (error || data?.status === 'error') {
      setSaving(false);
      return toast(data?.message || 'Failed to update.', 'error');
    }
    // Reset password if a new one was entered
    if (newPassword.length > 0) {
      if (newPassword.length < 6) {
        setSaving(false);
        return toast('Password must be at least 6 characters.', 'error');
      }
      const { data: pwData, error: pwError } = await supabase.rpc('admin_update_user_password', {
        p_target_uid: target.id,
        p_new_password: newPassword,
      });
      if (pwError || pwData?.status === 'error') {
        setSaving(false);
        return toast(pwData?.message || 'Failed to update password.', 'error');
      }
    }
    setSaving(false);
    toast('User updated.', 'success');
    onSaved();
    onClose();
  }

  return (
    <Modal open={!!target} onClose={onClose} title={`Edit User #${target?.user_id_seq ?? ''}`} maxWidth="max-w-md">
      {target && (
        <div className="space-y-4">
          <Field label="Email Address">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} className="hps-input pl-11" />
            </div>
          </Field>
          <Field label="WhatsApp Number (min 7 digits)">
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="hps-input" placeholder="+92 300 1234567" />
          </Field>
          <Field label="Balance (PKR)">
            <input
              type="number"
              step="0.01"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="hps-input"
            />
          </Field>
          <Field label="Reset Password (leave blank to keep current)">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              <input
                type={showPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="hps-input pl-11 pr-11"
                placeholder="New password (min 6 chars)"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition-colors hover:text-cyan-300"
              >
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>
          <button onClick={save} disabled={saving} className="hps-btn-primary w-full">
            {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <Save size={18} />} Save Changes
          </button>
        </div>
      )}
    </Modal>
  );
}

// ============================================================
// CreateUserModal — admin manually creates a new user.
// ============================================================

function CreateUserModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setEmail('');
      setPassword('');
      setWhatsapp('');
    }
  }, [open]);

  async function create() {
    if (!email.trim()) return toast('Email is required.', 'error');
    if (password.length < 6) return toast('Password must be at least 6 characters.', 'error');
    if (whatsapp.trim() && whatsapp.replace(/\D/g, '').length < 7)
      return toast('WhatsApp number must be at least 7 digits.', 'error');
    setSaving(true);
    const { data, error } = await supabase.rpc('admin_create_user', {
      p_email: email.trim(),
      p_password: password,
      p_whatsapp: whatsapp.trim(),
    });
    setSaving(false);
    if (error || data?.status === 'error') return toast(data?.message || 'Failed to create user.', 'error');
    toast(`User #${data.user_id_seq} created successfully.`, 'success');
    onSaved();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Add New User" maxWidth="max-w-md">
      <div className="space-y-4">
        <Field label="Email Address">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="hps-input pl-11"
              placeholder="user@example.com"
            />
          </div>
        </Field>
        <Field label="Password (min 6 characters)">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="hps-input"
            placeholder="Min. 6 characters"
          />
        </Field>
        <Field label="WhatsApp Number (optional, min 7 digits)">
          <input
            type="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className="hps-input"
            placeholder="+92 300 1234567"
          />
        </Field>
        <button onClick={create} disabled={saving} className="hps-btn-buy w-full">
          {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <UserPlus size={18} />} Create User
        </button>
      </div>
    </Modal>
  );
}

// ============================================================
// ViewUserModal — shows user details + their purchase history
// with live remaining time for each order.
// ============================================================

function ViewUserModal({ target, onClose }: { target: Profile | null; onClose: () => void }) {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loadingP, setLoadingP] = useState(false);

  useEffect(() => {
    if (!target) return;
    setLoadingP(true);
    supabase
      .from('purchases')
      .select('*')
      .eq('user_id', target.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setPurchases((data as Purchase[]) || []);
        setLoadingP(false);
      });
  }, [target]);

  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title={`User #${target?.user_id_seq ?? ''} Details`}
      maxWidth="max-w-lg"
    >
      {target && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <InfoBox label="Email" value={target.email || '-'} />
            <InfoBox label="WhatsApp" value={target.whatsapp_number || '-'} />
            <InfoBox label="Balance" value={formatMoney(target.balance)} accent="emerald" />
            <InfoBox label="Joined" value={formatDate(target.created_at)} />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Purchase History ({purchases.length})
            </p>
            {loadingP ? (
              <div className="space-y-2">
                {[0, 1].map((i) => (
                  <div key={i} className="hps-skeleton h-12 rounded bg-slate-800/40" />
                ))}
              </div>
            ) : purchases.length === 0 ? (
              <p className="rounded-lg border border-slate-700/60 bg-slate-950/40 p-4 text-center text-sm text-slate-500">
                No purchases yet.
              </p>
            ) : (
              <div className="space-y-2">
                {purchases.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-700/60 bg-slate-950/40 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate font-semibold text-slate-100">
                        {p.panel_name || '-'}
                      </span>
                      <span className="ml-2 shrink-0">
                        <RemainingTimeBadge expiryDate={p.expiry_date} />
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-400">
                      <span>Plan: {p.label || p.plan}</span>
                      <span>Price: {formatMoney(p.price)}</span>
                      <span>Date: {formatDate(p.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-300">
        {label}
      </span>
      {children}
    </label>
  );
}

function InfoBox({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: 'emerald';
}) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-950/40 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p
        className={`mt-0.5 truncate text-sm font-bold ${
          accent === 'emerald' ? 'text-emerald-400' : 'text-slate-200'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
