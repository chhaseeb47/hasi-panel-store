/*
# Fix admin_create_secondary_admin RPC + add edit/delete admin RPCs

## Problem
The `admin_create_secondary_admin` function was failing with:
  "column identities of relation identities does not exist"

## Root Cause
The INSERT into `auth.identities` used a column called `identity_id`
which does not exist in the `auth.identities` table. The actual column
name is `provider_id`. This caused the entire function to fail, making
it impossible to create secondary admins.

## Changes

### 1. Fix admin_create_secondary_admin
- Replace `identity_id` with `provider_id` in the auth.identities INSERT.
- Add `email` column to the identities INSERT (required by newer Supabase).
- Keep all other logic identical (validation, auth.users insert, secondary_admins insert).

### 2. Add admin_update_secondary_admin RPC
- Lets the main admin update a secondary admin's password, expiry, status, and permissions.
- Validates caller is main admin.

### 3. Add admin_delete_secondary_admin RPC
- Lets the main admin delete a secondary admin.
- Removes the secondary_admins row AND the auth.users row (cascades to identities).
- Validates caller is main admin.

## Security
- All three functions are SECURITY DEFINER (need to write to auth.users).
- Only the main admin (checked via public.is_main_admin()) can call them.
- GRANT EXECUTE TO authenticated.
*/

-- ============================================================
-- 1. Fix the create function
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_create_secondary_admin(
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
BEGIN
  IF NOT public.is_main_admin() THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Only the main admin can create secondary admins');
  END IF;
  IF p_username IS NULL OR btrim(p_username) = '' THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Username required');
  END IF;
  IF p_password IS NULL OR length(p_password) < 6 THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Password must be at least 6 characters');
  END IF;
  IF p_expiry_date IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Expiry date required');
  END IF;

  v_email := lower(btrim(p_username)) || '@hasi-panel-store.local';

  -- Check for duplicate username
  IF EXISTS (SELECT 1 FROM public.secondary_admins WHERE username = lower(btrim(p_username))) THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Username already exists');
  END IF;

  -- Create auth user
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data, confirmation_token
  )
  SELECT
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    v_email,
    crypt(p_password, gen_salt('bf')),
    now(),
    now(),
    now(),
    jsonb_build_object('secondary_admin', true, 'username', lower(btrim(p_username))),
    jsonb_build_object('username', lower(btrim(p_username))),
    ''
  RETURNING id INTO v_uid;

  -- identities row required for auth to recognize the user
  INSERT INTO auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at, email, id
  )
  SELECT
    v_uid::text,
    v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', v_email),
    'email',
    now(),
    now(),
    now(),
    v_email,
    gen_random_uuid();

  INSERT INTO public.secondary_admins (auth_uid, username, expiry_date, status, permissions)
  VALUES (v_uid, lower(btrim(p_username)), p_expiry_date, 'active', p_permissions);

  RETURN jsonb_build_object('status', 'ok', 'uid', v_uid);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_secondary_admin(text, text, date, jsonb) TO authenticated;

-- ============================================================
-- 2. Add update function
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_update_secondary_admin(
  p_admin_id uuid,
  p_password text,
  p_expiry_date date,
  p_status text,
  p_permissions jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_auth_uid uuid;
BEGIN
  IF NOT public.is_main_admin() THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Only the main admin can update secondary admins');
  END IF;
  IF p_expiry_date IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Expiry date required');
  END IF;

  SELECT auth_uid INTO v_auth_uid FROM public.secondary_admins WHERE id = p_admin_id;
  IF v_auth_uid IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Admin not found');
  END IF;

  -- Update password if provided (non-empty and >= 6 chars)
  IF p_password IS NOT NULL AND length(p_password) >= 6 THEN
    UPDATE auth.users
    SET encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now()
    WHERE id = v_auth_uid;
  END IF;

  -- Update secondary_admins row
  UPDATE public.secondary_admins
  SET expiry_date = p_expiry_date,
      status = p_status,
      permissions = p_permissions
  WHERE id = p_admin_id;

  RETURN jsonb_build_object('status', 'ok');
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_secondary_admin(uuid, text, date, text, jsonb) TO authenticated;

-- ============================================================
-- 3. Add delete function
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_delete_secondary_admin(
  p_admin_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_auth_uid uuid;
BEGIN
  IF NOT public.is_main_admin() THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Only the main admin can delete secondary admins');
  END IF;

  SELECT auth_uid INTO v_auth_uid FROM public.secondary_admins WHERE id = p_admin_id;
  IF v_auth_uid IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Admin not found');
  END IF;

  -- Delete secondary_admins row
  DELETE FROM public.secondary_admins WHERE id = p_admin_id;

  -- Delete auth.users row (cascades to identities)
  DELETE FROM auth.users WHERE id = v_auth_uid;

  RETURN jsonb_build_object('status', 'ok');
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_secondary_admin(uuid) TO authenticated;
