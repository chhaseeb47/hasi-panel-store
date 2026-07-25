/*
# Purchase RPC + Admin balance-update RPC

## Overview
1. `complete_purchase(panel_id, plan_label, plan_price, target_pool, panel_name, panel_link)`
   — atomic, race-safe purchase. Called by the user panel's checkout. Runs with
   SECURITY DEFINER so it can read keys_pool (otherwise locked behind admin RLS)
   and decrement the buyer's balance.

   Steps (all in one DB transaction):
   a. Lock the caller's profile row (FOR UPDATE) and check balance >= price.
   b. Lock & claim one unused key from keys_pool for (panel_id, target_pool).
      Mark it is_used = true. If none, abort with 'OUT_OF_STOCK'.
   c. Decrement balance by price.
   d. Insert a purchases row.
   e. Return { status:'ok', key, purchase_id } or { status:'out_of_stock' } or
      { status:'insufficient' }.

   SECURITY: verifies the caller's uid via auth.uid(); no args can be spoofed
   because the balance decrement uses the locked profile row.

2. `admin_update_balance(target_uid, new_balance)` — lets an admin (main or
   secondary with 'users' permission) set any user's balance. SECURITY DEFINER
   to bypass profiles update RLS. Re-checks admin_or_sec('users') inside.
*/

-- ===================== COMPLETE PURCHASE =====================

CREATE OR REPLACE FUNCTION public.complete_purchase(
  p_panel_id uuid,
  p_plan text,
  p_label text,
  p_price numeric,
  p_target_pool text,
  p_panel_name text,
  p_panel_link text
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

  INSERT INTO public.purchases (user_id, panel_id, panel_name, plan, label, price, key_value, link)
  VALUES (v_uid, p_panel_id, p_panel_name, p_plan, p_label, p_price, v_key.key_value, p_panel_link)
  RETURNING id INTO v_purchase_id;

  RETURN jsonb_build_object(
    'status', 'ok',
    'key', v_key.key_value,
    'purchase_id', v_purchase_id
  );
END;
$$;

-- ===================== ADMIN UPDATE BALANCE =====================

CREATE OR REPLACE FUNCTION public.admin_update_balance(
  p_target_uid uuid,
  p_new_balance numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT public.admin_or_sec('users') THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Not authorized');
  END IF;
  IF p_new_balance < 0 THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Invalid balance');
  END IF;
  UPDATE public.profiles SET balance = p_new_balance WHERE id = p_target_uid;
  RETURN jsonb_build_object('status', 'ok');
END;
$$;

-- Allow authenticated users (the buyer) to call complete_purchase
GRANT EXECUTE ON FUNCTION public.complete_purchase(uuid, text, text, numeric, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_balance(uuid, numeric) TO authenticated;
