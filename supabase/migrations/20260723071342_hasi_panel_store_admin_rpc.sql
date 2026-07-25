/*
# Admin creation RPC

## Overview
`admin_create_secondary_admin(username, password, expiry_date, permissions)`
— lets the MAIN admin create a delegated admin account. SECURITY DEFINER because
it must create a real auth.users row (only the service role / postgres can write
to auth.users), set credentials, and insert a secondary_admins row linking the
new auth uid.

Flow:
  a. Verify caller is main admin via public.is_main_admin().
  b. Create the auth user with email = username@hasi-panel-store.local and the
     given password. We use a stable synthetic domain so usernames are unique
     and login works with username + password from the admin login screen.
  c. Insert secondary_admins row with the new auth uid, username, expiry,
     permissions map, status active.
  d. Return { status:'ok', uid } or an error message.

Note: the frontend admin login posts username + password to this function's
companion edge function which validates against secondary_admins + auth. The
auth.users row is what actually holds the password hash; secondary_admins holds
permissions/expiry. Login uses Supabase signInWithPassword with the synthetic
email derived from the username.

Security: only the main admin can call this (checked at runtime).
*/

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

  -- Create auth user
  v_uid := auth.uid(); -- placeholder, replaced below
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
    id, user_id, identity_data, identity_id, provider, last_sign_in_at, created_at, updated_at
  )
  SELECT
    gen_random_uuid(),
    v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', v_email),
    v_uid::text,
    'email',
    now(),
    now(),
    now();

  INSERT INTO public.secondary_admins (auth_uid, username, expiry_date, status, permissions)
  VALUES (v_uid, lower(btrim(p_username)), p_expiry_date, 'active', p_permissions);

  RETURN jsonb_build_object('status', 'ok', 'uid', v_uid);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_secondary_admin(text, text, date, jsonb) TO authenticated;

-- Function to derive synthetic email from username (used by frontend login)
CREATE OR REPLACE FUNCTION public.username_to_email(p_username text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(btrim(p_username)) || '@hasi-panel-store.local';
$$;
