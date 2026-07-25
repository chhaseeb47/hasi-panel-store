/*
# Auto User ID System + Panel Duration Tracking

## Overview
This migration adds two major features:
1. Auto-incrementing numeric User IDs for every user (permanent, unique, displayed everywhere).
2. Panel duration tracking on purchases so remaining time can be calculated live.

## Changes

### 1. profiles table — new column `user_id_seq`
- `user_id_seq` (integer, unique, not null) — a permanent sequential number assigned to every user.
- Uses a SEQUENCE `profiles_user_id_seq` to guarantee uniqueness.
- Existing users are backfilled with sequential numbers ordered by created_at.
- The `handle_new_user()` trigger is updated to auto-assign the next sequence value.

### 2. purchases table — new columns `duration_days` and `expiry_date`
- `duration_days` (integer, nullable) — number of days the key is valid (e.g. 30 for 30_days plan).
- `expiry_date` (timestamptz, nullable) — calculated as created_at + duration_days at purchase time.
- Existing purchases are backfilled with duration_days and expiry_date based on their plan field.

### 3. complete_purchase RPC — updated to accept and store duration
- New parameter `p_duration_days` (integer) — the validity duration.
- Calculates expiry_date = now() + duration_days and stores both in the purchases row.

### 4. New RPC: admin_create_user
- Lets the admin manually create a new user account (email + password + optional whatsapp).
- SECURITY DEFINER because it must create auth.users rows.
- Returns { status, uid, user_id_seq } or an error.

### 5. New RPC: admin_update_user
- Lets the admin update a user's email, whatsapp number, and balance in one call.
- SECURITY DEFINER to bypass RLS on profiles.

### 6. New RPC: admin_delete_user
- Lets the admin delete a user account (removes auth.users row, which cascades to profiles + purchases).
- SECURITY DEFINER because only service role can delete from auth.users.

### 7. RLS policy for profiles DELETE
- Adds a delete policy so admin(sec:'users') can delete profiles.

### Security
- All new RPCs check admin_or_sec('users') internally.
- The user_id_seq is assigned by the database sequence — never client-supplied, preventing duplicates.
- expiry_date is computed server-side in the RPC, not client-side.
*/

-- ============================================================
-- 1. SEQUENCE for auto User IDs
-- ============================================================
CREATE SEQUENCE IF NOT EXISTS public.profiles_user_id_seq
  AS integer
  START WITH 1
  INCREMENT BY 1
  NO CYCLE;

-- ============================================================
-- 2. Add user_id_seq column to profiles (nullable first for backfill)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND table_schema = 'public' AND column_name = 'user_id_seq'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN user_id_seq integer;
  END IF;
END $$;

-- Backfill existing users ordered by created_at
DO $$
DECLARE
  r RECORD;
  v_seq integer := 0;
BEGIN
  FOR r IN
    SELECT id FROM public.profiles WHERE user_id_seq IS NULL ORDER BY created_at ASC
  LOOP
    v_seq := nextval('public.profiles_user_id_seq');
    UPDATE public.profiles SET user_id_seq = v_seq WHERE id = r.id;
  END LOOP;
END $$;

-- Now make it NOT NULL and unique
UPDATE public.profiles SET user_id_seq = nextval('public.profiles_user_id_seq')
  WHERE user_id_seq IS NULL;
ALTER TABLE public.profiles ALTER COLUMN user_id_seq SET NOT NULL;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_seq_unique UNIQUE (user_id_seq);

-- Set the sequence to max + 1 so next new user gets the right number
SELECT setval('public.profiles_user_id_seq',
  COALESCE((SELECT MAX(user_id_seq) FROM public.profiles), 0) + 1, false);

-- ============================================================
-- 3. Update handle_new_user trigger to auto-assign user_id_seq
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, user_id_seq)
  VALUES (NEW.id, NEW.email, nextval('public.profiles_user_id_seq'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- ============================================================
-- 4. Add duration_days and expiry_date to purchases
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND table_schema = 'public' AND column_name = 'duration_days'
  ) THEN
    ALTER TABLE public.purchases ADD COLUMN duration_days integer;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND table_schema = 'public' AND column_name = 'expiry_date'
  ) THEN
    ALTER TABLE public.purchases ADD COLUMN expiry_date timestamptz;
  END IF;
END $$;

-- Backfill duration_days from plan field for existing purchases
UPDATE public.purchases SET duration_days = 30 WHERE plan = '30_days' AND duration_days IS NULL;
UPDATE public.purchases SET duration_days = 15 WHERE plan = '15_days' AND duration_days IS NULL;
UPDATE public.purchases SET duration_days = 7  WHERE plan = '7_days'  AND duration_days IS NULL;
UPDATE public.purchases SET duration_days = 3  WHERE plan = '3_days'  AND duration_days IS NULL;
UPDATE public.purchases SET duration_days = 1  WHERE plan = '1_day'   AND duration_days IS NULL;

-- Backfill expiry_date for existing purchases
UPDATE public.purchases
  SET expiry_date = created_at + (COALESCE(duration_days, 0) || ' days')::interval
  WHERE expiry_date IS NULL AND duration_days IS NOT NULL;

-- Index for expiry lookups
CREATE INDEX IF NOT EXISTS idx_purchases_expiry ON public.purchases (expiry_date);

