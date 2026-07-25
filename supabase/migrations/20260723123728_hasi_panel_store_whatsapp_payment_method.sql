/*
# Add WhatsApp Number + Payment Method Column + Trigger Update

## Overview
1. Adds `whatsapp_number` to `profiles` so users can store a WhatsApp contact
   on signup (signup-only field; not shown on login).
2. Updates the `handle_new_user()` trigger to copy `whatsapp_number` from the
   new auth user's `raw_user_meta_data` into the profiles row.
3. Adds `payment_method` to `payments` so each deposit request records which
   payment method the user selected (EasyPaisa, JazzCash, SadaPay, Binance).

## Modified Tables
- `profiles`: + `whatsapp_number` (text, nullable)
- `payments`: + `payment_method` (text, nullable) — the method name selected

## Notes
- The `payment_methods` table already exists with columns: id, name, qr_image,
  account_number, account_holder, sort_order, status, created_at.
- Column additions use IF NOT EXISTS guards.
- The trigger update is idempotent (CREATE OR REPLACE).
*/

-- ===================== ADD COLUMNS =====================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'whatsapp_number'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN whatsapp_number text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'payment_method'
  ) THEN
    ALTER TABLE public.payments ADD COLUMN payment_method text;
  END IF;
END $$;

-- ===================== UPDATE TRIGGER =====================
-- Copy whatsapp_number from raw_user_meta_data into the profiles row.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_first boolean;
  v_whatsapp text;
BEGIN
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles) INTO v_is_first;
  v_whatsapp := NEW.raw_user_meta_data->>'whatsapp_number';
  INSERT INTO public.profiles (id, email, is_admin, whatsapp_number)
  VALUES (NEW.id, NEW.email, v_is_first, v_whatsapp)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;