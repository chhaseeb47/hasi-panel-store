import { useEffect, useState } from 'react';
import { FileCode, Loader2, Download, RefreshCw, Check, Globe } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { SitemapRow } from '@/lib/types';

// ============================================================
// SitemapGenerator — admin page to generate, preview, and
// download a sitemap.xml for the entered domain. The latest
// generated sitemap is stored in the sitemaps table.
// ============================================================

const STATIC_PATHS = ['/', '/#admin'];
const FREQUENCIES: { path: string; changefreq: string; priority: string }[] = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/#admin', changefreq: 'monthly', priority: '0.3' },
];

export function SitemapGenerator() {
  const { toast } = useToast();
  const [domain, setDomain] = useState('');
  const [xml, setXml] = useState('');
  const [generatedAt, setGeneratedAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('sitemaps')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        const row = data as SitemapRow | null;
        if (row) {
          setDomain(row.domain || '');
          setXml(row.xml_content || '');
          if (row.generated_at) setGeneratedAt(row.generated_at);
        }
        setLoading(false);
      });
  }, []);

  function normalizeDomain(d: string): string {
    let v = d.trim();
    if (!v) return '';
    if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
    return v.replace(/\/+$/, '');
  }

  function buildSitemap(base: string): string {
    const today = new Date().toISOString().split('T')[0];
    const urls = FREQUENCIES.map((u) => `  <url>\n    <loc>${base}${u.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
  }

  async function generate() {
    const base = normalizeDomain(domain);
    if (!base) return toast('Enter your website domain first.', 'error');
    setGenerating(true);
    const content = buildSitemap(base);
    setXml(content);
    setGeneratedAt(new Date().toISOString());
    setGenerating(false);
    toast('Sitemap generated. Click "Save & Download" to store and download it.', 'success');
  }

  async function saveAndDownload() {
    if (!xml) return toast('Generate the sitemap first.', 'error');
    setSaving(true);
    const { error } = await supabase
      .from('sitemaps')
      .upsert({ id: 1, domain: normalizeDomain(domain), xml_content: xml, generated_at: new Date().toISOString() })
      .eq('id', 1);
    setSaving(false);
    if (error) return toast('Failed to save sitemap: ' + error.message, 'error');
    download();
    toast('Sitemap saved and downloaded.', 'success');
  }

  function download() {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
          <FileCode size={20} className="text-cyan-400" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Sitemap <span className="text-cyan-400">Generator</span>
          </h2>
          <p className="text-sm text-slate-400">Generate a complete sitemap.xml for your website. Download it and upload it to your hosting root.</p>
        </div>
      </div>

      {/* Domain input + generate */}
      <div className="hps-card space-y-4 p-6">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-cyan-300">Website Domain</span>
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
            <input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="hps-input pl-11"
              placeholder="https://yourwebsite.com"
            />
          </div>
        </label>
        <button onClick={generate} disabled={generating} className="hps-btn-primary">
          {generating ? <Loader2 className="hps-spin h-5 w-5" /> : <RefreshCw size={18} />} Generate Sitemap
        </button>
      </div>

      {/* Preview */}
      {xml && (
        <div className="hps-card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Preview</h3>
            {generatedAt && (
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <Check size={13} /> Generated {new Date(generatedAt).toLocaleString()}
              </span>
            )}
          </div>
          <pre className="max-h-80 overflow-auto rounded-xl border border-slate-700 bg-slate-950/60 p-4 text-xs leading-relaxed text-slate-300">
{xml}
          </pre>
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={saveAndDownload} disabled={saving} className="hps-btn-primary">
              {saving ? <Loader2 className="hps-spin h-5 w-5" /> : <SaveIcon />} Save & Download
            </button>
            <button onClick={download} className="hps-btn-outline">
              <Download size={16} /> Download Only
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Includes {STATIC_PATHS.length} static pages. Place the downloaded sitemap.xml in your website's root folder for search engines.
          </p>
        </div>
      )}
    </div>
  );
}

function SaveIcon() {
  return <Download size={18} />;
}
