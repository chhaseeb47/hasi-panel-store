import { useEffect, useRef, useState } from 'react';
import { Save, Loader2, Palette, Upload, Globe, ImageIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { useSiteBranding } from '@/hooks/useSiteBranding';
import { STORE_NAME, STORE_TITLE, STORE_DESCRIPTION } from '@/lib/constants';
import type { SiteBranding } from '@/hooks/useSiteBranding';

// ============================================================
// WebsiteBranding — admin page to change site name, title,
// favicon, and logo. Saved values apply live across the site
// via useSiteBranding.
// ============================================================

export function WebsiteBranding() {
  const { toast } = useToast();
  const { branding, setBranding } = useSiteBranding();
  const [form, setForm] = useState<SiteBranding>(branding);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'favicon' | 'logo' | 'og' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const ogRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(branding);
  }, [branding]);

  async function upload(target: 'favicon' | 'logo' | 'og', file: File) {
    if (file.size > 1_000_000) return toast('Image too large. Maximum 1 MB.', 'error');
    if (!file.type.match(/^image\/(png|jpe?g|webp|svg\+xml|gif|x-icon)$/i))
      return toast('Only PNG, JPG, WEBP, SVG, ICO allowed.', 'error');
    setUploading(target);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `branding/${target}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('payment-logos').upload(path, file, { upsert: true });
    if (error) {
      setUploading(null);
      return toast('Upload failed: ' + error.message, 'error');
    }
    const { data: pub } = supabase.storage.from('payment-logos').getPublicUrl(path);
    const url = `${pub.publicUrl}?t=${Date.now()}`;
    setUploading(null);
    setForm((p) => ({ ...p, [`${target}_url`]: url }));
    setBranding((p) => ({ ...p, [`${target}_url`]: url }));
    toast('Image uploaded. Click Save to persist.', 'success');
  }

  async function save() {
    if (!form.site_name.trim()) return toast('Website name is required.', 'error');
    if (!form.site_title.trim()) return toast('Website title is required.', 'error');
    setSaving(true);
    const { error } = await supabase
      .from('site_branding')
      .update({
        site_name: form.site_name.trim(),
        site_title: form.site_title.trim(),
        site_description: form.site_description.trim(),
        favicon_url: form.favicon_url,
        logo_url: form.logo_url,
        og_image_url: form.og_image_url,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    setSaving(false);
    if (error) return toast('Failed to save branding.', 'error');
    setBranding(form);
    toast('Branding saved. It is now live across the website.', 'success');
  }

  function reset() {
    if (!confirm('Reset branding to defaults?')) return;
    setForm({
      site_name: STORE_NAME,
      site_title: STORE_TITLE,
      site_description: STORE_DESCRIPTION,
      favicon_url: null,
      logo_url: null,
      og_image_url: null,
    });
  }

  return (
    <div className="hps-fade-up space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10">
          <Palette size={20} className="text-cyan-400" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Website <span className="text-cyan-400">Branding</span>
          </h2>
          <p className="text-sm text-slate-400">
            Change your website name, title, favicon and logo. Changes apply instantly across the entire site.
          </p>
        </div>
      </div>

      {/* Text fields */}
      <div className="hps-card space-y-4 p-6">
        <Field label="Website Name" hint="Shown in the header, navbar, and auth screens.">
          <input value={form.site_name} onChange={(e) => setForm((p) => ({ ...p, site_name: e.target.value }))} className="hps-input" />
        </Field>
        <Field label="Website Title" hint="Shown in the browser tab and share previews.">
          <input value={form.site_title} onChange={(e) => setForm((p) => ({ ...p, site_title: e.target.value }))} className="hps-input" />
        </Field>
        <Field label="Website Description" hint="Used for SEO and social share previews.">
          <textarea
            value={form.site_description}
            onChange={(e) => setForm((p) => ({ ...p, site_description: e.target.value }))}
            className="hps-input min-h-[72px] resize-y"
          />
        </Field>
      </div>

      {/* Images */}
      <div className="grid gap-4 sm:grid-cols-3">
        <ImageCard
          title="Favicon"
          hint="Browser tab icon"
          url={form.favicon_url}
          uploading={uploading === 'favicon'}
          inputRef={fileRef}
          onPick={(f) => upload('favicon', f)}
          onClear={() => setForm((p) => ({ ...p, favicon_url: null }))}
        />
        <ImageCard
          title="Logo"
          hint="Header / auth screen logo"
          url={form.logo_url}
          uploading={uploading === 'logo'}
          inputRef={logoRef}
          onPick={(f) => upload('logo', f)}
          onClear={() => setForm((p) => ({ ...p, logo_url: null }))}
        />
        <ImageCard
          title="Share Preview Image"
          hint="og:image for social shares"
          url={form.og_image_url}
          uploading={uploading === 'og'}
          inputRef={ogRef}
          onPick={(f) => upload('og', f)}
          onClear={() => setForm((p) => ({ ...p, og_image_url: null }))}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={save} disabled={saving} className="hps-btn-primary">
          {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <Save size={18} />} Save Branding
        </button>
        <button onClick={reset} className="hps-btn-outline">
          <Globe size={16} /> Reset to Defaults
        </button>
      </div>
    </div>
  );
}

function ImageCard({
  title,
  hint,
  url,
  uploading,
  inputRef,
  onPick,
  onClear,
}: {
  title: string;
  hint: string;
  url: string | null;
  uploading: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onPick: (f: File) => void;
  onClear: () => void;
}) {
  return (
    <div className="hps-card flex flex-col p-5">
      <div className="mb-3 flex items-center gap-2">
        <ImageIcon size={16} className="text-cyan-400" />
        <h3 className="font-display text-sm font-bold text-white">{title}</h3>
      </div>
      <p className="mb-3 text-xs text-slate-400">{hint}</p>
      <div className="mb-3 flex h-24 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-950/40">
        {url ? <img src={url} alt={title} className="h-full w-full object-contain p-2" /> : <ImageIcon size={28} className="text-slate-600" />}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/x-icon"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = '';
        }}
        className="hidden"
      />
      <div className="flex gap-2">
        <button onClick={() => inputRef.current?.click()} disabled={uploading} className="hps-btn-outline flex-1 !py-2 text-xs">
          {uploading ? <Loader2 className="hps-spin h-4 w-4" /> : <Upload size={13} />} Upload
        </button>
        {url && (
          <button onClick={onClear} className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs text-rose-300 hover:bg-rose-500/20">
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}
