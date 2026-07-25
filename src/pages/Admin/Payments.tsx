import { useEffect, useState } from 'react';
import { Check, X, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { EmptyState } from '@/components/EmptyState';
import type { Payment, Profile } from '@/lib/types';
import { formatMoney, formatDateTime } from '@/lib/utils';
import { Money } from '@/components/Money';

// ============================================================
// Payments — approve / reject manual add-funds requests.
// Approving credits the user's balance via a direct update
// (admin has RLS access through admin_or_sec('payments')).
// ============================================================

export function Payments() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false });
    setRows((data as Payment[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function approve(p: Payment) {
    setBusy(p.id);
    // Fetch the user's current balance.
    const { data: prof } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', p.user_id)
      .maybeSingle();
    const current = (prof as Profile | null)?.balance ?? 0;
    // Credit the balance.
    const { error: balErr } = await supabase
      .from('profiles')
      .update({ balance: current + p.amount })
      .eq('id', p.user_id);
    if (balErr) {
      setBusy(null);
      return toast('Failed to credit balance.', 'error');
    }
    // Mark payment approved.
    const { error } = await supabase.from('payments').update({ status: 'approved' }).eq('id', p.id);
    setBusy(null);
    if (error) return toast('Failed to approve.', 'error');
    toast(`Approved ${formatMoney(p.amount)} for user.`, 'success');
    load();
  }

  async function reject(p: Payment) {
    setBusy(p.id);
    const { error } = await supabase.from('payments').update({ status: 'rejected' }).eq('id', p.id);
    setBusy(null);
    if (error) return toast('Failed to reject.', 'error');
    toast('Payment rejected.', 'success');
    load();
  }

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      pending: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
      approved: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
      rejected: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    };
    return map[s] || map.pending;
  };

  return (
    <div className="hps-fade-up">
      <h2 className="mb-6 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        Payment <span className="text-cyan-400">Requests</span>
      </h2>

      <div className="hps-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="hps-skeleton h-10 rounded bg-slate-800/40" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={<Loader2 size={26} />} title="No payment requests" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700 text-left text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">UTR</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-800/60 text-sm">
                    <td className="px-4 py-3 text-slate-300">{r.email || r.user_id.slice(0, 8)}</td>
                    <td className="px-4 py-3 font-bold text-emerald-400"><Money amount={r.amount} size="sm" /></td>
                    <td className="px-4 py-3">
                      {r.payment_method ? (
                        <span className="hps-badge border-cyan-400/20 bg-cyan-400/5 text-cyan-300">{r.payment_method}</span>
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.utr || '-'}</td>
                    <td className="px-4 py-3 text-slate-400">{r.phone || '-'}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(r.created_at)}</td>
                    <td className="px-4 py-3">
                      <span className={`hps-badge ${statusBadge(r.status)}`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      {r.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => approve(r)}
                            disabled={busy === r.id}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20 disabled:opacity-50"
                            title="Approve"
                          >
                            {busy === r.id ? <Loader2 size={14} className="hps-spin" /> : <Check size={15} />}
                          </button>
                          <button
                            onClick={() => reject(r)}
                            disabled={busy === r.id}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                            title="Reject"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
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
