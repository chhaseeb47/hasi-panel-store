// ============================================================
// HASI PANEL STORE — Shared TypeScript types
// Mirrors the Supabase schema (tables + RPC shapes).
// ============================================================

export type PoolType =
  | '1_day'
  | '3_days'
  | '7_days'
  | '15_days'
  | '30_days';

/** A pricing plan attached to a panel card. */
export interface Plan {
  key: string; // pool identifier, e.g. "30_days"
  label: string; // display label, e.g. "30 Days Key"
  price: number; // price in INR
}

/** panels row — a product card shown in the store. */
export interface Panel {
  id: string;
  name: string;
  description: string | null;
  telegram: string | null;
  video: string | null;
  link: string | null; // download / update file URL
  status: 'active' | 'inactive';
  plans: Plan[];
  created_at: string;
  updated_at: string;
}

/** keys_pool row — a single license key awaiting delivery. */
export interface KeyPoolItem {
  id: string;
  panel_id: string;
  pool_type: string;
  key_value: string;
  is_used: boolean;
  created_at: string;
}

/** purchases row — a delivered key / order history entry. */
export interface Purchase {
  id: string;
  user_id: string;
  panel_id: string | null;
  panel_name: string | null;
  plan: string | null;
  label: string | null;
  price: number;
  key_value: string | null;
  link: string | null;
  created_at: string;
  duration_days: number | null;
  expiry_date: string | null;
  hidden_from_user: boolean;
}

/** payments row — manual add-funds request. */
export interface Payment {
  id: string;
  user_id: string;
  email: string | null;
  amount: number;
  utr: string | null;
  phone: string | null;
  payment_method: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

/** promotions row — promotional banner with full ad fields. */
export interface Promotion {
  id: string;
  title: string | null;
  description: string | null;
  image: string | null;
  link: string | null;
  button_text: string | null;
  button_link: string | null;
  start_date: string | null;
  end_date: string | null;
  status: boolean;
  created_at: string;
}

/** support_links row (single row, id=1) — customer support socials. */
export interface SupportLinks {
  id: number;
  telegram_login: string | null;
  telegram_dashboard: string | null;
  telegram_channel_floating: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
}

/** payment_settings row (single row, id=1) — UPI/QR + gateway key + visibility. */
export interface PaymentSettings {
  id: number;
  upi_id: string | null;
  qr_image: string | null;
  gateway_api_key: string | null;
  gateway_visible: boolean;
}

/** profiles row — user balance + main-admin flag. */
export interface Profile {
  id: string;
  email: string | null;
  whatsapp_number: string | null;
  balance: number;
  is_admin: boolean;
  created_at: string;
  user_id_seq: number;
  avatar_url: string | null;
}

/** secondary_admins row — delegated admin with permissions + expiry. */
export interface SecondaryAdmin {
  id: string;
  auth_uid: string;
  username: string;
  expiry_date: string;
  status: 'active' | 'inactive';
  permissions: Record<string, string>;
  created_at: string;
}

/** Shape returned by the complete_purchase RPC. */
export interface PurchaseResult {
  status: 'ok' | 'out_of_stock' | 'insufficient' | 'error';
  key?: string;
  purchase_id?: string;
  message?: string;
}

/** Shape returned by admin_update_balance RPC. */
export interface BalanceUpdateResult {
  status: 'ok' | 'error';
  message?: string;
}

/** app_controls row (single row, id=1) — site-wide UI feature flags. */
export interface AppControlsRow {
  id: number;
  support_button_enabled: boolean;
  footer_icons_enabled: boolean;
  theme_switcher_enabled: boolean;
  developer_credit_enabled: boolean;
  developer_credit_text: string;
  developer_credit_url: string;
  floating_channel_enabled: boolean;
  updated_at: string;
}

/** site_branding row (single row, id=1) — website branding config. */
export interface SiteBrandingRow {
  id: number;
  site_name: string;
  site_title: string;
  site_description: string;
  favicon_url: string | null;
  logo_url: string | null;
  og_image_url: string | null;
  updated_at: string;
}

/** sitemaps row (single row, id=1) — generated sitemap. */
export interface SitemapRow {
  id: number;
  domain: string | null;
  xml_content: string;
  generated_at: string;
}

/** live_chat row (single row, id=1) — admin-pasted chat widget snippet. */
export interface LiveChatConfig {
  id: number;
  embed_code: string | null;
  enabled: boolean;
  updated_at: string;
}

/** payment_methods row — admin-configured payment method. */
export interface PaymentMethod {
  id: string;
  name: string;
  logo: string | null;
  account_number: string | null;
  account_holder: string | null;
  description: string | null;
  qr_image: string | null;
  sort_order: number;
  status: string;
  created_at: string;
}
