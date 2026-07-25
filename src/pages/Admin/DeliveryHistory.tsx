import { useEffect, useState, useMemo } from 'react';
import { History, Copy, Search, Hash } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { useToast } from '@/components/Toast';
import { RemainingTimeBadge } from '@/components/RemainingTimeBadge';
import type { Purchase, Profile } from '@/lib/types';
import { formatMoney, formatDateTime, formatDateTimeFull } from '@/lib/utils';

// ============================================================
// DeliveryHistory — table of all delivered orders (purchases).
// Shows User ID, Username (email), Panel Name, Plan, Price,
// Purchase Date, Expiry Date, Remaining Time, and Delivered Key.
// Admin can search and copy keys.
// ============================================================

interface DeliveryRow extends Purchase {
  user_email?: string | null;
  user_seq?: number | null;
}

export function DeliveryHistory() {
  const { toast } = useToast();
  const [rows, setRows] = useState<DeliveryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      // Fetch all purchases + all profiles to join user info client-side
      const [purchasesRes, profilesRes] = await Promise.all([
        supabase.from('purchases').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, email, user_id_seq'),
      ]);
      const profiles = (profilesRes.data as Profile[]) || [];
      const profileMap = new Map(profiles.map((p) => [p.id, p]));
      const joined: DeliveryRow[] = ((purchasesRes.data as Purchase[]) || []).map((p) => {
        const prof = profileMap.get(p.user_id);
        return {
          ...p,
          user_email: prof?.email || null,
          user_seq: prof?.user_id_seq ?? null,
        };
      });
      setRows(joined);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.panel_name?.toLowerCase().includes(q) ||
        r.user_email?.toLowerCase().includes(q) ||
        String(r.user_seq || '').includes(q) ||
        r.label?.toLowerCase().includes(q),
    );
  }, [rows, search]);

  async function copy(key: string) {
    try {
      await navigator.clipboard.writeText(key);
      toast('Key copied.', 'success');
    } catch {
      toast('Failed to copy.', 'error');
    }
  }

  return (
    <div className="hps-fade-up">
      <h2 className="mb-6 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        Delivery <span className="text-cyan-400">History</span>
      </h2>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by User ID, email, panel..."
          className="hps-input pl-11"
        />
      </div>

      <div className="hps-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="hps-skeleton h-10 rounded bg-slate-800/40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<History size={28} />}
            title={search ? 'No matching orders' : 'No deliveries yet'}
            subtitle={search ? 'Try a different search term.' : 'Orders will appear here once users buy keys.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700 text-left text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <th className="whitespace-nowrap px-4 py-3">User ID</th>
                  <th className="whitespace-nowrap px-4 py-3">Username</th>
                  <th className="whitespace-nowrap px-4 py-3">Panel</th>
                  <th className="whitespace-nowrap px-4 py-3">Purchase Date</th>
                  <th className="whitespace-nowrap px-4 py-3">Expiry Date</th>
                  <th className="whitespace-nowrap px-4 py-3">Remaining</th>
                  <th className="whitespace-nowrap px-4 py-3">Key</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-slate-800/60 text-sm hover:bg-slate-800/30">
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-md bg-cyan-400/10 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                        <Hash size={10} /> {r.user_seq ?? '-'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-100">
                      {r.user_email || '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-200">
                      <div className="font-semibold">{r.panel_name || '-'}</div>
                      <div className="text-xs text-slate-500">{r.label || r.plan}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-400">
                      {formatDateTime(r.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-400">
                      {formatDateTimeFull(r.expiry_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <RemainingTimeBadge expiryDate={r.expiry_date} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        onClick={() => copy(r.key_value || '')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 py-1 font-mono text-xs text-emerald-300 transition-colors hover:border-emerald-400/40"
                        title="Copy key"
                      >
                        <Copy size={12} /> {r.key_value?.slice(0, 12)}{r.key_value && r.key_value.length > 12 ? '…' : ''}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