-- ============================================================
-- 5. Update complete_purchase RPC to accept duration_days
-- ============================================================
CREATE OR REPLACE FUNCTION public.complete_purchase(
  p_panel_id uuid,
  p_plan text,
  p_label text,
  p_price numeric,
  p_target_pool text,
  p_panel_name text,
  p_panel_link text,
  p_duration_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_balance numeric;
  v_key record;
  v_purchase_id uuid;
  v_expiry timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Not authenticated');
  END IF;

  SELECT balance INTO v_balance
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF v_balance IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Profile not found');
  END IF;

  IF v_balance < p_price THEN
    RETURN jsonb_build_object('status', 'insufficient', 'message', 'Insufficient balance');
  END IF;

  SELECT id, key_value INTO v_key
  FROM public.keys_pool
  WHERE panel_id = p_panel_id
    AND pool_type = p_target_pool
    AND is_used = false
  ORDER BY created_at
  FOR UPDATE SKIP LOCKED
  LIMIT 1;

  IF v_key.id IS NULL THEN
    RETURN jsonb_build_object('status', 'out_of_stock', 'message', 'No keys available');
  END IF;

  UPDATE public.keys_pool SET is_used = true WHERE id = v_key.id;
  UPDATE public.profiles SET balance = balance - p_price WHERE id = v_uid;

  v_expiry := now() + (COALESCE(p_duration_days, 30) || ' days')::interval;

  INSERT INTO public.purchases (user_id, panel_id, panel_name, plan, label, price, key_value, link, duration_days, expiry_date)
  VALUES (v_uid, p_panel_id, p_panel_name, p_plan, p_label, p_price, v_key.key_value, p_panel_link, p_duration_days, v_expiry)
  RETURNING id INTO v_purchase_id;

  RETURN jsonb_build_object(
    'status', 'ok',
    'key', v_key.key_value,
    'purchase_id', v_purchase_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.complete_purchase(uuid, text, text, numeric, text, text, text, integer) TO authenticated;

-- ============================================================
-- 6. admin_create_user RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_create_user(
  p_email text,
  p_password text,
  p_whatsapp text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid uuid;
  v_seq integer;
BEGIN
  IF NOT public.admin_or_sec('users') THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Not authorized');
  END IF;
  IF p_email IS NULL OR btrim(p_email) = '' THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Email is required');
  END IF;
  IF p_password IS NULL OR length(p_password) < 6 THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Password must be at least 6 characters');
  END IF;

  -- Check email not already in use
  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = lower(btrim(p_email))) THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Email already registered');
  END IF;

  v_uid := gen_random_uuid();
  v_seq := nextval('public.profiles_user_id_seq');

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data, confirmation_token
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_uid,
    'authenticated',
    'authenticated',
    lower(btrim(p_email)),
    crypt(p_password, gen_salt('bf')),
    now(),
    now(),
    now(),
    '{}'::jsonb,
    CASE WHEN p_whatsapp IS NOT NULL AND btrim(p_whatsapp) <> ''
         THEN jsonb_build_object('whatsapp_number', btrim(p_whatsapp))
         ELSE '{}'::jsonb END,
    ''
  );

  INSERT INTO auth.identities (
    id, user_id, identity_data, identity_id, provider, last_sign_in_at, created_at, updated_at
  )
  VALUES (
    gen_random_uuid(),
    v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', lower(btrim(p_email))),
    v_uid::text,
    'email',
    now(),
    now(),
    now()
  );

  INSERT INTO public.profiles (id, email, user_id_seq, whatsapp_number)
  VALUES (v_uid, lower(btrim(p_email)), v_seq,
    CASE WHEN p_whatsapp IS NOT NULL AND btrim(p_whatsapp) <> ''
         THEN btrim(p_whatsapp) ELSE NULL END);

  RETURN jsonb_build_object('status', 'ok', 'uid', v_uid, 'user_id_seq', v_seq);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_user(text, text, text) TO authenticated;

-- ============================================================
-- 7. admin_update_user RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_update_user(
  p_target_uid uuid,
  p_email text,
  p_whatsapp text,
  p_balance numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT public.admin_or_sec('users') THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Not authorized');
  END IF;

  -- Update profile
  UPDATE public.profiles
  SET
    email = p_email,
    whatsapp_number = CASE WHEN p_whatsapp IS NOT NULL AND btrim(p_whatsapp) <> ''
                       THEN btrim(p_whatsapp) ELSE NULL END,
    balance = p_balance
  WHERE id = p_target_uid;

  -- Update auth.users email so login still works
  UPDATE auth.users SET email = p_email, updated_at = now()
  WHERE id = p_target_uid;

  RETURN jsonb_build_object('status', 'ok');
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_user(uuid, text, text, numeric) TO authenticated;

-- ============================================================
-- 8. admin_delete_user RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_delete_user(
  p_target_uid uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT public.admin_or_sec('users') THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Not authorized');
  END IF;

  -- Prevent deleting main admin
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_uid AND is_admin = true) THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Cannot delete main admin');
  END IF;

  -- Delete auth user — cascades to profiles, purchases, payments
  DELETE FROM auth.users WHERE id = p_target_uid;

  RETURN jsonb_build_object('status', 'ok');
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_user(uuid) TO authenticated;

-- ============================================================
-- 9. Add DELETE policy to profiles for admin
-- ============================================================
DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin"
ON public.profiles FOR DELETE
TO authenticated
USING (public.admin_or_sec('users'));
