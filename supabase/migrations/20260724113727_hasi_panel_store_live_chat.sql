/*
# Live Chat integration config

## Summary
Adds a new single-row configuration table `live_chat` that stores an
admin-pasted Live Chat provider embed snippet (HTML/JavaScript, e.g.
Tawk.to, Crisp, Intercom) plus an enable/disable toggle. The user panel
reads this row on every load and, when enabled, injects the snippet so
the chat widget appears on all user-facing pages. The admin console
exposes a new "Live Chat" page to edit, enable, disable, or delete the
snippet. The widget is never injected inside the admin panel.

## New Tables
- `live_chat`
  - `id` (int, primary key, locked to 1) — single-row config table.
  - `embed_code` (text, nullable) — the raw HTML/JS snippet pasted by
    the admin. Null/empty = no chat loaded.
  - `enabled` (boolean, default false) — master on/off switch.
  - `updated_at` (timestamptz) — last edit timestamp.

## Security (RLS)
- Enable RLS on `live_chat`.
- SELECT is public (anon + authenticated): the user panel must be able
  to read the snippet without a signed-in session (guests see chat too).
- INSERT / UPDATE / DELETE restricted to admins via the existing
  `admin_or_sec('live-chat')` helper (main admin OR an active secondary
  admin granted the new 'live-chat' permission).

## Notes
1. A default row (id=1, enabled=false, embed_code=null) is seeded so the
   admin editor has a row to UPDATE from the first load.
2. The 'live-chat' permission key is consumed by `admin_or_sec()` and
   must also be added to the in-app ADMIN_FEATURES list so secondary
   admins can be granted access via the Manage Admins screen.
3. Safe to re-run: uses IF NOT EXISTS for the table and drops policies
   before re-creating them.
*/

CREATE TABLE IF NOT EXISTS public.live_chat (
  id smallint PRIMARY KEY DEFAULT 1,
  embed_code text,
  enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT live_chat_single_row CHECK (id = 1)
);

ALTER TABLE public.live_chat ENABLE ROW LEVEL SECURITY;

INSERT INTO public.live_chat (id, enabled, embed_code)
VALUES (1, false, NULL)
ON CONFLICT (id) DO NOTHING;

-- ===================== POLICIES: live_chat =====================

DROP POLICY IF EXISTS "live_chat_select_public" ON public.live_chat;
CREATE POLICY "live_chat_select_public"
ON public.live_chat FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "live_chat_insert_admin" ON public.live_chat;
CREATE POLICY "live_chat_insert_admin"
ON public.live_chat FOR INSERT
TO authenticated
WITH CHECK (public.admin_or_sec('live-chat'));

DROP POLICY IF EXISTS "live_chat_update_admin" ON public.live_chat;
CREATE POLICY "live_chat_update_admin"
ON public.live_chat FOR UPDATE
TO authenticated
USING (public.admin_or_sec('live-chat'))
WITH CHECK (public.admin_or_sec('live-chat'));

DROP POLICY IF EXISTS "live_chat_delete_admin" ON public.live_chat;
CREATE POLICY "live_chat_delete_admin"
ON public.live_chat FOR DELETE
TO authenticated
USING (public.admin_or_sec('live-chat'));
