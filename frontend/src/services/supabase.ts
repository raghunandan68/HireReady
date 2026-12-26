import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  console.warn('[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set — Google & OTP auth disabled');
}

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = createClient(url ?? 'https://placeholder.supabase.co', anonKey ?? 'placeholder-anon-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function getDashboardRedirectUrl(): string {
  return `${window.location.origin}/dashboard`;
}

// Direct Google OAuth (bypasses Supabase): Google only ever sees our own
// origin as the redirect target, so its consent screen shows our domain —
// never `<ref>.supabase.co`. This URI must be allow-listed verbatim in
// Google Cloud Console → OAuth client → Authorized redirect URIs.
export function getGoogleRedirectUrl(): string {
  return `${window.location.origin}/auth/google/callback`;
}

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
export const isGoogleClientConfigured = Boolean(googleClientId && !googleClientId.startsWith('PASTE_'));
export const GOOGLE_OAUTH_STATE_KEY = 'google_oauth_state';
