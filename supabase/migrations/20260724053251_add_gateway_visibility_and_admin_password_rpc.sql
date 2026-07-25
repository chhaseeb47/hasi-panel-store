-- ============================================================
-- 1. Add gateway_visible column to payment_settings
--    Lets the admin show/hide the instant payment gateway card
--    on the user-facing Add Funds page. Defaults to true to
--    preserve existing behavior.
-- ============================================================
ALTER TABLE public.payment_settings
  ADD COLUMN IF NOT EXISTS gateway_visible boolean NOT NULL DEFAULT true;

-- ============================================================
-- 2. admin_update_user_password RPC
--    Lets the main admin reset any user's password.
--    SECURITY DEFINER so it can write to auth.users.
--    Only the main admin (is_main_admin) may call it.
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_update_user_password(
  p_target_uid uuid,
  p_new_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT public.is_main_admin() THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Only the main admin can reset user passwords');
  END IF;
  IF p_target_uid IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Target user ID required');
  END IF;
  IF p_new_password IS NULL OR length(p_new_password) < 6 THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Password must be at least 6 characters');
  END IF;

  -- Make sure the target exists in auth.users
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_target_uid) THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'User not found');
  END IF;

  UPDATE auth.users
  SET encrypted_password = crypt(p_new_password, gen_salt('bf')),
      updated_at = now()
  WHERE id = p_target_uid;

  RETURN jsonb_build_object('status', 'ok');
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_user_password(uuid, text) TO authenticated;
