import { useEffect, useState } from 'react';
import { KeyRound, RefreshCw, Copy, Trash2, ShoppingBag, Receipt, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { EmptyState } from '@/components/EmptyState';
import { RemainingTimeBadge } from '@/components/RemainingTimeBadge';
import type { Purchase } from '@/lib/types';
import { copyToClipboard, formatMoney, formatDateTime } from '@/lib/utils';

// ============================================================
// MyKeys — user's delivered keys / order history.
// Shows stat boxes + a grid of history cards with copy/delete.
// ============================================================

export function MyKeys() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('purchases')
      .select('*')
      .eq('user_id', user.id)
      .eq('hidden_from_user', false)
      .order('created_at', { ascending: false });
    setPurchases((data as Purchase[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [user]);

  async function copyKey(key: string) {
    const ok = await copyToClipboard(key);
    toast(ok ? 'Key copied.' : 'Failed to copy.', ok ? 'success' : 'error');
  }

  async function del(id: string) {
    if (!confirm('Delete this key from your history?')) return;
    const { error } = await supabase
      .from('purchases')
      .update({ hidden_from_user: true })
      .eq('id', id);
    if (error) {
      toast('Failed to delete.', 'error');
    } else {
      toast('Key removed from history.', 'success');
      load();
    }
  }

  const totalSpent = purchases.reduce((s, p) => s + Number(p.price || 0), 0);

  return (
    <div className="hps-fade-up px-4 pt-24 pb-28 sm:px-6">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            My <span className="text-cyan-400">Keys</span>
          </h2>
          <button onClick={load} className="hps-btn-outline w-auto px-4 py-2.5">
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="mb-6 flex gap-3">
          <StatBox
            icon={<ShoppingBag size={16} />}
            label="Total Items"
            value={String(purchases.length)}
          />
          <StatBox
            icon={<Receipt size={16} />}
            label="Total Spent"
            value={formatMoney(totalSpent)}
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="hps-skeleton hps-card h-36 bg-slate-800/40" />
            ))}
          </div>
        ) : purchases.length === 0 ? (
          <EmptyState
            icon={<KeyRound size={28} />}
            title="No purchases yet"
            subtitle="Buy a key from the store to see it here."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {purchases.map((p) => (
              <div
                key={p.id}
                className="hps-card relative overflow-hidden p-4 transition-colors hover:border-cyan-400/40"
              >
                {/* Accent stripe */}
                <div className="absolute left-0 top-0 h-full w-1 bg-cyan-400 shadow-[0_0_8px] shadow-cyan-400/50" />
                <button
                  onClick={() => del(p.id)}
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 transition-all hover:bg-rose-500 hover:text-white"
                  aria-label="Delete key"
                >
                  <Trash2 size={14} />
                </button>

                <div className="pl-2">
                  <div className="flex items-center gap-2">
                    <p className="truncate pr-7 font-display text-sm font-bold uppercase tracking-wide text-white">
                      {p.panel_name || 'Premium Key'}
                    </p>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-400">{p.label || p.plan}</p>
                  <p className="mt-1 font-display text-sm font-bold text-cyan-300">
                    {formatMoney(p.price)}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">{formatDateTime(p.created_at)}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-400">
                      <CheckCircle2 size={12} /> Delivered
                    </span>
                    <RemainingTimeBadge expiryDate={p.expiry_date} />
                  </div>

                  {/* Key + copy */}
                  <div className="mt-3 rounded-lg border border-slate-700/60 bg-slate-950/60 p-2">
                    <p className="mb-1.5 break-all text-center font-mono text-[11px] font-bold text-emerald-300">
                      {p.key_value}
                    </p>
                    <button
                      onClick={() => copyKey(p.key_value || '')}
                      className="hps-btn-primary h-7 w-full !py-0 text-[10px] uppercase tracking-wide"
                    >
                      <Copy size={12} /> Copy
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatBox({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="hps-card flex flex-1 flex-col gap-1 p-3.5">
      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {icon} {label}
      </span>
      <span className="font-display text-xl font-extrabold text-cyan-300">{value}</span>
    </div>
  );
}
