import { formatMoney, formatUSD, formatINR } from '@/lib/utils';

// ============================================================
// Money — displays a PKR amount with USD and INR equivalents
// in a smaller font beside it.
// ============================================================

interface MoneyProps {
  amount: number;
  className?: string;
  /** Override the text size of the main PKR amount. */
  size?: 'sm' | 'base' | 'lg' | 'xl';
}

const sizeMap: Record<string, string> = {
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
};

export function Money({ amount, className = '', size = 'base' }: MoneyProps) {
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-1.5 ${className}`}>
      <span className={`font-bold text-emerald-400 ${sizeMap[size]}`}>
        {formatMoney(amount)}
      </span>
      <span className="text-[11px] font-medium text-slate-500">
        ({formatUSD(amount)} · {formatINR(amount)})
      </span>
    </span>
  );
}
