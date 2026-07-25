import { useEffect, useState } from 'react';
import { getRemainingTime, type RemainingTime } from '@/lib/utils';

// ============================================================
// useRemainingTime — live countdown hook.
// Recalculates remaining time every second and re-renders.
// Pass an expiry ISO string. Returns the current RemainingTime.
// ============================================================

export function useRemainingTime(expiryDate: string | null | undefined): RemainingTime {
  const [remaining, setRemaining] = useState<RemainingTime>(() =>
    getRemainingTime(expiryDate),
  );

  useEffect(() => {
    setRemaining(getRemainingTime(expiryDate));
    if (!expiryDate) return;
    const id = setInterval(() => {
      setRemaining(getRemainingTime(expiryDate));
    }, 1000);
    return () => clearInterval(id);
  }, [expiryDate]);

  return remaining;
}
