import { type ReactNode } from 'react';

// ============================================================
// EmptyState — friendly placeholder for empty lists / errors.
// ============================================================

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  subtitle?: string;
}

export function EmptyState({ icon, title, subtitle }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800/60 text-slate-500">
        {icon}
      </div>
      <p className="font-display text-base font-bold text-slate-300">{title}</p>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}
