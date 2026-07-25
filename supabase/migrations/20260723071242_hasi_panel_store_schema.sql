/*
# HASI PANEL STORE - Core Database Schema

## Overview
Creates the full data model for a license-key store with a user panel and an
admin panel. Users browse panels, top up their balance, and buy keys that are
instantly delivered from a key pool. Admins manage panels, key stock, payments,
promotions, support links, download links, users, and secondary admin accounts
(with per-feature permissions and expiry dates).

## New Tables
1. `profiles` — mirrors auth.users; stores balance and main-admin flag.
   - id (uuid, PK, refs auth.users), email (text), balance (numeric, default 0),
     is_admin (boolean, default false), created_at (timestamptz).
2. `panels` — products/cards shown in the store.
   - id, name, description, telegram, video, link (download URL), status
     (active/inactive), plans (jsonb array of {label, price, targetPool}),
     created_at, updated_at.
3. `keys_pool` — stock of license keys per panel and validity pool.
   - id, panel_id (refs panels, cascade), pool_type (1_day/3_days/7_days/
     15_days/30_days), key_value (text), is_used (boolean), created_at.
4. `purchases` — delivered keys / order history.
   - id, user_id, panel_id, panel_name, plan, label, price, key_value, link,
     created_at.
5. `payments` — manual add-funds requests (UPI/QR with UTR).
   - id, user_id, email, amount, utr, phone, status (pending/approved/rejected),
     created_at.
6. `promotions` — promotional banners.
   - id, title, image, link, status (boolean), created_at.
7. `support_links` — single-row config of customer support social links.
   - id (int, locked to 1), telegram_login, telegram_dashboard,
     telegram_channel_floating, whatsapp, instagram, facebook, youtube.
8. `payment_settings` — single-row config of UPI/QR + gateway API key.
   - id (int, locked to 1), upi_id, qr_image, gateway_api_key.
9. `secondary_admins` — delegated admin accounts with permissions + expiry.
   - id, auth_uid (refs auth.users, cascade), username (unique), expiry_date,
     status (active/inactive), permissions (jsonb map of feature->bool),
     created_at.

## Helper Functions (SECURITY DEFINER)
- `is_main_admin()` — true if the current auth user has profiles.is_admin.
- `admin_or_sec(feature)` — true if main admin, OR an active, non-expired
  secondary admin whose permissions[feature] = 'true'. Used by RLS policies.

## Auth Trigger
- `handle_new_user()` — on auth.users insert, creates the matching profiles row
  (balance 0, is_admin false). SECURITY DEFINER so it works regardless of RLS.

## Security (RLS)
- profiles: read own / admin(sec:'users'); update admin(sec:'users') only.
- panels: authenticated read active ones; admin(sec:'panels') full CRUD.
- keys_pool: admin(sec:'manage-keys') full CRUD; not readable by regular users.
- purchases: read own / admin(sec:'key-delivery'); insert own; delete own.
- payments: read own / admin(sec:'payments'); insert own; update admin.
- promotions: read active / admin(sec:'promotions'); admin CRUD.
- support_links: public read (anon+authenticated); admin(sec:'tg-config') write.
- payment_settings: authenticated read; admin(sec:'settings') write.
- secondary_admins: main-admin-only read/insert/delete.

## Notes
- Owner columns default to auth.uid() where relevant (purchases/payments/user
  inserts) so client inserts that omit the owner still satisfy RLS.
- Single-row config tables enforce id = 1 via CHECK constraint.
- Default rows seeded for support_links and payment_settings.
*/

