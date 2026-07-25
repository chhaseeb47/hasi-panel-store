/*
# Extend payment_methods table with logo and description

## Overview
The payment_methods table needs a logo/icon column and a description
column so admins can upload a payment method logo and add instructions
or notes for users.

## Changes
### payment_methods table — add columns:
- `description` (text, nullable) — instructions or notes for the user
- `logo` (text, nullable) — URL to the payment method logo image

## Notes
- All new columns are nullable so existing rows remain valid.
- No data is lost.
*/

ALTER TABLE public.payment_methods
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS logo text;
