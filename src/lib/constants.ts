import type { PoolType } from './types';

// ============================================================
// HASI PANEL STORE — App-wide constants
// ============================================================

/** Store brand name. */
export const STORE_NAME = 'HASI PANEL STORE';
/** Default browser tab / share title. */
export const STORE_TITLE = 'HASI PANEL STORE — Premium Panel Keys';
/** Default share description. */
export const STORE_DESCRIPTION =
  'Buy premium panel license keys instantly. Secure checkout, instant delivery, 24/7 customer support.';
/** Developer credit shown in the footer / auth screens (locked, not editable). */
export const DEVELOPER_NAME = 'Haseeb Rashid';

/** Currency symbol used across the store (PKR). */
export const CURRENCY = '₨';

/** Approximate conversion rates from PKR to USD and INR. */
export const USD_RATE = 0.0036;
export const INR_RATE = 0.31;

/**
 * Validity pools a panel can stock keys against.
 * Each plan on a panel card maps its `key` to one of these pools.
 */
export const POOL_TYPES: PoolType[] = [
  '1_day',
  '3_days',
  '7_days',
  '15_days',
  '30_days',
];

/** Human-readable labels for each validity pool. */
export const POOL_LABELS: Record<PoolType, string> = {
  '1_day': '1 Day',
  '3_days': '3 Days',
  '7_days': '7 Days',
  '15_days': '15 Days',
  '30_days': '30 Days',
};

/**
 * Admin feature permission keys.
 * Stored in secondary_admins.permissions as { feature: 'true' | 'false' }.
 * Used by the admin_or_sec(feature) RLS helper.
 */
export const ADMIN_FEATURES: { key: string; label: string; description: string }[] = [
  { key: 'dashboard', label: 'Dashboard', description: 'View admin dashboard & stats' },
  { key: 'panels', label: 'Manage Panels', description: 'Create / edit / delete store panels' },
  { key: 'manage-keys', label: 'Manage Keys', description: 'Add / delete keys in the stock pool' },
  { key: 'key-delivery', label: 'Key Delivery', description: 'View all delivered orders' },
  { key: 'promotions', label: 'Promotions', description: 'Manage promotional banners' },
  { key: 'payments', label: 'Payments', description: 'Approve / reject add-funds requests' },
  { key: 'users', label: 'Users', description: 'View users & update balances' },
  { key: 'tg-config', label: 'Support Channels', description: 'Edit customer support social links' },
  { key: 'settings', label: 'Settings', description: 'Edit payment UPI / QR / gateway key' },
  { key: 'payment-methods', label: 'Payment Methods', description: 'Manage EasyPaisa, JazzCash, SadaPay, Binance' },
  { key: 'live-chat', label: 'Live Chat', description: 'Manage the live chat widget shown on the user panel' },
];

/** Developer WhatsApp channel link. */
export const DEVELOPER_LINK = 'https://whatsapp.com/channel/0029VaxTIEH1CYoSV4sZmq37';

/** Default permission map (all off) for a new secondary admin. */
export function defaultPermissions(): Record<string, string> {
  const map: Record<string, string> = {};
  ADMIN_FEATURES.forEach((f) => (map[f.key] = 'false'));
  return map;
}

/** Supported payment method names (for quick-add in admin). */
export const PAYMENT_METHOD_NAMES = ['EasyPaisa', 'JazzCash', 'SadaPay', 'Binance'];

/**
 * Maps a plan label string to a validity pool by scanning for day counts.
 * Falls back to the plan's own key if no number is found.
 */
export function poolFromLabel(label: string, fallback: string): string {
  const l = label.toLowerCase();
  const hasDay = l.includes('day') || l.includes('key');
  if (l.includes('30') && hasDay) return '30_days';
  if (l.includes('15') && hasDay) return '15_days';
  if (l.includes('7') && hasDay) return '7_days';
  if (l.includes('3') && hasDay) return '3_days';
  if (l.includes('1') && hasDay) return '1_day';
  return fallback;
}