-- ===================== TABLES =====================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  balance numeric(12,2) NOT NULL DEFAULT 0,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.panels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  telegram text,
  video text,
  link text,
  status text NOT NULL DEFAULT 'active',
  plans jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.keys_pool (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panel_id uuid NOT NULL REFERENCES public.panels(id) ON DELETE CASCADE,
  pool_type text NOT NULL,
  key_value text NOT NULL,
  is_used boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  panel_id uuid,
  panel_name text,
  plan text,
  label text,
  price numeric(12,2) NOT NULL DEFAULT 0,
  key_value text,
  link text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  utr text,
  phone text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  image text,
  link text,
  status boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_links (
  id int PRIMARY KEY,
  telegram_login text,
  telegram_dashboard text,
  telegram_channel_floating text,
  whatsapp text,
  instagram text,
  facebook text,
  youtube text,
  CHECK (id = 1)
);

CREATE TABLE IF NOT EXISTS public.payment_settings (
  id int PRIMARY KEY,
  upi_id text,
  qr_image text,
  gateway_api_key text,
  CHECK (id = 1)
);

CREATE TABLE IF NOT EXISTS public.secondary_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_uid uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  expiry_date date NOT NULL,
  status text NOT NULL DEFAULT 'active',
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ===================== INDEXES =====================

CREATE INDEX IF NOT EXISTS idx_keys_pool_available ON public.keys_pool (panel_id, pool_type, is_used);
CREATE INDEX IF NOT EXISTS idx_purchases_user ON public.purchases (user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments (status);
CREATE INDEX IF NOT EXISTS idx_panels_status ON public.panels (status);
CREATE INDEX IF NOT EXISTS idx_secondary_admins_uid ON public.secondary_admins (auth_uid);

-- ===================== SEED DEFAULT CONFIG ROWS =====================

INSERT INTO public.support_links (id) VALUES (1)
  ON CONFLICT (id) DO NOTHING;

INSERT INTO public.payment_settings (id) VALUES (1)
  ON CONFLICT (id) DO NOTHING;

-- ===================== AUTH TRIGGER =====================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===================== HELPER FUNCTIONS =====================

CREATE OR REPLACE FUNCTION public.is_main_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid()), false);
$$;

CREATE OR REPLACE FUNCTION public.admin_or_sec(p_feature text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT public.is_main_admin()
  OR EXISTS (
    SELECT 1 FROM public.secondary_admins sa
    WHERE sa.auth_uid = auth.uid()
      AND sa.status = 'active'
      AND sa.expiry_date >= current_date
      AND (sa.permissions->>p_feature) = 'true'
  );
$$;

-- ===================== RLS ENABLE =====================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.keys_pool ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secondary_admins ENABLE ROW LEVEL SECURITY;

-- ===================== POLICIES: profiles =====================

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.admin_or_sec('users'));

DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin"
ON public.profiles FOR UPDATE
TO authenticated
USING (public.admin_or_sec('users'))
WITH CHECK (public.admin_or_sec('users'));

-- ===================== POLICIES: panels =====================

DROP POLICY IF EXISTS "panels_select" ON public.panels;
CREATE POLICY "panels_select"
ON public.panels FOR SELECT
TO authenticated
USING (status = 'active' OR public.admin_or_sec('panels'));

DROP POLICY IF EXISTS "panels_insert_admin" ON public.panels;
CREATE POLICY "panels_insert_admin"
ON public.panels FOR INSERT
TO authenticated
WITH CHECK (public.admin_or_sec('panels'));

DROP POLICY IF EXISTS "panels_update_admin" ON public.panels;
CREATE POLICY "panels_update_admin"
ON public.panels FOR UPDATE
TO authenticated
USING (public.admin_or_sec('panels'))
WITH CHECK (public.admin_or_sec('panels'));

DROP POLICY IF EXISTS "panels_delete_admin" ON public.panels;
CREATE POLICY "panels_delete_admin"
ON public.panels FOR DELETE
TO authenticated
USING (public.admin_or_sec('panels'));

-- ===================== POLICIES: keys_pool =====================

DROP POLICY IF EXISTS "keys_pool_select_admin" ON public.keys_pool;
CREATE POLICY "keys_pool_select_admin"
ON public.keys_pool FOR SELECT
TO authenticated
USING (public.admin_or_sec('manage-keys'));

DROP POLICY IF EXISTS "keys_pool_insert_admin" ON public.keys_pool;
CREATE POLICY "keys_pool_insert_admin"
ON public.keys_pool FOR INSERT
TO authenticated
WITH CHECK (public.admin_or_sec('manage-keys'));

DROP POLICY IF EXISTS "keys_pool_update_admin" ON public.keys_pool;
CREATE POLICY "keys_pool_update_admin"
ON public.keys_pool FOR UPDATE
TO authenticated
USING (public.admin_or_sec('manage-keys'))
WITH CHECK (public.admin_or_sec('manage-keys'));

DROP POLICY IF EXISTS "keys_pool_delete_admin" ON public.keys_pool;
CREATE POLICY "keys_pool_delete_admin"
ON public.keys_pool FOR DELETE
TO authenticated
USING (public.admin_or_sec('manage-keys'));

