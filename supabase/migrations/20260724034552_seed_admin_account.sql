DO $$
DECLARE
  v_uid uuid;
  v_email text := 'mhmodsyt517@gmail.com';
  v_seq int;
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
    RAISE NOTICE 'Admin user already exists, skipping.';
    RETURN;
  END IF;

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
    crypt('Haseeb707@Yt', gen_salt('bf')),
    now(),
    now(),
    now(),
    jsonb_build_object('is_admin', true),
    jsonb_build_object(),
    ''
  RETURNING id INTO v_uid;

  INSERT INTO auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at, id
  )
  SELECT
    v_uid::text,
    v_uid,
    jsonb_build_object('sub', v_uid::text, 'email', v_email),
    'email',
    now(),
    now(),
    now(),
    gen_random_uuid();

  SELECT COALESCE(MAX(user_id_seq), 0) + 1 INTO v_seq FROM public.profiles;

  INSERT INTO public.profiles (id, email, is_admin, balance, user_id_seq)
  VALUES (v_uid, v_email, true, 0, v_seq)
  ON CONFLICT (id) DO UPDATE SET is_admin = true;
END $$;