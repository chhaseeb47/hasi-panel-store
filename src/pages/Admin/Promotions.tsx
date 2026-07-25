import { useEffect, useState } from 'react';
import { Megaphone, Plus, Pencil, Trash2, Loader2, Calendar, Link2, Type, AlignLeft, MousePointerClick } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Drawer } from '@/components/Drawer';
import { EmptyState } from '@/components/EmptyState';
import type { Promotion } from '@/lib/types';

// ============================================================
// Promotions — CRUD for promotional banners.
// Admin creates rich ad cards with image, title, description,
// button text/link, and scheduled start/end dates.
// ============================================================

export function Promotions() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [open, setOpen] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('promotions').select('*').order('created_at', { ascending: false });
    setRows((data as Promotion[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    const sub = supabase
      .channel('promotions-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'promotions' }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  async function remove(id: string) {
    if (!confirm('Delete this promotion?')) return;
    const { error } = await supabase.from('promotions').delete().eq('id', id);
    if (error) return toast('Failed to delete.', 'error');
    toast('Promotion deleted.', 'success');
    load();
  }

  return (
    <div className="hps-fade-up">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--hps-text)] sm:text-3xl">
          <span style={{ color: 'var(--hps-primary)' }}>Promotions</span>
        </h2>
        <button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="hps-btn-primary w-auto"
        >
          <Plus size={18} /> Add Promotion
        </button>
      </div>

      <div className="hps-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1].map((i) => (
              <div key={i} className="hps-skeleton h-16 rounded bg-[var(--hps-surface-2)]" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={<Megaphone size={28} />} title="No promotions" subtitle="Add a promotional banner." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--hps-border)] text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--hps-primary)' }}>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Image</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--hps-border)] text-sm">
                    <td className="px-4 py-3 font-semibold text-[var(--hps-text)]">{r.title || '-'}</td>
                    <td className="px-4 py-3">
                      {r.image ? (
                        <img src={r.image} alt="" className="h-10 w-16 rounded object-cover" />
                      ) : (
                        <span className="text-xs text-[var(--hps-text-dim)]">No image</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--hps-text-muted)]">
                      {r.start_date ? new Date(r.start_date).toLocaleDateString() : 'Now'}
                      {' → '}
                      {r.end_date ? new Date(r.end_date).toLocaleDateString() : 'No end'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`hps-badge ${r.status ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-[var(--hps-border)] bg-[var(--hps-surface-2)] text-[var(--hps-text-dim)]'}`}>
                        {r.status ? 'active' : 'inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setEditing(r); setOpen(true); }}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--hps-primary)]/30 bg-[var(--hps-primary)]/10 transition-colors hover:bg-[var(--hps-primary)]/20"
                          style={{ color: 'var(--hps-primary)' }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => remove(r.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 transition-colors hover:bg-rose-500/20"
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

      <PromoDrawer open={open} promo={editing} onClose={() => setOpen(false)} onSaved={load} />
    </div>
  );
}

function PromoDrawer({
  open,
  promo,
  onClose,
  onSaved,
}: {
  open: boolean;
  promo: Promotion | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [buttonText, setButtonText] = useState('');
  const [buttonLink, setButtonLink] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(promo?.title || '');
      setDescription(promo?.description || '');
      setImage(promo?.image || '');
      setButtonText(promo?.button_text || '');
      setButtonLink(promo?.button_link || '');
      setStartDate(promo?.start_date ? promo.start_date.slice(0, 10) : '');
      setEndDate(promo?.end_date ? promo.end_date.slice(0, 10) : '');
      setStatus(promo?.status ?? true);
    }
  }, [open, promo]);

  async function save() {
    setSaving(true);
    const payload = {
      title: title.trim() || null,
      description: description.trim() || null,
      image: image.trim() || null,
      button_text: buttonText.trim() || null,
      button_link: buttonLink.trim() || null,
      start_date: startDate ? new Date(startDate).toISOString() : null,
      end_date: endDate ? new Date(endDate).toISOString() : null,
      status,
    };
    const { error } = promo
      ? await supabase.from('promotions').update(payload).eq('id', promo.id)
      : await supabase.from('promotions').insert(payload);
    setSaving(false);
    if (error) return toast('Failed to save.', 'error');
    toast('Promotion saved.', 'success');
    onSaved();
    onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={promo ? 'Edit Promotion' : 'Add Promotion'}
      footer={
        <button onClick={save} disabled={saving} className="hps-btn-primary w-full">
          {saving ? <Loader2 className="hps-spin h-5 w-5" /> : null}
          {promo ? 'Update Promotion' : 'Create Promotion'}
        </button>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Promotion Title" icon={<Type size={13} />}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="hps-input !py-2" placeholder="e.g. Summer Sale 50% Off" />
          </Field>
          <Field label="Status">
            <select value={status ? 'true' : 'false'} onChange={(e) => setStatus(e.target.value === 'true')} className="hps-input !py-2">
              <option value="true">Active (visible to users)</option>
              <option value="false">Inactive (hidden)</option>
            </select>
          </Field>
        </div>

        <Field label="Description" icon={<AlignLeft size={13} />}>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="hps-input min-h-[60px] resize-y !py-2"
            placeholder="Write a short promotional description..."
          />
        </Field>

        <Field label="Promotion Image URL (16:9 ratio recommended)" icon={<Link2 size={13} />}>
          <input value={image} onChange={(e) => setImage(e.target.value)} className="hps-input !py-2" placeholder="https://.../banner.jpg" />
          {image && (
            <div className="mt-2 overflow-hidden rounded-xl border border-[var(--hps-border)]">
              <div className="relative aspect-video w-full">
                <img src={image} alt="Preview" className="h-full w-full object-cover" />
              </div>
            </div>
          )}
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Button Text" icon={<MousePointerClick size={13} />}>
            <input value={buttonText} onChange={(e) => setButtonText(e.target.value)} className="hps-input !py-2" placeholder="e.g. Shop Now" />
          </Field>
          <Field label="Button Link" icon={<Link2 size={13} />}>
            <input value={buttonLink} onChange={(e) => setButtonLink(e.target.value)} className="hps-input !py-2" placeholder="https://..." />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Start Date" icon={<Calendar size={13} />}>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="hps-input !py-2" />
          </Field>
          <Field label="End Date" icon={<Calendar size={13} />}>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="hps-input !py-2" />
          </Field>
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
