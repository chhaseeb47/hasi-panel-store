import { useEffect, useMemo, useState } from 'react';
import { Search, Download, PlayCircle, ShoppingCart, Video, Loader2, PackageOpen, Eye, EyeOff, Clock, Hash } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { Modal } from '@/components/Modal';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Loader';
import { RemainingTimeBadge } from '@/components/RemainingTimeBadge';
import type { Panel, Plan, PurchaseResult, Purchase } from '@/lib/types';
import { formatMoney, getVideoEmbedUrl, durationFromPool } from '@/lib/utils';
import { Money } from '@/components/Money';
import { poolFromLabel } from '@/lib/constants';

// ============================================================
// UserStore — dashboard listing all active panel cards.
// Each card: video preview, feature chips, plan select,
// download-link button, video/feedback button, purchase button.
// Checkout + success handled via modals + atomic RPC.
// ============================================================

export function UserStore() {
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [panels, setPanels] = useState<Panel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [myPurchases, setMyPurchases] = useState<Purchase[]>([]);

  // Checkout state
  const [checkout, setCheckout] = useState<{ panel: Panel; plan: Plan } | null>(null);
  const [buying, setBuying] = useState(false);
  // Last delivered key (success modal)
  const [delivered, setDelivered] = useState<{ key: string; panelName: string } | null>(null);

  useEffect(() => {
    const sub = supabase
      .channel('panels-store')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'panels' }, () => loadPanels())
      .subscribe();

    function loadPanels() {
      supabase
        .from('panels')
        .select('*')
        .order('created_at', { ascending: false })
        .then(({ data }) => {
          setPanels((data as Panel[]) || []);
          setLoading(false);
        });
    }
    loadPanels();
    return () => {
      supabase.removeChannel(sub);
    };
  }, []);

  // Load user's active purchases for the "Active Subscriptions" section
  useEffect(() => {
    if (!profile) return;
    supabase
      .from('purchases')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setMyPurchases((data as Purchase[]) || []));
  }, [profile]);

  const filtered = useMemo(() => {
    if (!search.trim()) return panels;
    const q = search.toLowerCase();
    return panels.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q),
    );
  }, [panels, search]);

  const features = (desc: string | null): string[] => {
    if (!desc) return ['Premium Quality'];
    return desc
      .split(/\n|-/)
      .map((f) => f.trim())
      .filter(Boolean)
      .slice(0, 4);
  };

  async function confirmPurchase() {
    if (!checkout) return;
    const { panel, plan } = checkout;
    const balance = profile?.balance ?? 0;
    if (balance < plan.price) {
      toast(`Insufficient balance. You need ${formatMoney(plan.price)}.`, 'error');
      return;
    }
    setBuying(true);
    const targetPool = poolFromLabel(plan.label, plan.key);
    const { data, error } = await supabase.rpc('complete_purchase', {
      p_panel_id: panel.id,
      p_plan: plan.key,
      p_label: plan.label,
      p_price: plan.price,
      p_target_pool: targetPool,
      p_panel_name: panel.name,
      p_panel_link: panel.link || null,
      p_duration_days: durationFromPool(targetPool),
    });
    setBuying(false);
    if (error) {
      toast('Server busy. Please try again.', 'error');
      return;
    }
    const res = data as PurchaseResult;
    if (res.status === 'ok' && res.key) {
      setCheckout(null);
      setDelivered({ key: res.key, panelName: panel.name });
      toast('Key delivered instantly.', 'success');
      refreshProfile();
    } else if (res.status === 'out_of_stock') {
      toast('Out of stock for this plan.', 'error');
    } else if (res.status === 'insufficient') {
      toast('Insufficient balance.', 'error');
    } else {
      toast(res.message || 'Purchase failed.', 'error');
    }
  }

  return (
    <div className="hps-fade-up px-4 pt-24 pb-28 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Page header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Premium <span className="text-cyan-400">Store</span>
          </h2>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search panels..."
              className="hps-input rounded-full pl-11"
            />
          </div>
        </div>

        {/* Active Subscriptions with live countdown */}
        {myPurchases.length > 0 && !loading && (
          <div className="mb-8">
            <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-cyan-300">
              <Clock size={18} /> Your Active Subscriptions
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {myPurchases.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="hps-card flex items-center justify-between p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-white">
                      {p.panel_name || 'Premium Key'}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {p.label || p.plan}
                    </p>
                  </div>
                  <RemainingTimeBadge expiryDate={p.expiry_date} size="md" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="hps-card overflow-hidden">
                <div className="hps-skeleton h-44 w-full bg-slate-800/50" />
                <div className="space-y-3 p-5">
                  <div className="hps-skeleton h-5 w-2/3 rounded bg-slate-800/50" />
                  <div className="hps-skeleton h-8 w-full rounded bg-slate-800/50" />
                  <div className="hps-skeleton h-10 w-full rounded bg-slate-800/50" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Panels grid */}
        {!loading && filtered.length === 0 && (
          <EmptyState
            icon={<PackageOpen size={28} />}
            title={search ? 'No panels found' : 'No panels available'}
            subtitle={search ? 'Try a different search term.' : 'Check back soon for new products.'}
          />
        )}

        {!loading && filtered.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((panel) => (
              <PanelCard
                key={panel.id}
                panel={panel}
                features={features(panel.description)}
                onBuy={(plan) => setCheckout({ panel, plan })}
              />
            ))}
          </div>
        )}
      </div>

      {/* Checkout modal */}
      <Modal
        open={!!checkout}
        onClose={() => !buying && setCheckout(null)}
        title="Confirm Purchase"
      >
        {checkout && (
          <div>
            <div className="space-y-3 rounded-xl bg-slate-950/60 p-5">
              <Row label="Item" value={checkout.panel.name} />
              <Row label="Plan" value={checkout.plan.label} />
              <Row label="Price" value={<Money amount={checkout.plan.price} size="sm" />} />
              <div className="flex items-center justify-between border-t border-dashed border-slate-700 pt-3">
                <span className="font-display text-lg font-bold text-white">Total</span>
                <Money amount={checkout.plan.price} size="lg" />
              </div>
              <p className="text-xs text-slate-400">
                Balance after purchase:{' '}
                <span className="font-semibold text-cyan-300">
                  <Money amount={Math.max(0, (profile?.balance ?? 0) - checkout.plan.price)} size="sm" />
                </span>
              </p>
            </div>
            <div className="mt-5 flex gap-3">
              <button
                onClick={() => setCheckout(null)}
                disabled={buying}
                className="hps-btn-outline flex-1"
              >
                Cancel
              </button>
              <button onClick={confirmPurchase} disabled={buying} className="hps-btn-buy flex-1">
                {buying ? <Spinner /> : <ShoppingCart className="h-5 w-5" />}
                Pay Now
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Success modal */}
      <Modal
        open={!!delivered}
        onClose={() => setDelivered(null)}
      >
        {delivered && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-400">
              <ShoppingCart size={32} />
            </div>
            <h2 className="font-display text-xl font-extrabold text-white">Purchase Successful</h2>
            <div className="mt-4 rounded-xl bg-slate-950/60 p-4">
              <p className="text-sm font-bold text-emerald-400">Key Delivered Instantly</p>
              <p className="mt-1 text-xs text-slate-400">
                Your license key for {delivered.panelName} has been auto-delivered. Check
                the "My Keys" section to copy it.
              </p>
            </div>
            <button
              onClick={() => setDelivered(null)}
              className="hps-btn-primary mt-5 w-full"
            >
              Close
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================
// PanelCard — single store product card.
// ============================================================

function PanelCard({
  panel,
  features,
  onBuy,
}: {
  panel: Panel;
  features: string[];
  onBuy: (plan: Plan) => void;
}) {
  const [selected, setSelected] = useState<Plan>(panel.plans[0]);
  const [showVideo, setShowVideo] = useState(false);
  const embed = getVideoEmbedUrl(panel.video);

  return (
    <div className="hps-card group flex flex-col overflow-hidden transition-all hover:-translate-y-1.5 hover:border-cyan-400/40 hover:shadow-xl hover:shadow-cyan-500/5">
      {/* Video / preview area */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
        {showVideo && embed.type ? (
          embed.type === 'iframe' ? (
            <iframe
              src={embed.src}
              title={panel.name}
              className="absolute inset-0 h-full w-full"
              frameBorder="0"
              allow="autoplay; encrypted-media"
              allowFullScreen
            />
          ) : (
            <video
              src={embed.src}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 h-full w-full object-cover"
            />
          )
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-slate-600">
            {embed.type ? (
              <button
                onClick={() => setShowVideo(true)}
                className="flex flex-col items-center gap-2 text-slate-400 transition-colors hover:text-cyan-300"
              >
                <PlayCircle size={42} />
                <span className="text-xs font-semibold">Play Preview</span>
              </button>
            ) : (
              <>
                <Video size={42} />
                <span className="mt-2 text-xs font-semibold">Preview Unavailable</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold uppercase tracking-tight text-white">
          {panel.name}
        </h3>

        {/* Feature chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          {features.map((f, i) => (
            <span
              key={i}
              className="hps-badge border-cyan-400/20 bg-cyan-400/5 text-cyan-300"
            >
              {f}
            </span>
          ))}
        </div>

        {/* Plan select */}
        {panel.plans.length > 0 && (
          <select
            value={JSON.stringify(selected)}
            onChange={(e) => setSelected(JSON.parse(e.target.value))}
            className="mt-4 h-11 w-full rounded-xl border border-cyan-400/30 bg-slate-950/60 px-3 text-sm font-semibold text-white outline-none focus:border-cyan-400"
          >
            {panel.plans.map((p) => (
              <option key={p.key} value={JSON.stringify(p)} className="bg-slate-900">
                {p.label} — {formatMoney(p.price)}
              </option>
            ))}
          </select>
        )}

        {/* Action buttons */}
        <div className="mt-4 space-y-2.5">
          {panel.link && (
            <a
              href={panel.link}
              target="_blank"
              rel="noreferrer"
              className="hps-btn-outline w-full"
            >
              <Download className="h-4 w-4" /> Check Update File
            </a>
          )}
          <a
            href={panel.telegram || '#'}
            target="_blank"
            rel="noreferrer"
            className="hps-btn-outline w-full !border-rose-500/40 !text-rose-300"
          >
            <PlayCircle className="h-4 w-4" /> Check Video / Feedback
          </a>
          <button
            onClick={() => onBuy(selected)}
            disabled={!selected}
            className="hps-btn-buy w-full"
          >
            <ShoppingCart className="h-5 w-5" /> Purchase Now
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-slate-400">{label}</span>
      <span className="font-semibold text-slate-100">{value}</span>
    </div>
  );
}
