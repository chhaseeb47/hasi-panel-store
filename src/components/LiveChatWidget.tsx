import { useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { LiveChatConfig } from '@/lib/types';

// ============================================================
// LiveChatWidget — injects the admin-configured live chat
// snippet into the user panel only. Loads once per code
// fingerprint, cleans up the previous provider when the code
// changes, and forwards the logged-in user's ID to the chat
// provider so the admin can identify who is chatting.
//
// Guests (not signed in) load the chat normally without an ID.
// This component is NEVER rendered inside the admin panel.
// ============================================================

// Key the injected marker by the snippet hash so changing the
// provider re-mounts cleanly while identical edits stay deduped.
const LOADED_ATTR = 'data-hps-livechat';

// Track the last-injected code across mounts/HMR so React StrictMode
// double-invokes and re-renders never double-load the same snippet.
const loadedCodeRef: { code: string | null } = { code: null };

export function LiveChatWidget() {
  const { user, profile } = useAuth();
  const lastCodeRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    supabase
      .from('live_chat')
      .select('id, embed_code, enabled, updated_at')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        const cfg = data as LiveChatConfig | null;
        const code = cfg?.enabled ? (cfg.embed_code || '').trim() : '';
        if (!code) return;

        // Dedupe: skip if this exact code is already injected.
        if (loadedCodeRef.code === code) {
          applyUserIdentity(user?.id, profile?.user_id_seq);
          return;
        }

        // Clean up any previous live chat DOM before injecting a new one.
        cleanupPrevious();

        const container = document.createElement('div');
        container.setAttribute(LOADED_ATTR, 'true');
        container.style.display = 'contents';
        container.innerHTML = code;
        document.body.appendChild(container);

        // Execute any <script> tags in the snippet (innerHTML does not run them).
        container.querySelectorAll('script').forEach((oldScript) => {
          const newScript = document.createElement('script');
          for (let i = 0; i < oldScript.attributes.length; i++) {
            const attr = oldScript.attributes[i];
            newScript.setAttribute(attr.name, attr.value);
          }
          newScript.textContent = oldScript.textContent;
          oldScript.replaceWith(newScript);
        });

        loadedCodeRef.code = code;
        lastCodeRef.current = code;
        applyUserIdentity(user?.id, profile?.user_id_seq);
      });

    return () => {
      active = false;
    };
  }, [user?.id, profile?.user_id_seq]);

  return null;
}

// ============================================================
// Forward the logged-in user's identity to the chat provider.
// Supports the common providers' set-attribute APIs. Guests
// (no user id) are left untouched so they chat anonymously.
// ============================================================
function applyUserIdentity(authUid: string | undefined, userIdSeq: number | null | undefined) {
  if (!authUid) return; // guests chat anonymously

  // A short, admin-readable label combining the public User ID
  // (shown in the navbar) with the internal auth uid.
  const displayName = userIdSeq != null ? `User #${userIdSeq}` : `User ${authUid.slice(0, 8)}`;
  const tag = userIdSeq != null ? `#${userIdSeq}` : authUid;

  // Tawk.to
  const w = window as any;
  if (typeof w.Tawk_API?.setAttributes === 'function') {
    try {
      w.Tawk_API.setAttributes(
        { 'User ID': tag, 'User ID Seq': userIdSeq ?? '', 'Auth UID': authUid, name: displayName },
        (err: unknown) => {
          if (err) console.warn('[LiveChat] Tawk setAttributes failed', err);
        },
      );
    } catch {
      /* provider API may not be ready yet */
    }
  }

  // Crisp
  if (typeof w.$crisp?.push === 'function') {
    try {
      w.$crisp.push(['set', 'user:nickname', [displayName]]);
      w.$crisp.push(['set', 'session:data', [[['user_id', tag], ['auth_uid', authUid]]]]);
    } catch {
      /* noop */
    }
  }

  // Intercom
  if (typeof w.Intercom === 'function') {
    try {
      w.Intercom('update', { user_id: tag, name: displayName, 'Auth UID': authUid });
    } catch {
      /* noop */
    }
  }

  // LiveChat / LiveAgent
  if (typeof w.LiveChatWidget?.call === 'function') {
    try {
      w.LiveChatWidget.call('set_session_variables', { 'User ID': tag, 'Auth UID': authUid, name: displayName });
    } catch {
      /* noop */
    }
  }
}

// ============================================================
// Remove any DOM created by the previous live chat injection so
// switching providers (or disabling) does not stack widgets.
// ============================================================
function cleanupPrevious() {
  document.querySelectorAll(`[${LOADED_ATTR}]`).forEach((el) => el.remove());

  // Best-effort teardown of known provider globals to avoid duplicate
  // widgets when the snippet is replaced.
  const w = window as any;
  if (typeof w.Tawk_API?.shutdown === 'function') {
    try { w.Tawk_API.shutdown(); } catch { /* noop */ }
  }
  if (typeof w.$crisp?.push === 'function') {
    try { w.$crisp.push(['do', 'session:reset']); } catch { /* noop */ }
  }
  if (typeof w.Intercom === 'function') {
    try { w.Intercom('shutdown'); } catch { /* noop */ }
  }
  if (typeof w.LiveChatWidget?.call === 'function') {
    try { w.LiveChatWidget.call('destroy'); } catch { /* noop */ }
  }

  loadedCodeRef.code = null;
}
