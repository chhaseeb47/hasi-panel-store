import { useEffect, useState } from 'react';
import { ShieldCheck, UserPlus, Trash2, Loader2, Calendar, Lock, User, Pencil, Save } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { EmptyState } from '@/components/EmptyState';
import { ADMIN_FEATURES, defaultPermissions } from '@/lib/constants';
import { Drawer } from '@/components/Drawer';
import type { SecondaryAdmin } from '@/lib/types';
import { formatDate } from '@/lib/utils';

// ============================================================
// ManageAdmins — main-admin-only page to create, edit, and
// delete secondary admin accounts with per-feature permissions
// and expiry dates. Uses RPCs: admin_create_secondary_admin,
// admin_update_secondary_admin, admin_delete_secondary_admin.
// ============================================================

export function ManageAdmins() {
  const { toast } = useToast();
  const [admins, setAdmins] = useState<SecondaryAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<SecondaryAdmin | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('secondary_admins')
      .select('*')
      .order('created_at', { ascending: false });
    setAdmins((data as SecondaryAdmin[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id: string, uname: string) {
    if (!confirm(`Delete admin "${uname}"? This permanently revokes access.`)) return;
    const { data, error } = await supabase.rpc('admin_delete_secondary_admin', { p_admin_id: id });
    if (error || data?.status === 'error') {
      return toast(data?.message || error?.message || 'Failed to delete admin.', 'error');
    }
    toast('Admin deleted.', 'success');
    load();
  }

  const isExpired = (d: string) => new Date(d) < new Date();

  return (
    <div className="hps-fade-up space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--hps-text)] sm:text-3xl">
          Admin <span style={{ color: 'var(--hps-primary)' }}>Access Controller</span>
        </h2>
        <button
          onClick={() => { setEditing(null); setDrawerOpen(true); }}
          className="hps-btn-primary w-auto px-4 py-2.5"
        >
          <UserPlus size={18} /> Add Admin
        </button>
      </div>

      <div className="hps-card overflow-hidden">
        <h3 className="border-b border-[var(--hps-border)] px-6 py-4 font-display text-base font-bold text-[var(--hps-text)]">
          Active Secondary Admins
        </h3>
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1].map((i) => (
              <div key={i} className="hps-skeleton h-12 rounded bg-[var(--hps-surface-2)]" />
            ))}
          </div>
        ) : admins.length === 0 ? (
          <EmptyState icon={<ShieldCheck size={28} />} title="No secondary admins" subtitle="Create one to delegate access." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--hps-border)] text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--hps-primary)' }}>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Permissions</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => {
                  const expired = isExpired(a.expiry_date);
                  const active = a.status === 'active' && !expired;
                  const enabledCount = Object.values(a.permissions).filter((v) => v === 'true').length;
                  return (
                    <tr key={a.id} className="border-b border-[var(--hps-border)] text-sm">
                      <td className="px-4 py-3 font-semibold text-[var(--hps-text)]">{a.username}</td>
                      <td className="px-4 py-3 text-[var(--hps-text-muted)]">{formatDate(a.expiry_date)}</td>
                      <td className="px-4 py-3">
                        <span className={`hps-badge ${active ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
                          {expired ? 'expired' : a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--hps-text-muted)]">{enabledCount} features</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => { setEditing(a); setDrawerOpen(true); }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--hps-primary)]/30 bg-[var(--hps-primary)]/10 transition-colors hover:bg-[var(--hps-primary)]/20"
                            style={{ color: 'var(--hps-primary)' }}
                            aria-label="Edit admin"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => remove(a.id, a.username)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 transition-colors hover:bg-rose-500/20"
                            aria-label="Delete admin"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminDrawer
        open={drawerOpen}
        admin={editing}
        onClose={() => setDrawerOpen(false)}
        onSaved={load}
      />
    </div>
  );
}

// ============================================================
// AdminDrawer — create / edit a secondary admin in a drawer.
// ============================================================

function AdminDrawer({
  open,
  admin,
  onClose,
  onSaved,
}: {
  open: boolean;
  admin: SecondaryAdmin | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [days, setDays] = useState('7');
  const [expiry, setExpiry] = useState('');
  const [perms, setPerms] = useState<Record<string, string>>(defaultPermissions());
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setUsername(admin?.username || '');
      setPassword('');
      setExpiry(admin?.expiry_date || '');
      setPerms(admin?.permissions || defaultPermissions());
      setStatus(admin?.status || 'active');
      setDays(admin ? 'custom' : '7');
    }
  }, [open, admin]);

  useEffect(() => {
    if (days !== 'custom') {
      const d = new Date();
      d.setDate(d.getDate() + parseInt(days));
      setExpiry(d.toISOString().split('T')[0]);
    }
  }, [days]);

  function togglePerm(key: string, value: boolean) {
    setPerms((prev) => ({ ...prev, [key]: value ? 'true' : 'false' }));
  }

  async function save() {
    if (!username.trim()) return toast('Username is required.', 'error');
    if (!admin && password.length < 6) return toast('Password must be at least 6 characters.', 'error');
    if (!expiry) return toast('Expiry date is required.', 'error');
    setSaving(true);

    if (admin) {
      const { data, error } = await supabase.rpc('admin_update_secondary_admin', {
        p_admin_id: admin.id,
        p_password: password || null,
        p_expiry_date: expiry,
        p_status: status,
        p_permissions: perms,
      });
      setSaving(false);
      if (error || data?.status === 'error') {
        return toast(data?.message || error?.message || 'Failed to update admin.', 'error');
      }
      toast('Admin updated.', 'success');
    } else {
      const { data, error } = await supabase.rpc('admin_create_secondary_admin', {
        p_username: username.trim(),
        p_password: password,
        p_expiry_date: expiry,
        p_permissions: perms,
      });
      setSaving(false);
      if (error || data?.status === 'error') {
        return toast(data?.message || error?.message || 'Failed to create admin.', 'error');
      }
      toast('Admin created.', 'success');
    }
    onSaved();
    onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={admin ? 'Edit Admin' : 'Create Secondary Admin'}
      footer={
        <button onClick={save} disabled={saving} className="hps-btn-primary w-full">
          {saving ? <Loader2 className="hps-spin h-5 w-5" /> : admin ? <Save size={18} /> : <UserPlus size={18} />}
          {admin ? 'Update Admin' : 'Create Admin'}
        </button>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Username */}
          <Field label="Username" icon={<User size={13} />}>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="hps-input !py-2"
              placeholder="Enter username"
              disabled={!!admin}
            />
          </Field>

          {/* Password */}
          <Field label={admin ? 'New Password (blank = keep)' : 'Password'} icon={<Lock size={13} />}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="hps-input !py-2"
              placeholder={admin ? 'Enter new password to change' : 'Min. 6 characters'}
            />
          </Field>
        </div>

        {/* Expiry + status */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Validity (Days)" icon={<Calendar size={13} />}>
            <select value={days} onChange={(e) => setDays(e.target.value)} className="hps-input !py-2">
              <option value="1">1 Day</option>
              <option value="3">3 Days</option>
              <option value="7">7 Days</option>
              <option value="15">15 Days</option>
              <option value="30">30 Days</option>
              <option value="custom">Custom Date (below)</option>
            </select>
          </Field>
          <Field label="Expiry Date" icon={<Calendar size={13} />}>
            <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className="hps-input !py-2" />
          </Field>
        </div>

        {/* Status — only shown when editing */}
        {admin && (
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')} className="hps-input !py-2">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
        )}

        {/* Permissions grid */}
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--hps-primary)' }}>
            Allowed Features / Page Access
          </span>
          <div className="grid gap-2 rounded-xl border border-dashed border-[var(--hps-border)] bg-[var(--hps-surface-2)] p-3 sm:grid-cols-2 lg:grid-cols-3">
            {ADMIN_FEATURES.map((f) => (
              <label
                key={f.key}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--hps-border)] bg-[var(--hps-surface)] px-2.5 py-2 text-sm text-[var(--hps-text)] transition-colors hover:border-[var(--hps-primary)]/40 hover:bg-[var(--hps-primary)]/5"
              >
                <input
                  type="checkbox"
                  checked={perms[f.key] === 'true'}
                  onChange={(e) => togglePerm(f.key, e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                  style={{ accentColor: 'var(--hps-primary)' }}
                />
                <span className="flex-1">{f.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </Drawer>
  );
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--hps-primary)' }}>
        {icon} {label}
      </span>
      {children}
    </label>
  );
}