-- ===================== POLICIES: purchases =====================

DROP POLICY IF EXISTS "purchases_select_own_or_admin" ON public.purchases;
CREATE POLICY "purchases_select_own_or_admin"
ON public.purchases FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.admin_or_sec('key-delivery'));

DROP POLICY IF EXISTS "purchases_insert_own" ON public.purchases;
CREATE POLICY "purchases_insert_own"
ON public.purchases FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "purchases_delete_own" ON public.purchases;
CREATE POLICY "purchases_delete_own"
ON public.purchases FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- ===================== POLICIES: payments =====================

DROP POLICY IF EXISTS "payments_select_own_or_admin" ON public.payments;
CREATE POLICY "payments_select_own_or_admin"
ON public.payments FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.admin_or_sec('payments'));

DROP POLICY IF EXISTS "payments_insert_own" ON public.payments;
CREATE POLICY "payments_insert_own"
ON public.payments FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "payments_update_admin" ON public.payments;
CREATE POLICY "payments_update_admin"
ON public.payments FOR UPDATE
TO authenticated
USING (public.admin_or_sec('payments'))
WITH CHECK (public.admin_or_sec('payments'));

-- ===================== POLICIES: promotions =====================

DROP POLICY IF EXISTS "promotions_select" ON public.promotions;
CREATE POLICY "promotions_select"
ON public.promotions FOR SELECT
TO authenticated
USING (status = true OR public.admin_or_sec('promotions'));

DROP POLICY IF EXISTS "promotions_insert_admin" ON public.promotions;
CREATE POLICY "promotions_insert_admin"
ON public.promotions FOR INSERT
TO authenticated
WITH CHECK (public.admin_or_sec('promotions'));

DROP POLICY IF EXISTS "promotions_update_admin" ON public.promotions;
CREATE POLICY "promotions_update_admin"
ON public.promotions FOR UPDATE
TO authenticated
USING (public.admin_or_sec('promotions'))
WITH CHECK (public.admin_or_sec('promotions'));

DROP POLICY IF EXISTS "promotions_delete_admin" ON public.promotions;
CREATE POLICY "promotions_delete_admin"
ON public.promotions FOR DELETE
TO authenticated
USING (public.admin_or_sec('promotions'));

-- ===================== POLICIES: support_links =====================

DROP POLICY IF EXISTS "support_links_select_public" ON public.support_links;
CREATE POLICY "support_links_select_public"
ON public.support_links FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "support_links_write_admin" ON public.support_links;
CREATE POLICY "support_links_write_admin"
ON public.support_links FOR INSERT
TO authenticated
WITH CHECK (public.admin_or_sec('tg-config'));

DROP POLICY IF EXISTS "support_links_update_admin" ON public.support_links;
CREATE POLICY "support_links_update_admin"
ON public.support_links FOR UPDATE
TO authenticated
USING (public.admin_or_sec('tg-config'))
WITH CHECK (public.admin_or_sec('tg-config'));

-- ===================== POLICIES: payment_settings =====================

DROP POLICY IF EXISTS "payment_settings_select_auth" ON public.payment_settings;
CREATE POLICY "payment_settings_select_auth"
ON public.payment_settings FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "payment_settings_update_admin" ON public.payment_settings;
CREATE POLICY "payment_settings_update_admin"
ON public.payment_settings FOR UPDATE
TO authenticated
USING (public.admin_or_sec('settings'))
WITH CHECK (public.admin_or_sec('settings'));

-- ===================== POLICIES: secondary_admins =====================

DROP POLICY IF EXISTS "secondary_admins_select_main" ON public.secondary_admins;
CREATE POLICY "secondary_admins_select_main"
ON public.secondary_admins FOR SELECT
TO authenticated
USING (public.is_main_admin() OR auth.uid() = auth_uid);

DROP POLICY IF EXISTS "secondary_admins_insert_main" ON public.secondary_admins;
CREATE POLICY "secondary_admins_insert_main"
ON public.secondary_admins FOR INSERT
TO authenticated
WITH CHECK (public.is_main_admin());

DROP POLICY IF EXISTS "secondary_admins_delete_main" ON public.secondary_admins;
CREATE POLICY "secondary_admins_delete_main"
ON public.secondary_admins FOR DELETE
TO authenticated
USING (public.is_main_admin());
