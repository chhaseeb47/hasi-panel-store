/*
# Add app_controls table

## Purpose
Stores site-wide UI feature flags that the main admin can toggle from the admin panel Controls page without touching source code.

## New Tables
- `app_controls` — single-row configuration table (id = 1)
  - `support_button_enabled` (boolean, default true) — show/hide the floating support / customer-support button
  - `footer_icons_enabled` (boolean, default true) — show/hide the social icon row in the footer
  - `theme_switcher_enabled` (boolean, default true) — show/hide the theme-switcher button in the user panel navbar
  - `developer_credit_enabled` (boolean, default true) — show/hide the developer credit in the footer
  - `developer_credit_text` (text) — the text to display for the developer credit
  - `developer_credit_url` (text) — the URL the developer credit links to
  - `updated_at` (timestamptz) — last modification time

## Security
- RLS enabled. Anon + authenticated can SELECT (so the user panel can read controls). Only authenticated users (admins) can UPDATE.
- INSERT and DELETE are disabled — this is a single-row config table seeded below.
*/

CREATE TABLE IF NOT EXISTS app_controls (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  support_button_enabled boolean NOT NULL DEFAULT true,
  footer_icons_enabled boolean NOT NULL DEFAULT true,
  theme_switcher_enabled boolean NOT NULL DEFAULT true,
  developer_credit_enabled boolean NOT NULL DEFAULT true,
  developer_credit_text text NOT NULL DEFAULT 'Developed by Haseeb Rashid',
  developer_credit_url text NOT NULL DEFAULT 'https://whatsapp.com/channel/0029VaxTIEH1CYoSV4sZmq37',
  updated_at timestamptz DEFAULT now()
);

-- Seed the single row if not present
INSERT INTO app_controls (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE app_controls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "controls_select" ON app_controls;
CREATE POLICY "controls_select" ON app_controls FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "controls_update" ON app_controls;
CREATE POLICY "controls_update" ON app_controls FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);
