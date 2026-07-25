/*
# Bootstrap main admin (first-user-is-admin)

## Overview
Updates the `handle_new_user()` trigger so that the VERY FIRST user to register
is automatically promoted to main admin (profiles.is_admin = true). This lets
the store owner bootstrap the admin account simply by signing up first on the
user panel, then logging in via the Admin Login screen.

Subsequent registrations keep is_admin = false (the default).

## Security
- Only the first-ever profile row gets is_admin = true.
- Check uses `NOT EXISTS (SELECT 1 FROM public.profiles)` inside the trigger,
  evaluated at insert time. Safe because the trigger runs per-row.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_first boolean;
BEGIN
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles) INTO v_is_first;
  INSERT INTO public.profiles (id, email, is_admin)
  VALUES (NEW.id, NEW.email, v_is_first)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
