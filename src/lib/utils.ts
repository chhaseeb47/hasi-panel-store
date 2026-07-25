// ============================================================
// HASI PANEL STORE — UI helper utilities
// ============================================================

import { CURRENCY, USD_RATE, INR_RATE } from './constants';

/** Format a number as PKR currency with 2 decimals. */
export function formatMoney(amount: number): string {
  return `${CURRENCY}${Number(amount || 0).toFixed(2)}`;
}

/** Format the USD equivalent of a PKR amount (2 decimals). */
export function formatUSD(amount: number): string {
  return `${(Number(amount || 0) * USD_RATE).toFixed(2)}`;
}

/** Format the INR equivalent of a PKR amount (2 decimals). */
export function formatINR(amount: number): string {
  return `₹${(Number(amount || 0) * INR_RATE).toFixed(2)}`;
}

/** Copy text to clipboard with a graceful fallback. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

/**
 * Build an embeddable <iframe> URL for a panel preview video.
 * Supports YouTube (watch/shorts), Vimeo, and direct mp4/webm links.
 * Returns null when no embeddable source can be derived.
 */
export function getVideoEmbedUrl(url: string | null | undefined): {
  type: 'iframe' | 'video' | null;
  src: string;
} {
  if (!url || !url.trim()) return { type: null, src: '' };
  const v = url.trim();

  // YouTube watch / youtu.be
  if (v.includes('youtube.com/watch') || v.includes('youtu.be/')) {
    let id = '';
    if (v.includes('youtu.be/')) id = v.split('youtu.be/')[1]?.split(/[?&]/)[0] || '';
    else id = v.split('v=')[1]?.split('&')[0] || '';
    if (id)
      return {
        type: 'iframe',
        src: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&rel=0&controls=0&disablekb=1&loop=1&playlist=${id}`,
      };
  }
  // YouTube Shorts
  if (v.includes('youtube.com/shorts/')) {
    const id = v.split('/shorts/')[1]?.split(/[?&]/)[0] || '';
    if (id)
      return {
        type: 'iframe',
        src: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&rel=0&controls=0&disablekb=1&loop=1&playlist=${id}`,
      };
  }
  // Vimeo
  if (v.includes('vimeo.com/')) {
    const id = v.split('vimeo.com/')[1]?.split(/[?&]/)[0] || '';
    if (id)
      return {
        type: 'iframe',
        src: `https://player.vimeo.com/video/${id}?autoplay=1&muted=1&controls=0&loop=1`,
      };
  }
  // Direct video file
  if (/\.(mp4|webm|ogg|mov)$/i.test(v)) {
    return { type: 'video', src: v };
  }
  return { type: null, src: '' };
}

/** Format an ISO date string into a readable locale date. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

/** Format an ISO date string into date + time. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

/** Derive the synthetic auth email for a secondary-admin username. */
export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@hasi-panel-store.local`;
}

/** Format an ISO date string into a readable locale date + time. */
export function formatDateTimeFull(iso: string | null | undefined): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

/** Remaining-time result used by the live countdown system. */
export interface RemainingTime {
  days: number;
  hours: number;
  minutes: number;
  expired: boolean;
  label: string;
}

/**
 * Calculate the remaining time from now until an expiry date.
 * Returns days, hours, minutes, an expired flag, and a display label.
 * Examples: "6 Days 12 Hours", "2 Days 5 Hours", "15 Hours", "Expired"
 */
export function getRemainingTime(expiryDate: string | null | undefined): RemainingTime {
  if (!expiryDate) {
    return { days: 0, hours: 0, minutes: 0, expired: true, label: 'No expiry' };
  }
  const now = Date.now();
  const expiry = new Date(expiryDate).getTime();
  const diff = expiry - now;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, expired: true, label: 'Expired' };
  }
  const totalMinutes = Math.floor(diff / 60000);
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;
  let label: string;
  if (days > 0) {
    label = `${days} Day${days !== 1 ? 's' : ''} ${hours} Hour${hours !== 1 ? 's' : ''}`;
  } else if (hours > 0) {
    label = `${hours} Hour${hours !== 1 ? 's' : ''}`;
  } else {
    label = `${minutes} Min${minutes !== 1 ? 's' : ''}`;
  }
  return { days, hours, minutes, expired: false, label };
}

/** Parse a duration from a pool type string (e.g. "30_days" -> 30). */
export function durationFromPool(pool: string): number {
  const m = pool.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 30;
}
