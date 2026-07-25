/*
# Extend promotions table with full ad-banner fields

## Overview
The promotions table currently only has title, image, link, and status.
The admin needs to create rich promotional banners with descriptions,
custom button text, button links, and start/end dates for scheduling.

## Changes
### promotions table — add columns:
- `description` (text, nullable) — promotional body text
- `button_text` (text, nullable) — CTA button label (e.g. "Shop Now")
- `button_link` (text, nullable) — CTA button destination URL
- `start_date` (timestamptz, nullable) — when promotion becomes active
- `end_date` (timestamptz, nullable) — when promotion expires

## Notes
- All new columns are nullable so existing rows remain valid.
- The frontend will filter by start_date/end_date in addition to status=true.
- No data is lost; existing promotions keep working.
*/

ALTER TABLE public.promotions
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS button_text text,
  ADD COLUMN IF NOT EXISTS button_link text,
  ADD COLUMN IF NOT EXISTS start_date timestamptz,
  ADD COLUMN IF NOT EXISTS end_date timestamptz;
