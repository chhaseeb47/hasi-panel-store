import { createClient } from '@supabase/supabase-js';

// ============================================================
// Supabase client (singleton)
// Reads Vite env vars injected from .env (pre-populated).
// ============================================================

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
