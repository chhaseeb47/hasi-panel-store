import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

// ============================================================
// Drawer — full-height right-side sliding panel.
// Responsive widths:
//   mobile  (<640px)  → 100% width
//   tablet  (640–1023) → 88% width
//   desktop (1024+)   → 62% width
// Sticky header + sticky footer, scrollable body only.
// ============================================================

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Drawer({ open, onClose, title, children, footer }: DrawerProps) {
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex justify-end">
      {/* Backdrop */}
      <div
        className="hps-drawer-backdrop absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer panel — full height, full width on mobile */}
      <div
        className="hps-drawer-panel relative flex h-full w-full flex-col sm:w-[88%] lg:w-[62%]"
        style={{
          background: 'var(--hps-surface)',
          boxShadow: '-8px 0 48px rgba(0,0,0,0.5)',
        }}
      >
        {/* Sticky header */}
        <div
          className="flex shrink-0 items-center justify-between px-5 py-3.5"
          style={{ borderBottom: '1px solid var(--hps-border)' }}
        >
          <h3 className="font-display text-base font-bold" style={{ color: 'var(--hps-text)' }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
            style={{ color: 'var(--hps-text-muted)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--hps-surface-2)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {/* Sticky footer */}
        {footer && (
          <div
            className="shrink-0 px-5 py-3.5"
            style={{ borderTop: '1px solid var(--hps-border)' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
