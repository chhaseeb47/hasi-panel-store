import { useEffect, useState } from 'react';
import { Boxes, Plus, Pencil, Trash2, Loader2, X, PlusCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { EmptyState } from '@/components/EmptyState';
import { POOL_TYPES, POOL_LABELS } from '@/lib/constants';
import type { Panel, Plan } from '@/lib/types';

// ============================================================
// PanelsAdmin — CRUD for store panels.
// Uses a right-side Drawer for Add/Edit forms.
// ============================================================

export function PanelsAdmin() {
  const { toast } = useToast();
  const [panels, setPanels] = useState<Panel[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Panel | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('panels').select('*').order('created_at', { ascending: false });
    setPanels((data as Panel[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setEditing(null);
    setDrawerOpen(true);
  }
  function openEdit(p: Panel) {
    setEditing(p);
    setDrawerOpen(true);
  }

  async function remove(id: string) {
    if (!confirm('Delete this panel? All its stock keys will also be deleted.')) return;
    const { error } = await supabase.from('panels').delete().eq('id', id);
    if (error) return toast('Failed to delete panel.', 'error');
    toast('Panel deleted.', 'success');
    load();
  }

  return (
    <div className="hps-fade-up">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--hps-text)] sm:text-3xl">
          Panel <span style={{ color: 'var(--hps-primary)' }}>Management</span>
        </h2>
        <button onClick={openAdd} className="hps-btn-primary w-auto">
          <Plus size={18} /> Add Panel
        </button>
      </div>

      <div className="hps-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="hps-skeleton h-12 rounded bg-[var(--hps-surface-2)]" />
            ))}
          </div>
        ) : panels.length === 0 ? (
          <EmptyState icon={<Boxes size={28} />} title="No panels yet" subtitle="Add your first store panel." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--hps-border)] text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--hps-primary)' }}>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Plans</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {panels.map((p) => (
                  <tr key={p.id} className="border-b border-[var(--hps-border)] text-sm">
                    <td className="px-4 py-3 font-semibold text-[var(--hps-text)]">{p.name}</td>
                    <td className="px-4 py-3">
                      <span className={`hps-badge ${p.status === 'active' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-[var(--hps-border)] bg-[var(--hps-surface-2)] text-[var(--hps-text-dim)]'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--hps-text-muted)]">{p.plans?.length || 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(p)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--hps-primary)]/30 bg-[var(--hps-primary)]/10 transition-colors hover:bg-[var(--hps-primary)]/20"
                          style={{ color: 'var(--hps-primary)' }}
                          aria-label="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => remove(p.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 transition-colors hover:bg-rose-500/20"
                          aria-label="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PanelDrawer open={drawerOpen} panel={editing} onClose={() => setDrawerOpen(false)} onSaved={load} />
    </div>
  );
}

// ============================================================
// PanelDrawer — create / edit a panel inside a right-side drawer.
// Same fields as before: Name, YouTube Video, File Link, Status,
// and dynamic Price Plans. Validation and DB logic unchanged.
// ============================================================

function PanelDrawer({
  open,
  panel,
  onClose,
  onSaved,
}: {
  open: boolean;
  panel: Panel | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [video, setVideo] = useState('');
  const [link, setLink] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(panel?.name || '');
      setVideo(panel?.video || '');
      setLink(panel?.link || '');
      setStatus(panel?.status || 'active');
      setPlans(
        panel?.plans?.length
          ? panel.plans
          : [{ key: '30_days', label: '30 Days Key', price: 100 }],
      );
    }
  }, [open, panel]);

  // Lock body scroll + Escape to close
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  function addPlan() {
    setPlans([...plans, { key: '30_days', label: '', price: 0 }]);
  }
  function updatePlan(i: number, field: keyof Plan, value: string | number) {
    setPlans(plans.map((p, idx) => (idx === i ? { ...p, [field]: value } : p)));
  }
  function removePlan(i: number) {
    setPlans(plans.filter((_, idx) => idx !== i));
  }

  async function save() {
    if (!name.trim()) return toast('Panel name is required.', 'error');
    const cleanPlans = plans
      .filter((p) => p.label.trim())
      .map((p) => ({
        key: p.key,
        label: p.label.trim(),
        price: Number(p.price) || 0,
      }));
    if (cleanPlans.length === 0) return toast('Add at least one plan.', 'error');
    setSaving(true);
    const payload = {
      name: name.trim(),
      video: video.trim() || null,
      link: link.trim() || null,
      status,
      plans: cleanPlans,
      updated_at: new Date().toISOString(),
    };
    const { error } = panel
      ? await supabase.from('panels').update(payload).eq('id', panel.id)
      : await supabase.from('panels').insert(payload);
    setSaving(false);
    if (error) return toast('Failed to save panel.', 'error');
    toast('Panel saved.', 'success');
    onSaved();
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex justify-end">
      {/* Backdrop */}
      <div
        className="hps-drawer-backdrop absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Full-height panel — fills entire viewport height */}
      <div
        className="hps-drawer-panel relative flex h-full w-full flex-col sm:w-[88%] lg:w-[62%] xl:w-[52%]"
        style={{
          background: 'var(--hps-surface)',
          boxShadow: '-8px 0 48px rgba(0,0,0,0.5)',
        }}
      >
        {/* Header — sticky */}
        <div
          className="flex shrink-0 items-center justify-between px-5 py-3.5"
          style={{ borderBottom: '1px solid var(--hps-border)' }}
        >
          <h3 className="font-display text-base font-bold" style={{ color: 'var(--hps-text)' }}>
            {panel ? 'Edit Panel' : 'Add Panel'}
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
            style={{ color: 'var(--hps-text-muted)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--hps-surface-2)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body — fills available space, scrolls only if content overflows */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input value={name} onChange={(e) => setName(e.target.value)} className="hps-input !py-2 !text-sm" placeholder="Panel name" />
            </Field>
            <Field label="Status">
              <select value={status} onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')} className="hps-input !py-2 !text-sm">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <Field label="YouTube / Video Link">
              <input value={video} onChange={(e) => setVideo(e.target.value)} className="hps-input !py-2 !text-sm" placeholder="https://youtube.com/watch?v=..." />
            </Field>
            <Field label="Download / File Link">
              <input value={link} onChange={(e) => setLink(e.target.value)} className="hps-input !py-2 !text-sm" placeholder="https://example.com/app.apk" />
            </Field>
          </div>

          {/* Price Plans — full width, spans both columns */}
          <div className="mt-4 sm:col-span-2">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--hps-primary)' }}>Price Plans</span>
              <button onClick={addPlan} className="inline-flex items-center gap-1 text-xs font-semibold transition-colors" style={{ color: 'var(--hps-primary)' }}>
                <PlusCircle size={14} /> Add Row
              </button>
            </div>
            <div className="space-y-2">
              {plans.map((p, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-lg border border-[var(--hps-border)] bg-[var(--hps-surface-2)] px-3 py-2 sm:flex-row sm:items-center">
                  <input
                    value={p.label}
                    onChange={(e) => updatePlan(i, 'label', e.target.value)}
                    placeholder="Label e.g. 30 Days Key"
                    className="hps-input min-w-0 flex-1 !py-1.5 !text-sm"
                  />
                  <input
                    type="number"
                    value={p.price}
                    onChange={(e) => updatePlan(i, 'price', Number(e.target.value))}
                    placeholder="Price"
                    className="hps-input w-full sm:w-20 !py-1.5 !text-sm"
                  />
                  <select
                    value={p.key}
                    onChange={(e) => updatePlan(i, 'key', e.target.value)}
                    className="hps-input w-full sm:w-28 !py-1.5 !text-sm"
                  >
                    {POOL_TYPES.map((t) => (
                      <option key={t} value={t}>{POOL_LABELS[t]}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => removePlan(i)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center self-end rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 sm:self-auto"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer — sticky at bottom */}
        <div
          className="shrink-0 px-5 py-3.5"
          style={{ borderTop: '1px solid var(--hps-border)' }}
        >
          <button onClick={save} disabled={saving} className="hps-btn-buy w-full !py-2.5">
            {saving ? <Loader2 className="hps-spin h-5 w-5" /> : null}
            Save Panel Details
          </button>
        </div>
      </div>
    </div>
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
