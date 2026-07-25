import { useEffect, useState } from 'react';
import { Upload, Layers, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { POOL_TYPES, POOL_LABELS } from '@/lib/constants';
import type { Panel, PoolType } from '@/lib/types';

// ============================================================
// ManageKeys — bulk inject keys into a panel's validity pool,
// plus a live stock count grid (unused keys per pool).
// ============================================================

export function ManageKeys() {
  const { toast } = useToast();
  const [panels, setPanels] = useState<Panel[]>([]);
  const [panelId, setPanelId] = useState('');
  const [poolType, setPoolType] = useState<PoolType>('30_days');
  const [keysText, setKeysText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [stock, setStock] = useState<Record<string, number>>({});

  async function loadPanels() {
    const { data } = await supabase.from('panels').select('*').order('created_at', { ascending: false });
    setPanels((data as Panel[]) || []);
    if (data && data.length && !panelId) setPanelId(data[0].id);
  }

  async function loadStock() {
    const { data } = await supabase.from('keys_pool').select('pool_type, is_used').eq('is_used', false);
    const map: Record<string, number> = {};
    (data || []).forEach((r: { pool_type: string }) => {
      map[r.pool_type] = (map[r.pool_type] || 0) + 1;
    });
    setStock(map);
  }

  useEffect(() => {
    loadPanels();
    loadStock();
    const sub = supabase
      .channel('keys-pool')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'keys_pool' }, () => loadStock())
      .subscribe();
    return () => {
      supabase.removeChannel(sub);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!panelId) return toast('Select a target panel.', 'error');
    const keys = keysText
      .split('\n')
      .map((k) => k.trim())
      .filter(Boolean);
    if (keys.length === 0) return toast('Paste at least one key.', 'error');
    setUploading(true);
    const rows = keys.map((k) => ({ panel_id: panelId, pool_type: poolType, key_value: k }));
    const { error } = await supabase.from('keys_pool').insert(rows);
    setUploading(false);
    if (error) {
      toast('Failed to upload keys.', 'error');
    } else {
      toast(`${keys.length} keys added to ${POOL_LABELS[poolType]} pool.`, 'success');
      setKeysText('');
      loadStock();
    }
  }

  return (
    <div className="hps-fade-up space-y-6">
      <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        Stock <span className="text-cyan-400">Keys</span>
      </h2>

      {/* Upload card */}
      <div className="hps-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Upload size={20} className="text-cyan-400" />
          <h3 className="font-display text-base font-bold text-white">Inject / Add Keys</h3>
        </div>
        <form onSubmit={upload} className="space-y-4">
          <Field label="Select Target Panel">
            <select value={panelId} onChange={(e) => setPanelId(e.target.value)} className="hps-input">
              <option value="">-- Select Panel --</option>
              {panels.map((p) => (
                <option key={p.id} value={p.id} className="bg-slate-900">
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Select Plan Duration Pool">
            <select
              value={poolType}
              onChange={(e) => setPoolType(e.target.value as PoolType)}
              className="hps-input"
            >
              {POOL_TYPES.map((t) => (
                <option key={t} value={t} className="bg-slate-900">
                  {POOL_LABELS[t]} Validity Pool
                </option>
              ))}
            </select>
          </Field>
          <Field label="Paste License Keys (one per line)">
            <textarea
              value={keysText}
              onChange={(e) => setKeysText(e.target.value)}
              rows={5}
              placeholder="HASI-KEY-001&#10;HASI-KEY-002"
              className="hps-input h-auto py-3 font-mono"
            />
          </Field>
          <button type="submit" disabled={uploading} className="hps-btn-primary w-full">
            {uploading ? <Loader2 className="hps-spin h-5 w-5" /> : <Upload size={18} />}
            Upload &amp; Inject Keys
          </button>
        </form>
      </div>

      {/* Live stock count */}
      <div className="hps-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Layers size={20} className="text-emerald-400" />
          <h3 className="font-display text-base font-bold text-white">Live Stock Count</h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {POOL_TYPES.map((t) => (
            <div key={t} className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-5 text-center">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {POOL_LABELS[t]}
              </h4>
              <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-400">
                {stock[t] || 0}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">keys available</p>
            </div>
          ))}
        </div>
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
