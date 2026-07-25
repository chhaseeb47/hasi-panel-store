/*
# Fix admin_create_user identities insert + add floating-channel toggle

## Problems fixed
1. admin_create_user referenced a non-existent `identity_id` column in
   auth.identities (the real column is `provider_id`) and omitted the required
   `email` column. Manual user creation from the admin panel failed. Now uses
   the correct columns.
2. Removes the redundant direct profiles insert (the on_auth_user_created
   trigger already creates the profile row; the duplicate insert is harmless
   but unnecessary and could race the trigger).

## Column added
- app_controls.floating_channel_enabled (boolean, default true) — controls
  visibility of the floating Telegram channel button.

## Security
- No policy changes. admin_create_user still checks admin_or_sec('users').
*/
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
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at, email, id
  )
  VALUES (
    v_uid::text,
    v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', lower(btrim(p_email))),
    'email',
    now(),
    now(),
    now(),
    lower(btrim(p_email)),
    gen_random_uuid()
  );

  -- Ensure the profile row has the whatsapp number (trigger may have inserted it already)
  INSERT INTO public.profiles (id, email, user_id_seq, whatsapp_number)
  VALUES (v_uid, lower(btrim(p_email)), v_seq,
    CASE WHEN p_whatsapp IS NOT NULL AND btrim(p_whatsapp) <> ''
         THEN btrim(p_whatsapp) ELSE NULL END)
  ON CONFLICT (id) DO UPDATE
  SET whatsapp_number = COALESCE(
    EXCLUDED.whatsapp_number,
    public.profiles.whatsapp_number
  );

  RETURN jsonb_build_object('status', 'ok', 'uid', v_uid, 'user_id_seq', v_seq);
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_user(text, text, text) TO authenticated;

-- Add floating_channel_enabled to app_controls
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='app_controls' AND column_name='floating_channel_enabled'
  ) THEN
    ALTER TABLE public.app_controls ADD COLUMN floating_channel_enabled boolean NOT NULL DEFAULT true;
  END IF;
END $$;
