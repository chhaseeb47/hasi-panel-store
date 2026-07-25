import { useRef, useState, useEffect } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';

// ============================================================
// Avatar — displays a user's profile picture with fallback
// to a colored initial circle. When `editable` is true, shows
// an upload button that validates file size (1MB max) and
// format (JPG/JPEG/PNG/WEBP), uploads to Supabase Storage,
// shows progress, and updates the profile row.
// ============================================================

interface AvatarProps {
  url: string | null | undefined;
  email: string;
  uid: string;
  size?: 'sm' | 'md' | 'lg';
  editable?: boolean;
  onUpdated?: (url: string) => void;
}

const SIZES: Record<string, { px: string; text: string; icon: number }> = {
  sm: { px: 'h-9 w-9', text: 'text-sm', icon: 14 },
  md: { px: 'h-12 w-12', text: 'text-base', icon: 16 },
  lg: { px: 'h-16 w-16', text: 'text-xl', icon: 20 },
};

const MAX_BYTES = 1_000_000;
const ALLOWED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function Avatar({ url, email, uid, size = 'md', editable = false, onUpdated }: AvatarProps) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [localUrl, setLocalUrl] = useState<string | null>(null);

  const dim = SIZES[size];
  const initial = (email || '?')[0]?.toUpperCase() || '?';

  // Keep localUrl synced with the prop. When the parent
  // refreshes the profile, the URL may have a new cache-bust
  // token — we pick it up here so the image updates.
  useEffect(() => {
    setLocalUrl(url ?? null);
  }, [url]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (file.size > MAX_BYTES) {
      toast('File too large. Maximum 1 MB.', 'error');
      return;
    }
    if (!ALLOWED.includes(file.type) && !file.name.match(/\.(jpe?g|png|webp)$/i)) {
      toast('Only JPG, JPEG, PNG, WEBP are allowed.', 'error');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `${uid}/avatar.${ext}`;

      // Delete old avatar if exists (try common extensions)
      for (const oldExt of ['jpg', 'jpeg', 'png', 'webp']) {
        await supabase.storage.from('avatars').remove([`${uid}/avatar.${oldExt}`]);
      }

      // Upload new
      const { error: upErr } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type });

      if (upErr) throw upErr;

      // Get public URL
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
      const publicUrl = `${pub.publicUrl}?t=${Date.now()}`;

      // Update profile
      const { error: profErr } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', uid);

      if (profErr) throw profErr;

      setLocalUrl(publicUrl);
      setProgress(100);
      toast('Profile picture updated.', 'success');
      onUpdated?.(publicUrl);
    } catch {
      toast('Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  return (
    <div className="relative inline-block">
      <div
        className={`${dim.px} flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 font-display ${dim.text} font-extrabold text-slate-950`}
      >
        {localUrl ? (
          <img src={localUrl} alt="Avatar" className="h-full w-full object-cover" />
        ) : (
          initial
        )}
      </div>

      {editable && (
        <>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-slate-900 text-cyan-400 transition-colors hover:bg-cyan-400 hover:text-slate-900"
            style={{ borderColor: 'var(--hps-surface)' }}
            aria-label="Upload profile picture"
          >
            {uploading ? <Loader2 size={12} className="hps-spin" /> : <Camera size={dim.icon} />}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            className="hidden"
          />
          {uploading && progress > 0 && (
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-cyan-400">
              {progress}%
            </div>
          )}
        </>
      )}
    </div>
  );
}
