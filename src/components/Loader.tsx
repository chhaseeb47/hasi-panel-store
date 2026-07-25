import { Loader2 } from 'lucide-react';

// ============================================================
// Fullscreen loader — shown during initial auth bootstrap.
// ============================================================

export function FullscreenLoader({ label }: { label: string }) {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md">
      <div className="relative">
        <div className="hps-spin h-12 w-12 rounded-full border-4 border-cyan-500/20 border-t-cyan-400" />
      </div>
      <p className="mt-5 font-display text-sm font-bold uppercase tracking-widest text-cyan-300">
        {label}
      </p>
    </div>
  );
}

/** Inline spinner used inside buttons / loading states. */
export function Spinner({ size = 18 }: { size?: number }) {
  return <Loader2 size={size} className="hps-spin shrink-0" />;
}
