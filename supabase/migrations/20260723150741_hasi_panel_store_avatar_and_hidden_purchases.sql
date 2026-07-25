/*
# Profile Avatar + Soft-Delete User Purchases

## Overview
Two changes:
1. Add `avatar_url` to profiles so users can upload a profile picture.
2. Add `hidden_from_user` to purchases so deleting from "My Keys" only
   hides the record from the user without removing it from admin history.

## Changes

### 1. profiles table — new column `avatar_url`
- `avatar_url` (text, nullable) — URL to the user's profile picture in Supabase Storage.
- Existing users get NULL (default avatar shown in UI).

### 2. purchases table — new column `hidden_from_user`
- `hidden_from_user` (boolean, not null, default false).
- When a user "deletes" a key from My Keys, this flag is set to true
  instead of deleting the row. Admin queries ignore this flag, so the
  admin dashboard always shows the complete history.

### 3. Storage bucket — `avatars`
- Public bucket for profile pictures.
- RLS: users can upload/read only their own avatar path (`user_id/filename`).

### Security
- `hidden_from_user` is controlled by the user's own UPDATE policy on purchases.
- `avatar_url` is updated via the user's own UPDATE policy on profiles.
- Storage bucket is public-read but write-restricted to authenticated owner.
*/

-- 1. Add avatar_url to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND table_schema = 'public' AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN avatar_url text;
  END IF;
END $$;

-- 2. Add hidden_from_user to purchases
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND table_schema = 'public' AND column_name = 'hidden_from_user'
  ) THEN
    ALTER TABLE public.purchases ADD COLUMN hidden_from_user boolean NOT NULL DEFAULT false;
  END IF;
END $$;

-- 3. Create avatars storage bucket (public read)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Storage policies for avatars bucket
-- Public read: anyone can view avatars
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'avatars');

-- Authenticated users can upload to their own folder
DROP POLICY IF EXISTS "avatars_upload_own" ON storage.objects;
CREATE POLICY "avatars_upload_own"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Users can update their own avatar
DROP POLICY IF EXISTS "avatars_update_own" ON storage.objects;
CREATE POLICY "avatars_update_own"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Users can delete their own avatar
DROP POLICY IF EXISTS "avatars_delete_own" ON storage.objects;
CREATE POLICY "avatars_delete_own"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
