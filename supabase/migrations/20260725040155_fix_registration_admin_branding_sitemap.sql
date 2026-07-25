/*
# Fix registration, admin creation, add branding & sitemap tables

## Problems fixed
1. User registration did not save the WhatsApp number — the on_auth_user_created
   trigger (handle_new_user) inserted the profiles row without copying
   NEW.raw_user_meta_data->>'whatsapp_number'. Now it does.
2. admin_create_secondary_admin was broken because it inserted an `identity_id`
   column that does NOT exist in auth.identities (the real columns are
   provider_id, user_id, identity_data, provider, last_sign_in_at, created_at,
   updated_at, email, id). The CREATE OR REPLACE in an earlier migration
   never committed, so the live function still references the non-existent
   column. This migration re-creates it correctly with duplicate-email guard.

## New Tables
- `site_branding` — single-row (id=1) branding config: site_name, site_title,
  favicon_url, logo_url, og_image_url. Anon+authenticated SELECT so the
  storefront can read it; admin(sec:'settings') UPDATE.
- `sitemaps` — single-row (id=1) generated sitemap XML: domain, xml_content,
  generated_at. Admin(sec:'settings') full access; not publicly readable
  (served from static file, see frontend).

## Security
- RLS enabled on both new tables.
- site_branding: SELECT public (anon, authenticated), UPDATE admin(sec:'settings').
- sitemaps: SELECT/INSERT/UPDATE/DELETE admin(sec:'settings') only.
*/

-- ============================================================
-- 1. Fix handle_new_user to persist WhatsApp number from signup metadata
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, user_id_seq, whatsapp_number)
  VALUES (
    NEW.id,
    NEW.email,
    nextval('public.profiles_user_id_seq'),
    NEW.raw_user_meta_data->>'whatsapp_number'
  )
  ON CONFLICT (id) DO UPDATE
  SET whatsapp_number = COALESCE(
    public.profiles.whatsapp_number,
    NEW.raw_user_meta_data->>'whatsapp_number'
  );
  RETURN NEW;
END;
$$;

-- Backfill any existing profiles that have empty whatsapp_number but the
-- value is available in auth.users raw_user_meta_data.
UPDATE public.profiles p
SET whatsapp_number = au.raw_user_meta_data->>'whatsapp_number'
FROM auth.users au
WHERE p.id = au.id
  AND (p.whatsapp_number IS NULL OR btrim(p.whatsapp_number) = '')
  AND au.raw_user_meta_data->>'whatsapp_number' IS NOT NULL
  AND btrim(au.raw_user_meta_data->>'whatsapp_number') <> '';

-- ============================================================
-- 2. Re-create admin_create_secondary_admin with correct identities schema
--    (provider_id, not identity_id) + duplicate email guard + duplicate username
-- ============================================================
DROP FUNCTION IF EXISTS public.admin_create_secondary_admin(text, text, date, jsonb);

CREATE FUNCTION public.admin_create_secondary_admin(
  p_username text,
  p_password text,
  p_expiry_date date,
  p_permissions jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid uuid;
  v_email text;
  v_clean_user text;
BEGIN
  IF NOT public.is_main_admin() THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Only the main admin can create secondary admins');
  END IF;
  v_clean_user := lower(btrim(p_username));
  IF v_clean_user IS NULL OR v_clean_user = '' THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Username is required');
  END IF;
  IF p_password IS NULL OR length(p_password) < 6 THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Password must be at least 6 characters');
  END IF;
  IF p_expiry_date IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Expiry date is required');
  END IF;

  v_email := v_clean_user || '@hasi-panel-store.local';

  -- Duplicate username
  IF EXISTS (SELECT 1 FROM public.secondary_admins WHERE lower(username) = v_clean_user) THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Username already exists');
  END IF;
  -- Duplicate email (auth.users email must be unique)
  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = lower(v_email)) THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'An account with this username already exists');
  END IF;

  -- Create auth user
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data, confirmation_token
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    v_email,
    crypt(p_password, gen_salt('bf')),
    now(),
    now(),
    now(),
    jsonb_build_object('secondary_admin', true, 'username', v_clean_user),
    jsonb_build_object('username', v_clean_user),
    ''
  )
  RETURNING id INTO v_uid;

  -- identities row (correct columns: provider_id, email, id, user_id, ...)
  INSERT INTO auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at, email, id
  )
  VALUES (
    v_uid::text,
    v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', v_email),
    'email',
    now(),
    now(),
    now(),
    v_email,
    gen_random_uuid()
  );

  INSERT INTO public.secondary_admins (auth_uid, username, expiry_date, status, permissions)
  VALUES (v_uid, v_clean_user, p_expiry_date, 'active', p_permissions);

  RETURN jsonb_build_object('status', 'ok', 'uid', v_uid);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_secondary_admin(text, text, date, jsonb) TO authenticated;

-- ============================================================
-- 3. site_branding table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.site_branding (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name text NOT NULL DEFAULT 'HASI PANEL STORE',
  site_title text NOT NULL DEFAULT 'HASI PANEL STORE — Premium Panel Keys',
  site_description text NOT NULL DEFAULT 'Buy premium panel license keys instantly. Secure checkout, instant delivery, 24/7 customer support.',
  favicon_url text,
  logo_url text,
  og_image_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.site_branding (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_branding ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "branding_select_public" ON public.site_branding;
CREATE POLICY "branding_select_public"
ON public.site_branding FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "branding_update_admin" ON public.site_branding;
CREATE POLICY "branding_update_admin"
ON public.site_branding FOR UPDATE
TO authenticated
USING (public.admin_or_sec('settings'))
WITH CHECK (public.admin_or_sec('settings'));

-- ============================================================
-- 4. sitemaps table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.sitemaps (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  domain text,
  xml_content text NOT NULL DEFAULT '',
  generated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.sitemaps (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.sitemaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sitemaps_select_admin" ON public.sitemaps;
CREATE POLICY "sitemaps_select_admin"
ON public.sitemaps FOR SELECT
TO authenticated
USING (public.admin_or_sec('settings'));

DROP POLICY IF EXISTS "sitemaps_insert_admin" ON public.sitemaps;
CREATE POLICY "sitemaps_insert_admin"
ON public.sitemaps FOR INSERT
TO authenticated
WITH CHECK (public.admin_or_sec('settings'));

DROP POLICY IF EXISTS "sitemaps_update_admin" ON public.sitemaps;
CREATE POLICY "sitemaps_update_admin"
ON public.sitemaps FOR UPDATE
TO authenticated
USING (public.admin_or_sec('settings'))
WITH CHECK (public.admin_or_sec('settings'));

DROP POLICY IF EXISTS "sitemaps_delete_admin" ON public.sitemaps;
CREATE POLICY "sitemaps_delete_admin"
ON public.sitemaps FOR DELETE
TO authenticated
USING (public.admin_or_sec('settings'));
