import { useEffect, useState } from 'react';
import { Save, Loader2, ToggleLeft, ToggleRight, SlidersHorizontal } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { AppControls } from '@/hooks/useAppControls';

// ============================================================
// Controls — admin page to manage site-wide UI toggles and
// developer credit settings. Changes persist to app_controls.
// ============================================================

const DEFAULTS: AppControls = {
  support_button_enabled: true,
  footer_icons_enabled: true,
  theme_switcher_enabled: true,
  developer_credit_enabled: true,
  developer_credit_text: 'Developed by Haseeb Rashid',
  developer_credit_url: 'https://whatsapp.com/channel/0029VaxTIEH1CYoSV4sZmq37',
  floating_channel_enabled: true,
};

export function Controls() {
  const { toast } = useToast();
  const [form, setForm] = useState<AppControls>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('app_controls')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setForm(data as AppControls);
        setLoading(false);
      });
  }, []);

  function toggle(field: keyof Pick<AppControls, 'support_button_enabled' | 'footer_icons_enabled' | 'theme_switcher_enabled' | 'developer_credit_enabled' | 'floating_channel_enabled'>) {
    setForm((prev) => ({ ...prev, [field]: !prev[field] }));
  }

  async function save() {
    setSaving(true);
    const { error } = await supabase
      .from('app_controls')
      .update({ ...form, updated_at: new Date().toISOString() })
      .eq('id', 1);
    setSaving(false);
    if (error) return toast('Failed to save controls.', 'error');
    toast('Controls saved successfully.', 'success');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="hps-spin h-8 w-8 text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="hps-fade-up space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10">
          <SlidersHorizontal size={20} className="text-cyan-400" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <span className="text-cyan-400">Controls</span>
          </h2>
          <p className="text-sm text-slate-400">Manage site-wide UI toggles and display settings.</p>
        </div>
      </div>

      {/* Support Button */}
      <Section title="Support Button" description="Controls the floating support button visible to users.">
        <ToggleRow
          label="Enable Support Button"
          description="Show or hide the floating customer support button on the user panel."
          enabled={form.support_button_enabled}
          onToggle={() => toggle('support_button_enabled')}
        />
      </Section>

      {/* Developer Credit */}
      <Section title="Developer Credit" description="Developer credit shown in the store footer.">
        <ToggleRow
          label="Show Developer Credit"
          description="Display the developer credit link at the bottom of the user panel."
          enabled={form.developer_credit_enabled}
          onToggle={() => toggle('developer_credit_enabled')}
        />
        <div className={`mt-4 space-y-4 transition-opacity ${form.developer_credit_enabled ? 'opacity-100' : 'pointer-events-none opacity-40'}`}>
          <Field label="Credit Text (locked)">
            <input
              value={form.developer_credit_text}
              readOnly
              className="hps-input cursor-not-allowed opacity-70"
              title="This text is locked and cannot be edited."
            />
          </Field>
          <Field label="Credit URL">
            <input
              value={form.developer_credit_url}
              onChange={(e) => setForm((p) => ({ ...p, developer_credit_url: e.target.value }))}
              className="hps-input"
              placeholder="https://..."
            />
          </Field>
        </div>
      </Section>

      {/* Footer Social Icons */}
      <Section title="Footer Social Icons" description="Controls the social media icon row in the user panel footer.">
        <ToggleRow
          label="Show Footer Social Icons"
          description="Display or hide the social media icons at the bottom of the user panel."
          enabled={form.footer_icons_enabled}
          onToggle={() => toggle('footer_icons_enabled')}
        />
      </Section>

      {/* Floating Channel Button */}
      <Section title="Floating Channel Button" description="Controls the floating Telegram channel button (bottom-right).">
        <ToggleRow
          label="Enable Floating Channel Button"
          description="Show or hide the floating Telegram channel button on the user panel."
          enabled={form.floating_channel_enabled}
          onToggle={() => toggle('floating_channel_enabled')}
        />
      </Section>

      {/* Theme Switcher */}
      <Section title="Theme Switcher" description="Controls the theme toggle button in the user panel navbar.">
        <ToggleRow
          label="Enable Theme Switcher"
          description="Allow users to switch between color themes. When disabled, the theme button is hidden from users."
          enabled={form.theme_switcher_enabled}
          onToggle={() => toggle('theme_switcher_enabled')}
        />
      </Section>

      {/* Save */}
      <button
        onClick={save}
        disabled={saving}
        className="hps-btn-primary w-full sm:w-auto"
      >
        {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <Save size={18} />}
        Save All Controls
      </button>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="hps-card p-6">
      <div className="mb-4 border-b border-slate-700/60 pb-3">
        <h3 className="font-display text-base font-bold text-white">{title}</h3>
        <p className="mt-0.5 text-xs text-slate-400">{description}</p>
      </div>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  enabled,
  onToggle,
}: {
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">{label}</p>
        <p className="mt-0.5 text-xs text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${enabled ? 'bg-cyan-400' : 'bg-slate-700'}`}
        aria-label={enabled ? 'Disable' : 'Enable'}
      >
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0.5'}`}
        />
      </button>
      <span className="flex items-center gap-1 text-xs font-semibold">
        {enabled ? (
          <ToggleRight size={16} className="text-cyan-400" />
        ) : (
          <ToggleLeft size={16} className="text-slate-500" />
        )}
        <span className={enabled ? 'text-cyan-400' : 'text-slate-500'}>{enabled ? 'On' : 'Off'}</span>
      </span>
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
