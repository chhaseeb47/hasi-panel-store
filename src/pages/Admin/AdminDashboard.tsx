import { useEffect, useState } from 'react';
import { Users, Boxes, KeyRound, Wallet, TrendingUp, CalendarDays } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Money } from '@/components/Money';

// ============================================================
// AdminDashboard — overview stats + live key-sales analytics.
// Shows: total users, active panels, pool keys, pending payments,
// lifetime keys sold + revenue, and a days-filtered sales block.
// ============================================================

export function AdminDashboard() {
  const [stats, setStats] = useState({
    users: 0,
    panels: 0,
    poolKeys: 0,
    pendingPayments: 0,
    lifetimeSold: 0,
    lifetimeRevenue: 0,
  });
  const [days, setDays] = useState(1);
  const [filtered, setFiltered] = useState({ sold: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [users, panels, pool, pending, lifetime] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('panels').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('keys_pool').select('id', { count: 'exact', head: true }).eq('is_used', false),
        supabase
          .from('payments')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase.from('purchases').select('price'),
      ]);
      const lifetimeRevenue = (lifetime.data || []).reduce(
        (s: number, r: { price: number }) => s + Number(r.price || 0),
        0,
      );
      setStats({
        users: users.count || 0,
        panels: panels.count || 0,
        poolKeys: pool.count || 0,
        pendingPayments: pending.count || 0,
        lifetimeSold: lifetime.data?.length || 0,
        lifetimeRevenue,
      });
      setLoading(false);
    }
    load();
  }, []);

  // Recompute filtered sales when the days value changes.
  useEffect(() => {
    async function loadFiltered() {
      const since = new Date();
      since.setDate(since.getDate() - (days - 1));
      since.setHours(0, 0, 0, 0);
      const { data } = await supabase
        .from('purchases')
        .select('price')
        .gte('created_at', since.toISOString());
      const revenue = (data || []).reduce(
        (s: number, r: { price: number }) => s + Number(r.price || 0),
        0,
      );
      setFiltered({ sold: data?.length || 0, revenue });
    }
    loadFiltered();
  }, [days]);

  return (
    <div className="hps-fade-up">
      <h2 className="mb-6 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        Admin <span className="text-cyan-400">Dashboard</span>
      </h2>

      {/* Overview stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users size={20} />} label="Total Users" value={String(stats.users)} loading={loading} />
        <StatCard icon={<Boxes size={20} />} label="Active Panels" value={String(stats.panels)} loading={loading} />
        <StatCard icon={<KeyRound size={20} />} label="Pool Keys" value={String(stats.poolKeys)} loading={loading} accent="emerald" />
        <StatCard icon={<Wallet size={20} />} label="Pending Payments" value={String(stats.pendingPayments)} loading={loading} accent="amber" />
      </div>

      {/* Sales analytics */}
      <h3 className="mb-4 mt-8 flex items-center gap-2 font-display text-lg font-bold text-cyan-300">
        <TrendingUp size={20} /> Live Key Sales Analytics
      </h3>

      <div className="grid gap-4 sm:grid-cols-3">
        {/* Lifetime */}
        <div className="hps-card border-emerald-400/30 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Keys Sold (Lifetime)
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-emerald-400">
            {stats.lifetimeSold}
          </p>
          <p className="mt-2 font-display text-lg font-bold text-white">
            <Money amount={stats.lifetimeRevenue} size="base" />
          </p>
        </div>

        {/* Days filter */}
        <div className="hps-card border-amber-400/30 p-5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
            <CalendarDays size={14} /> Enter Days Filter
          </p>
          <input
            type="number"
            min={1}
            value={days}
            onChange={(e) => setDays(Math.max(1, parseInt(e.target.value) || 1))}
            className="mt-3 h-12 w-full rounded-lg border border-slate-700 bg-slate-950/60 text-center font-mono text-lg font-bold text-white outline-none focus:border-amber-400"
          />
          <p className="mt-2 text-[11px] text-slate-500">
            Type 1 for today, 2 for 2 days, etc.
          </p>
        </div>

        {/* Filtered result */}
        <div className="hps-card border-cyan-400/30 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Keys Sold (Last {days} {days === 1 ? 'Day' : 'Days'})
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold text-cyan-400">
            {filtered.sold}
          </p>
          <p className="mt-2 font-display text-lg font-bold text-white">
            <Money amount={filtered.revenue} size="base" />
          </p>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  loading,
  accent = 'cyan',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  loading: boolean;
  accent?: 'cyan' | 'emerald' | 'amber';
}) {
  const colors = {
    cyan: 'text-cyan-400',
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
  };
  return (
    <div className="hps-card p-5 text-center">
      <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800/60 ${colors[accent]}`}>
        {icon}
      </div>
      <p className={`font-display text-3xl font-extrabold ${colors[accent]}`}>
        {loading ? '–' : value}
      </p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
    </div>
  );
}
