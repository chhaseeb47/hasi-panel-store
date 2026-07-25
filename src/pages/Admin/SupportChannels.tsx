import { useEffect, useState } from 'react';
import { Save, Loader2, Send, MessageCircle, Instagram, Youtube, Link2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { useSupportLinks } from '@/hooks/useSupportLinks';
type SupportForm = {
  id: number;
  telegram_login: string;
  telegram_dashboard: string;
  telegram_channel_floating: string;
  whatsapp: string;
  instagram: string;
  youtube: string;
};

// ============================================================
// SupportChannels — edit the customer support social links
// (single-row support_links config). Shows a live preview grid
// of the configured channels.
// ============================================================

export function SupportChannels() {
  const { toast } = useToast();
  const { links, loading } = useSupportLinks();
  const [form, setForm] = useState<SupportForm | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (links) {
      setForm({
        id: 1,
        telegram_login: links.telegram_login || '',
        telegram_dashboard: links.telegram_dashboard || '',
        telegram_channel_floating: links.telegram_channel_floating || '',
        whatsapp: links.whatsapp || '',
        instagram: links.instagram || '',
        youtube: links.youtube || '',
      });
    }
  }, [links]);

  async function save() {
    if (!form) return;
    setSaving(true);
    const { error } = await supabase
      .from('support_links')
      .update({
        telegram_login: form.telegram_login?.trim() || null,
        telegram_dashboard: form.telegram_dashboard?.trim() || null,
        telegram_channel_floating: form.telegram_channel_floating?.trim() || null,
        whatsapp: form.whatsapp?.trim() || null,
        instagram: form.instagram?.trim() || null,
        youtube: form.youtube?.trim() || null,
      })
      .eq('id', 1);
    setSaving(false);
    if (error) return toast('Failed to save links.', 'error');
    toast('Support links saved.', 'success');
  }

  if (loading || !form) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="hps-spin h-8 w-8 text-cyan-400" />
      </div>
    );
  }

  const preview: { label: string; url: string | null; icon: typeof Send; color: string }[] = [
    { label: 'Telegram Support', url: form.telegram_login, icon: Send, color: 'from-cyan-500 to-cyan-700' },
    { label: 'Official Channel', url: form.telegram_dashboard, icon: Send, color: 'from-sky-500 to-sky-700' },
    { label: 'Floating Channel', url: form.telegram_channel_floating, icon: Send, color: 'from-teal-500 to-teal-700' },
    { label: 'WhatsApp', url: form.whatsapp, icon: MessageCircle, color: 'from-emerald-500 to-emerald-700' },
    { label: 'Instagram', url: form.instagram, icon: Instagram, color: 'from-amber-500 via-rose-500 to-fuchsia-600' },
    { label: 'YouTube', url: form.youtube, icon: Youtube, color: 'from-rose-500 to-rose-700' },
  ];

  return (
    <div className="hps-fade-up">
      <h2 className="mb-6 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        Support <span className="text-cyan-400">Channels</span>
      </h2>

      <div className="hps-card p-6">
        <h3 className="mb-4 font-display text-base font-bold text-white">Customer Support Links</h3>
        <div className="space-y-4">
          <Field label="Telegram Option 1 (Support Chat)" icon={<Send size={14} />}>
            <input value={form.telegram_login} onChange={(e) => setForm({ ...form, telegram_login: e.target.value })} className="hps-input" placeholder="https://t.me/username" />
          </Field>
          <Field label="Telegram Option 2 (Channel / Dashboard)" icon={<Send size={14} />}>
            <input value={form.telegram_dashboard} onChange={(e) => setForm({ ...form, telegram_dashboard: e.target.value })} className="hps-input" placeholder="https://t.me/channel" />
          </Field>
          <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/5 p-4">
            <Field label="Telegram Channel (Floating Button)" icon={<Send size={14} />}>
              <input value={form.telegram_channel_floating} onChange={(e) => setForm({ ...form, telegram_channel_floating: e.target.value })} className="hps-input !border-cyan-400/40" placeholder="https://t.me/main_channel" />
            </Field>
          </div>
          <Field label="WhatsApp Contact Link" icon={<MessageCircle size={14} />}>
            <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="hps-input" placeholder="https://wa.me/91XXXXXXXXXX" />
          </Field>
          <Field label="Instagram Profile Link" icon={<Instagram size={14} />}>
            <input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className="hps-input" placeholder="https://instagram.com/username" />
          </Field>
          <Field label="YouTube Channel Link" icon={<Youtube size={14} />}>
            <input value={form.youtube} onChange={(e) => setForm({ ...form, youtube: e.target.value })} className="hps-input" placeholder="https://youtube.com/c/channel" />
          </Field>

          <button onClick={save} disabled={saving} className="hps-btn-primary w-full">
            {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <Save size={18} />} Save All Support Links
          </button>
        </div>

        {/* Live preview grid */}
        <h3 className="mb-4 mt-8 flex items-center gap-2 font-display text-base font-bold text-white">
          <Link2 size={18} className="text-cyan-400" /> Live Configured Channels
        </h3>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {preview.map((c) => (
            <a
              key={c.label}
              href={c.url || '#'}
              target="_blank"
              rel="noreferrer"
              className="hps-card flex flex-col items-center gap-2 p-4 text-center transition-all hover:-translate-y-1 hover:border-cyan-400/40"
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br ${c.color} text-white`}>
                <c.icon size={20} />
              </div>
              <span className="text-xs font-bold text-slate-300">{c.label}</span>
              <span className="break-all text-[10px] text-slate-500">{c.url || 'Not set'}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
        {icon} {label}
      </span>
      {children}
    </label>
  );
}
