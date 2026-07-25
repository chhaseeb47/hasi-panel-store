import { Clock, AlertTriangle } from 'lucide-react';
import { useRemainingTime } from '@/hooks/useRemainingTime';

// ============================================================
// RemainingTimeBadge — live countdown display.
// Shows remaining time with a clock icon, or "Expired" state.
// Used in admin delivery history, user dashboard, my keys, etc.
// ============================================================

interface Props {
  expiryDate: string | null | undefined;
  size?: 'sm' | 'md';
}

export function RemainingTimeBadge({ expiryDate, size = 'sm' }: Props) {
  const remaining = useRemainingTime(expiryDate);
  const textSize = size === 'sm' ? 'text-[11px]' : 'text-xs';
  const iconSize = size === 'sm' ? 12 : 14;

  if (remaining.expired) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-bold uppercase ${textSize} text-rose-400`}
      >
        <AlertTriangle size={iconSize} /> Expired
      </span>
    );
  }

  const isUrgent = remaining.days === 0 && remaining.hours < 12;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-bold ${textSize} ${
        isUrgent
          ? 'border-amber-400/30 bg-amber-400/10 text-amber-400'
          : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-400'
      }`}
    >
      <Clock size={iconSize} /> {remaining.label}
    </span>
  );
}
