import { useEffect, useState } from 'react';
import { Save, Loader2, Trash2, MessageSquare, Code2, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { useLiveChat } from '@/hooks/useLiveChat';
import type { LiveChatConfig } from '@/lib/types';

// ============================================================
// LiveChatAdmin — edit the live chat widget embed snippet.
// Admin can paste/edit provider code (Tawk.to, Crisp, etc.),
// toggle enable/disable, save, or delete. The snippet is
// injected only on user-facing pages, never inside the admin
// console itself.
// ============================================================

export function LiveChatAdmin() {
  const { toast } = useToast();
  const { config, loading, setConfig } = useLiveChat();
  const [code, setCode] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (config) {
      setCode(config.embed_code || '');
      setEnabled(config.enabled);
    }
  }, [config]);

  async function save() {
    setSaving(true);
    const { error } = await supabase
      .from('live_chat')
      .update({
        embed_code: code.trim() || null,
        enabled,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    setSaving(false);
    if (error) return toast('Failed to save live chat settings.', 'error');
    setConfig({ ...(config as LiveChatConfig), embed_code: code.trim() || null, enabled });
    toast(enabled ? 'Live chat saved and enabled.' : 'Live chat saved.', 'success');
  }

  async function toggleEnabled() {
    const next = !enabled;
    setEnabled(next);
    setSaving(true);
    const { error } = await supabase
      .from('live_chat')
      .update({ enabled: next, updated_at: new Date().toISOString() })
      .eq('id', 1);
    setSaving(false);
    if (error) {
      setEnabled(!next);
      return toast('Failed to toggle live chat.', 'error');
    }
    setConfig({ ...(config as LiveChatConfig), enabled: next });
    toast(next ? 'Live chat enabled.' : 'Live chat disabled.', 'success');
  }

  async function remove() {
    if (!confirm('Delete the live chat code? The widget will stop loading on all user pages.')) return;
    setDeleting(true);
    const { error } = await supabase
      .from('live_chat')
      .update({ embed_code: null, enabled: false, updated_at: new Date().toISOString() })
      .eq('id', 1);
    setDeleting(false);
    if (error) return toast('Failed to delete live chat code.', 'error');
    setCode('');
    setEnabled(false);
    setConfig({ ...(config as LiveChatConfig), embed_code: null, enabled: false });
    toast('Live chat code deleted.', 'success');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="hps-spin h-8 w-8 text-cyan-400" />
      </div>
    );
  }

  const isActive = enabled && !!code.trim();

  return (
    <div className="hps-fade-up space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Live <span className="text-cyan-400">Chat</span>
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
            isActive
              ? 'border border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
              : 'border border-slate-600/50 bg-slate-800/40 text-slate-400'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-slate-500'}`} />
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      <p className="text-sm text-slate-400">
        Paste your live chat provider's embed code (Tawk.to, Crisp, Intercom, or any other) below. When enabled, the chat widget appears on every page of the user panel — never inside this admin console.
      </p>

      {/* Enable / Disable card */}
      <div className="hps-card flex items-center justify-between p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
            {enabled ? <Eye size={20} /> : <EyeOff size={20} />}
          </div>
          <div>
            <p className="font-display text-sm font-bold text-white">Live Chat Status</p>
            <p className="text-xs text-slate-400">
              {enabled ? 'Widget will load on all user pages.' : 'Widget is hidden from users.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleEnabled}
          disabled={saving || !code.trim()}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
            enabled ? 'bg-cyan-400' : 'bg-slate-700'
          } disabled:opacity-50`}
          aria-label="Toggle live chat"
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-transform ${
              enabled ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Code editor card */}
      <div className="hps-card p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Code2 size={18} className="text-cyan-400" /> Integration Code
          </h3>
          {code.trim() && (
            <span className="text-[11px] font-semibold text-slate-500">{code.length.toLocaleString()} chars</span>
          )}
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          className="hps-input min-h-[280px] resize-y font-mono text-xs leading-relaxed"
          placeholder="Paste your live chat embed snippet here (HTML / JavaScript). Example: Tawk.to, Crisp, Intercom, LiveChat, HubSpot, or any other provider's widget code."
        />

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/5 p-3">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-400" />
          <p className="text-xs text-amber-200/80">
            Only paste code from a provider you trust. This snippet runs directly in your users' browsers. The widget is never loaded while you are inside this admin console.
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button onClick={save} disabled={saving || deleting} className="hps-btn-primary flex-1">
            {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <Save size={18} />} Save Changes
          </button>
          <button
            onClick={remove}
            disabled={saving || deleting || !code.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-5 py-3 text-sm font-bold text-rose-300 transition-all hover:bg-rose-500/20 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="hps-spin h-5 w-5" /> : <Trash2 size={18} />} Delete Code
          </button>
        </div>
      </div>

      {/* Provider hints */}
      <div className="hps-card p-5">
        <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-white">
          <MessageSquare size={16} className="text-cyan-400" /> Supported Providers
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {['Tawk.to', 'Crisp', 'Intercom', 'LiveChat', 'HubSpot', 'Any HTML/JS snippet'].map((p) => (
            <div key={p} className="flex items-center gap-2 rounded-lg bg-slate-950/40 px-3 py-2 text-xs font-semibold text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" /> {p}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
