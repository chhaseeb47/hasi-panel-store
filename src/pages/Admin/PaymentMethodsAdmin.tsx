import { useEffect, useState, useRef } from 'react';
import { Plus, Trash2, Save, Loader2, CreditCard, GripVertical, Upload, ArrowUp, ArrowDown, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';
import { usePaymentSettings } from '@/hooks/usePaymentSettings';
import { EmptyState } from '@/components/EmptyState';
import { Drawer } from '@/components/Drawer';
import { PAYMENT_METHOD_NAMES } from '@/lib/constants';
import type { PaymentMethod } from '@/lib/types';
import type { PaymentSettings } from '@/lib/types';

// ============================================================
// PaymentMethodsAdmin — full CRUD for payment methods.
// Admin can add unlimited methods, each with name, logo,
// account title, account number, description, status, and
// display order. Reorder with up/down buttons.
// ============================================================

export function PaymentMethodsAdmin() {
  const { toast } = useToast();
  const { methods, loading, setMethods } = usePaymentMethods();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentMethod | null>(null);

  function openAdd() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(m: PaymentMethod) {
    setEditing(m);
    setOpen(true);
  }

  async function remove(m: PaymentMethod) {
    if (!confirm(`Delete "${m.name}"?`)) return;
    const { error } = await supabase.from('payment_methods').delete().eq('id', m.id);
    if (error) return toast('Failed to delete.', 'error');
    setMethods((prev) => prev.filter((x) => x.id !== m.id));
    toast('Deleted.', 'success');
  }

  async function toggleStatus(m: PaymentMethod) {
    const ns = m.status === 'active' ? 'inactive' : 'active';
    const { error } = await supabase
      .from('payment_methods')
      .update({ status: ns, updated_at: new Date().toISOString() })
      .eq('id', m.id);
    if (error) return toast('Failed to toggle.', 'error');
    setMethods((prev) => prev.map((x) => (x.id === m.id ? { ...x, status: ns } : x)));
  }

  async function move(m: PaymentMethod, dir: -1 | 1) {
    const idx = methods.findIndex((x) => x.id === m.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= methods.length) return;
    const other = methods[swapIdx];
    // Swap sort_order values
    await Promise.all([
      supabase.from('payment_methods').update({ sort_order: other.sort_order }).eq('id', m.id),
      supabase.from('payment_methods').update({ sort_order: m.sort_order }).eq('id', other.id),
    ]);
    setMethods((prev) => {
      const next = [...prev].sort((a, b) => a.sort_order - b.sort_order);
      return next.map((x) => {
        if (x.id === m.id) return { ...x, sort_order: other.sort_order };
        if (x.id === other.id) return { ...x, sort_order: m.sort_order };
        return x;
      });
    });
  }

  if (loading) {
    return (
      <div className="hps-fade-up flex items-center justify-center py-20">
        <Loader2 className="hps-spin h-8 w-8" style={{ color: 'var(--hps-primary)' }} />
      </div>
    );
  }

  return (
    <div className="hps-fade-up space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--hps-text)] sm:text-3xl">
          Payment <span style={{ color: 'var(--hps-primary)' }}>Methods</span>
        </h2>
        <button onClick={openAdd} className="hps-btn-primary !w-auto px-4 py-2.5">
          <Plus size={18} /> Add Method
        </button>
      </div>

      <p className="text-sm text-[var(--hps-text-muted)]">
        Add unlimited payment methods with logo, account details, and description. Users will see all active methods on the deposit page.
      </p>

      {methods.length === 0 ? (
        <div className="hps-card">
          <EmptyState icon={<CreditCard size={28} />} title="No payment methods" subtitle="Click 'Add Method' to create one." />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {methods.map((m, i) => (
            <div key={m.id} className="hps-card flex flex-col p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* Logo */}
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-[var(--hps-border)] bg-[var(--hps-surface-2)]">
                    {m.logo ? (
                      <img src={m.logo} alt={m.name} className="h-full w-full object-cover" />
                    ) : (
                      <CreditCard size={22} style={{ color: 'var(--hps-text-muted)' }} />
                    )}
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-[var(--hps-text)]">{m.name}</p>
                    <p className="text-[11px] text-[var(--hps-text-dim)]">Order #{m.sort_order}</p>
                  </div>
                </div>
                {/* Reorder controls */}
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => move(m, -1)}
                    disabled={i === 0}
                    className="flex h-6 w-6 items-center justify-center rounded text-[var(--hps-text-muted)] transition-colors hover:bg-[var(--hps-surface-2)] disabled:opacity-30"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    onClick={() => move(m, 1)}
                    disabled={i === methods.length - 1}
                    className="flex h-6 w-6 items-center justify-center rounded text-[var(--hps-text-muted)] transition-colors hover:bg-[var(--hps-surface-2)] disabled:opacity-30"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
              </div>

              {/* QR preview */}
              {m.qr_image && (
                <div className="mb-3 flex h-24 items-center justify-center overflow-hidden rounded-xl border border-[var(--hps-border)] bg-[var(--hps-surface-2)]">
                  <img src={m.qr_image} alt={`${m.name} QR`} className="h-full w-full object-cover" />
                </div>
              )}

              {/* Details */}
              <div className="space-y-1 text-sm">
                {m.account_holder && (
                  <div className="flex justify-between">
                    <span className="text-[var(--hps-text-dim)]">Title</span>
                    <span className="font-semibold text-[var(--hps-text)]">{m.account_holder}</span>
                  </div>
                )}
                {m.account_number && (
                  <div className="flex justify-between">
                    <span className="text-[var(--hps-text-dim)]">Account #</span>
                    <span className="font-semibold text-[var(--hps-text)]">{m.account_number}</span>
                  </div>
                )}
                {m.description && (
                  <p className="mt-2 text-xs text-[var(--hps-text-muted)]">{m.description}</p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button onClick={() => openEdit(m)} className="hps-btn-outline flex-1 !py-2 text-xs">
                  <Save size={14} /> Edit
                </button>
                <button
                  onClick={() => toggleStatus(m)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--hps-border)] text-[var(--hps-text-muted)] transition-colors hover:bg-[var(--hps-surface-2)]"
                  aria-label="Toggle status"
                >
                  {m.status === 'active' ? <Eye size={15} /> : <EyeOff size={15} />}
                </button>
                <button
                  onClick={() => remove(m)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <MethodDrawer
        open={open}
        method={editing}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false);
          // Reload methods
          supabase
            .from('payment_methods')
            .select('*')
            .order('sort_order', { ascending: true })
            .then(({ data }) => setMethods((data as PaymentMethod[]) || []));
        }}
        maxOrder={methods.reduce((mx, m) => Math.max(mx, m.sort_order || 0), 0)}
      />

      {/* Payment Gateway Setup — moved from Settings */}
      <GatewaySetupCard />
    </div>
  );
}

// ============================================================
// GatewaySetupCard — UPI ID, QR image, gateway visibility, and
// gateway API key. Moved here from the Settings page.
// ============================================================

function GatewaySetupCard() {
  const { toast } = useToast();
  const { settings, setSettings } = usePaymentSettings();
  const [upi, setUpi] = useState('');
  const [qr, setQr] = useState('');
  const [gatewayVisible, setGatewayVisible] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [savingPay, setSavingPay] = useState(false);
  const [savingKey, setSavingKey] = useState(false);

  useEffect(() => {
    if (settings) {
      setUpi(settings.upi_id || '');
      setQr(settings.qr_image || '');
      setGatewayVisible(settings.gateway_visible !== false);
      setApiKey(settings.gateway_api_key || '');
    }
  }, [settings]);

  async function savePayment() {
    setSavingPay(true);
    const { error } = await supabase
      .from('payment_settings')
      .update({
        upi_id: upi.trim() || null,
        qr_image: qr.trim() || null,
        gateway_visible: gatewayVisible,
      })
      .eq('id', 1);
    setSavingPay(false);
    if (error) return toast('Failed to save settings.', 'error');
    setSettings({ ...settings, upi_id: upi.trim() || null, qr_image: qr.trim() || null, gateway_visible: gatewayVisible } as PaymentSettings);
    toast('Payment gateway settings saved.', 'success');
  }

  async function saveKey() {
    setSavingKey(true);
    const { error } = await supabase
      .from('payment_settings')
      .update({ gateway_api_key: apiKey.trim() || null })
      .eq('id', 1);
    setSavingKey(false);
    if (error) return toast('Failed to save API key.', 'error');
    setSettings({ ...settings, gateway_api_key: apiKey.trim() || null } as PaymentSettings);
    toast('Gateway API key saved.', 'success');
  }

  return (
    <div className="hps-card space-y-6 p-6">
      <div className="border-b border-slate-700/60 pb-3">
        <h3 className="font-display text-lg font-bold text-white">Payment Gateway Setup</h3>
        <p className="mt-0.5 text-xs text-slate-400">UPI ID, QR image, gateway visibility, and API key for the deposit page.</p>
      </div>

      {/* UPI + QR */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="UPI ID">
          <input value={upi} onChange={(e) => setUpi(e.target.value)} className="hps-input !py-2" placeholder="e.g. yourname@upi" />
        </Field>
        <Field label="QR Code / Image URL">
          <input value={qr} onChange={(e) => setQr(e.target.value)} className="hps-input !py-2" placeholder="https://.../qr.png" />
        </Field>
      </div>

      {/* Gateway visibility toggle */}
      <div className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-950/40 p-4">
        <div>
          <p className="text-sm font-semibold text-white">Show Manual Payment Gateway</p>
          <p className="mt-0.5 text-xs text-slate-400">When enabled, the UPI/QR manual payment option is visible to users on the deposit page.</p>
        </div>
        <button
          type="button"
          onClick={() => setGatewayVisible((v) => !v)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${gatewayVisible ? 'bg-cyan-400' : 'bg-slate-700'}`}
          aria-label={gatewayVisible ? 'Disable' : 'Enable'}
        >
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${gatewayVisible ? 'translate-x-5' : 'translate-x-0.5'}`} />
        </button>
      </div>

      <button onClick={savePayment} disabled={savingPay} className="hps-btn-primary w-full sm:w-auto">
        {savingPay ? <Loader2 className="hps-spin h-5 w-5" /> : null}
        Save Gateway Settings
      </button>

      {/* Gateway API key */}
      <div className="border-t border-slate-700/60 pt-5">
        <h4 className="mb-1 font-display text-sm font-bold text-cyan-400">Gateway API Key</h4>
        <p className="mb-3 text-xs text-slate-400">Used for automated payment verification (optional).</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <input value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="hps-input !py-2" placeholder="sk_live_..." />
          <button onClick={saveKey} disabled={savingKey} className="hps-btn-outline !py-2">
            {savingKey ? <Loader2 className="hps-spin h-4 w-4" /> : null}
            Save Key
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MethodDrawer — Add/Edit payment method form in a drawer.
// ============================================================

function MethodDrawer({
  open,
  method,
  onClose,
  onSaved,
  maxOrder,
}: {
  open: boolean;
  method: PaymentMethod | null;
  onClose: () => void;
  onSaved: () => void;
  maxOrder: number;
}) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [description, setDescription] = useState('');
  const [qrImage, setQrImage] = useState('');
  const [status, setStatus] = useState('active');
  const [displayOrder, setDisplayOrder] = useState(maxOrder + 1);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Sync form when drawer opens
  useEffect(() => {
    if (open) {
      setName(method?.name || '');
      setLogo(method?.logo || '');
      setAccountTitle(method?.account_holder || '');
      setAccountNumber(method?.account_number || '');
      setDescription(method?.description || '');
      setQrImage(method?.qr_image || '');
      setStatus(method?.status || 'active');
      setDisplayOrder(method?.sort_order || maxOrder + 1);
    }
  }, [open, method, maxOrder]);

  async function uploadLogo(file: File) {
    if (file.size > 1_000_000) {
      toast('Logo too large. Maximum 1 MB.', 'error');
      return;
    }
    if (!file.name.match(/\.(jpe?g|png|webp)$/i)) {
      toast('Only JPG, PNG, WEBP allowed.', 'error');
      return;
    }
    setUploading(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `logos/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('payment-logos').upload(path, file, { upsert: true });
    if (error) {
      toast('Upload failed.', 'error');
      setUploading(false);
      return;
    }
    const { data: pub } = supabase.storage.from('payment-logos').getPublicUrl(path);
    setLogo(`${pub.publicUrl}?t=${Date.now()}`);
    setUploading(false);
    toast('Logo uploaded.', 'success');
  }

  async function save() {
    if (!name.trim()) return toast('Name is required.', 'error');
    setSaving(true);
    const payload = {
      name: name.trim(),
      logo: logo.trim() || null,
      account_holder: accountTitle.trim() || null,
      account_number: accountNumber.trim() || null,
      description: description.trim() || null,
      qr_image: qrImage.trim() || null,
      status,
      sort_order: displayOrder,
      updated_at: new Date().toISOString(),
    };
    if (method) {
      const { error } = await supabase.from('payment_methods').update(payload).eq('id', method.id);
      setSaving(false);
      if (error) return toast('Failed to update.', 'error');
      toast('Updated.', 'success');
    } else {
      const { error } = await supabase.from('payment_methods').insert(payload);
      setSaving(false);
      if (error) return toast('Failed to create.', 'error');
      toast('Created.', 'success');
    }
    onSaved();
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={method ? 'Edit Payment Method' : 'Add Payment Method'}
      footer={
        <button onClick={save} disabled={saving} className="hps-btn-primary w-full">
          {saving ? <Loader2 className="hps-spin h-5 w-5" /> : null}
          {method ? 'Update Method' : 'Create Method'}
        </button>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Name */}
          <Field label="Payment Method Name">
            <input value={name} onChange={(e) => setName(e.target.value)} className="hps-input !py-2" placeholder="e.g. EasyPaisa" list="pm-names" />
            <datalist id="pm-names">
              {PAYMENT_METHOD_NAMES.map((n) => <option key={n} value={n} />)}
            </datalist>
          </Field>

          {/* Logo upload */}
          <Field label="Logo / Icon">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--hps-border)] bg-[var(--hps-surface-2)]">
                {logo ? (
                  <img src={logo} alt="Logo" className="h-full w-full object-cover" />
                ) : (
                  <CreditCard size={20} style={{ color: 'var(--hps-text-dim)' }} />
                )}
              </div>
              <div className="flex-1">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); e.target.value = ''; }}
                  className="hidden"
                />
                <button onClick={() => fileRef.current?.click()} disabled={uploading} className="hps-btn-outline !py-1.5 text-xs">
                  {uploading ? <Loader2 className="hps-spin h-4 w-4" /> : <Upload size={13} />}
                  Upload
                </button>
                <p className="mt-0.5 text-[10px] text-[var(--hps-text-dim)]">JPG, PNG, WEBP · max 1 MB</p>
              </div>
            </div>
          </Field>
        </div>

        {/* Account title + number */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Account Title">
            <input value={accountTitle} onChange={(e) => setAccountTitle(e.target.value)} className="hps-input !py-2" placeholder="e.g. John Doe" />
          </Field>
          <Field label="Account Number / Wallet Address">
            <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="hps-input !py-2" placeholder="e.g. 0300-1234567" />
          </Field>
        </div>

        {/* QR Image URL + Description */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="QR Code / Image URL">
            <input value={qrImage} onChange={(e) => setQrImage(e.target.value)} className="hps-input !py-2" placeholder="https://.../qr.png" />
          </Field>
          <Field label="Display Order">
            <input type="number" value={displayOrder} onChange={(e) => setDisplayOrder(Number(e.target.value))} className="hps-input !py-2" />
          </Field>
        </div>

        {/* Description */}
        <Field label="Description">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="hps-input min-h-[56px] resize-y !py-2" placeholder="Instructions or notes for the user..." />
        </Field>

        {/* Status */}
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="hps-input !py-2">
            <option value="active">Active (visible)</option>
            <option value="inactive">Inactive (hidden)</option>
          </select>
        </Field>
      </div>
    </Drawer>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--hps-primary)' }}>
        {label}
      </span>
      {children}
    </label>
  );
}
