import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

// ============================================================
// Modal — reusable overlay dialog used by checkout, success,
// confirm prompts, and admin forms.
// Centered with dark blurred backdrop, body scroll locked,
// sticky header, and scrollable content area for tall forms.
//
// Layout strategy:
//   - Backdrop is itself overflow-y-auto so on small screens
//     the modal card scrolls within the viewport from the top.
//   - On larger screens the card centres vertically via
//     my-auto.
//   - The card inner content area (below the sticky header)
//     scrolls independently so the header stays visible.
// ============================================================

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidth?: string;
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-md' }: ModalProps) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  return (
    /* Backdrop — flex column so the card can my-auto centre on big screens,
       overflow-y-auto so the whole card is reachable on short screens.      */
    <div
      className="hps-modal-backdrop fixed inset-0 z-[2000] flex flex-col overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className={`hps-card hps-modal-pop my-auto flex w-full flex-col shadow-2xl ${maxWidth} mx-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky header */}
        {title && (
          <div className="flex shrink-0 items-center justify-between border-b border-slate-700/50 px-6 py-4">
            <h3 className="font-display text-lg font-bold text-slate-100">{title}</h3>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>
        )}
        {/* Scrollable body — on tall forms this scrolls independently
            while the header stays pinned above it.                     */}
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
