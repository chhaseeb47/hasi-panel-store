/*
# Storage policies for payment-logos bucket

## Overview
The payment-logos bucket stores payment method logo images uploaded
by admins. It needs public read access (so users can see the logos)
and authenticated write access (so admins can upload).

## Policies
- SELECT (public read): anyone can view logos
- INSERT (authenticated write): logged-in admins can upload
- UPDATE (authenticated write): logged-in admins can replace
- DELETE (authenticated write): logged-in admins can remove
*/

CREATE POLICY "public_read_payment_logos"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'payment-logos');

DROP POLICY IF EXISTS "auth_insert_payment_logos" ON storage.objects;
CREATE POLICY "auth_insert_payment_logos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'payment-logos');

DROP POLICY IF EXISTS "auth_update_payment_logos" ON storage.objects;
CREATE POLICY "auth_update_payment_logos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'payment-logos')
WITH CHECK (bucket_id = 'payment-logos');

DROP POLICY IF EXISTS "auth_delete_payment_logos" ON storage.objects;
CREATE POLICY "auth_delete_payment_logos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'payment-logos');
