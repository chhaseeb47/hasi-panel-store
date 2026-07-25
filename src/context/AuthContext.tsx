import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Profile, SecondaryAdmin } from '@/lib/types';

// ============================================================
// Auth context
// Wraps Supabase auth + profile + secondary-admin state.
// Exposes: session, profile, secAdmin, loading, signIn, signUp,
// signOut, refreshProfile.
// ============================================================

type Role = 'main_admin' | 'secondary_admin' | 'user';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  secAdmin: SecondaryAdmin | null;
  role: Role;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, whatsappNumber?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [secAdmin, setSecAdmin] = useState<SecondaryAdmin | null>(null);
  const [loading, setLoading] = useState(true);

  const role: Role = profile?.is_admin
    ? 'main_admin'
    : secAdmin
      ? 'secondary_admin'
      : 'user';

  // Fetch the profile + secondary-admin row for a given user id.
  async function loadProfile(uid: string) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    setProfile(prof as Profile | null);

    const { data: sec } = await supabase
      .from('secondary_admins')
      .select('*')
      .eq('auth_uid', uid)
      .maybeSingle();
    setSecAdmin(sec as SecondaryAdmin | null);
  }

  async function refreshProfile() {
    if (session?.user) await loadProfile(session.user.id);
  }

  useEffect(() => {
    // Bootstrap: get existing session, then load profile.
    // Use a short timeout so the UI can paint first paint immediately
    // rather than blocking on the async getSession round-trip.
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        loadProfile(data.session.user.id).finally(() => mounted && setLoading(false));
      } else {
        setLoading(false);
      }
    }).catch(() => mounted && setLoading(false));

    // Listen for auth changes. Wrap async work to avoid the
    // onAuthStateChange deadlock.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      (async () => {
        setSession(sess);
        if (sess?.user) {
          await loadProfile(sess.user.id);
        } else {
          setProfile(null);
          setSecAdmin(null);
        }
        setLoading(false);
      })();
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  }

  async function signUp(email: string, password: string, whatsappNumber?: string) {
    const options = whatsappNumber
      ? { data: { whatsapp_number: whatsappNumber } }
      : undefined;
    const { error } = await supabase.auth.signUp({ email, password, options });
    return { error: error ? error.message : null };
  }

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
    setSecAdmin(null);
    setSession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        secAdmin,
        role,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
