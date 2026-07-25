import { useEffect, useState } from 'react';
import { Download, Save, Trash2, Loader2, ExternalLink } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { EmptyState } from '@/components/EmptyState';
import type { Panel } from '@/lib/types';

// ============================================================
// Downloads — configure the download / update file link for
// each panel. Shows a live grid of all configured links.
// ============================================================

export function Downloads() {
  const { toast } = useToast();
  const [panels, setPanels] = useState<Panel[]>([]);
  const [selected, setSelected] = useState('');
  const [link, setLink] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    const { data } = await supabase.from('panels').select('*').order('created_at', { ascending: false });
    setPanels((data as Panel[]) || []);
  }

  useEffect(() => {
    load();
  }, []);

  // Sync the link field when a panel is selected.
  useEffect(() => {
    const p = panels.find((x) => x.id === selected);
    setLink(p?.link || '');
  }, [selected, panels]);

  async function save() {
    if (!selected) return toast('Select a panel first.', 'error');
    setSaving(true);
    const { error } = await supabase
      .from('panels')
      .update({ link: link.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', selected);
    setSaving(false);
    if (error) return toast('Failed to save link.', 'error');
    toast('Download link saved.', 'success');
    load();
  }

  async function remove() {
    if (!selected) return toast('Select a panel first.', 'error');
    setDeleting(true);
    const { error } = await supabase
      .from('panels')
      .update({ link: null, updated_at: new Date().toISOString() })
      .eq('id', selected);
    setDeleting(false);
    if (error) return toast('Failed to delete link.', 'error');
    toast('Download link removed.', 'success');
    setLink('');
    load();
  }

  const configured = panels.filter((p) => p.link);

  return (
    <div className="hps-fade-up">
      <h2 className="mb-6 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        <span className="text-cyan-400">Downloads</span>
      </h2>

      <div className="hps-card p-6">
        <h3 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-white">
          <Download size={18} className="text-amber-400" /> App / File Download Link Configuration
        </h3>
        <div className="space-y-4">
          <Field label="Select Target Panel">
            <select value={selected} onChange={(e) => setSelected(e.target.value)} className="hps-input">
              <option value="">-- Select Panel --</option>
              {panels.map((p) => (
                <option key={p.id} value={p.id} className="bg-slate-900">
                  {p.name}
                </option>
              ))}
            </select>
          </Field>

          {selected && (
            <div className="rounded-lg border border-slate-700/60 bg-slate-950/40 p-3 text-sm text-slate-400">
              {link ? (
                <span className="flex items-center gap-2">
                  <span className="text-emerald-400">Configured:</span>
                  <a href={link} target="_blank" rel="noreferrer" className="break-all text-cyan-300 underline">
                    {link}
                  </a>
                </span>
              ) : (
                <span className="text-amber-400">No download link set for this panel yet.</span>
              )}
            </div>
          )}

          <Field label="Download Link">
            <input value={link} onChange={(e) => setLink(e.target.value)} className="hps-input" placeholder="https://example.com/download/app.apk" />
          </Field>

          <div className="flex gap-3">
            <button onClick={save} disabled={saving} className="hps-btn-primary flex-1">
              {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <Save size={18} />} Save Link
            </button>
            <button onClick={remove} disabled={deleting || !link} className="hps-btn-danger flex-1">
              {deleting ? <Loader2 className="hps-spin h-5 w-5" /> : <Trash2 size={18} />} Delete Link
            </button>
          </div>
        </div>

        {/* Live grid */}
        <h3 className="mb-4 mt-8 font-display text-base font-bold text-white">Live Configured Links</h3>
        {configured.length === 0 ? (
          <EmptyState icon={<Download size={26} />} title="No download links configured" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {configured.map((p) => (
              <a
                key={p.id}
                href={p.link || '#'}
                target="_blank"
                rel="noreferrer"
                className="hps-card flex flex-col items-center gap-2 p-4 text-center transition-all hover:-translate-y-1 hover:border-cyan-400/40"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-amber-700 text-white">
                  <Download size={20} />
                </div>
                <h4 className="truncate w-full font-display text-sm font-bold text-cyan-300">{p.name}</h4>
                <p className="break-all text-[10px] text-slate-500">{p.link}</p>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-cyan-400">
                  Open <ExternalLink size={10} />
                </span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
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
