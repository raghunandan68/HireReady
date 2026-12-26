import React, { createContext, useContext, useState, useEffect, useRef, ReactNode, useCallback } from 'react';
import { User } from '../services/api';
import { supabase, isSupabaseConfigured, getDashboardRedirectUrl, getGoogleRedirectUrl, googleClientId, isGoogleClientConfigured, GOOGLE_OAUTH_STATE_KEY } from '../services/supabase';
import type { Session } from '@supabase/supabase-js';

export type AuthResult =
  | { success: true; needsVerification?: false }
  | { success: true; needsVerification: true; email: string }
  | { success: false; error: string; needsVerification?: boolean; email?: string };

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (email: string, password: string, name: string) => Promise<AuthResult>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  completeGoogleLogin: (code: string) => Promise<{ success: boolean; error?: string }>;
  verifyEmailCode: (email: string, code: string) => Promise<{ success: boolean; error?: string }>;
  resendVerificationCode: (email: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Supabase Auth does not reject disposable domains by default, so temp-mail
// addresses (e.g. miaak.com from temp-mail.org) otherwise pass registration
// and only fail later, confusingly. Reject malformed + known disposable
// domains up front with a clear invalid-email message.
// NOTE: temp-mail services rotate domains; this list covers the common ones.
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'miaak.com', 'beykoo.com', 'acebote.com', 'nspremium.com', 'indoroot.com',
  'getslabel.com', 'poudong.com', 'suboys.com', 'woodsier.com', 'vegeox.com',
  'paydayzone.com', 'mailinator.com', 'guerrillamail.com', 'guerrillamailblock.com',
  'tempmail.com', 'temp-mail.org', '10minutemail.com', 'throwaway.email',
  'yopmail.com', 'fakeinbox.com', 'trashmail.com', 'mintemail.com',
  'mytemp.email', 'maildrop.cc', 'emailnator.com', 'dispostable.com',
  'mailnesia.com', 'tempinbox.com', 'sharklasers.com', 'grr.la',
]);

function validateEmail(email: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Invalid email address. Please check the email and try again.';
  }
  const domain = email.split('@')[1];
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain) || [...DISPOSABLE_EMAIL_DOMAINS].some((d) => domain.endsWith(`.${d}`))) {
    return 'Invalid email address — disposable/temporary emails are not accepted. Please use a permanent email (e.g. Gmail).';
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const syncingRef = useRef<string | null>(null);

  const persistAppUser = useCallback((appUser: User) => {
    setUser(appUser);
    localStorage.setItem('user', JSON.stringify(appUser));
  }, []);

  const syncSupabaseSession = useCallback(async (session: Session | null): Promise<User | null> => {
    if (!session?.access_token) return null;
    if (syncingRef.current === session.access_token) {
      const stored = localStorage.getItem('user');
      return stored ? (JSON.parse(stored) as User) : null;
    }
    syncingRef.current = session.access_token;
    try {
      const { authAPI } = await import('../services/api');
      const result = await authAPI.supabaseSync(session.access_token);
      if (result.success && result.user) {
        persistAppUser(result.user);
        return result.user;
      }
      return null;
    } catch {
      return null;
    } finally {
      syncingRef.current = null;
    }
  }, [persistAppUser]);

  useEffect(() => {
    let cancelled = false;

    const stored = localStorage.getItem('user');
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch { localStorage.removeItem('user'); }
    }

    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    // Handles the Google OAuth redirect-back (session arrives in the URL)
    // as well as a persisted Supabase session on a normal page load.
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      if (data.session) await syncSupabaseSession(data.session);
      if (!cancelled) setLoading(false);
    }).catch(() => { if (!cancelled) setLoading(false); });

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        await syncSupabaseSession(session);
      } else if (!localStorage.getItem('user')) {
        setUser(null);
      }
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, [syncSupabaseSession]);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    const emailError = validateEmail(cleanEmail);
    if (emailError) return { success: false, error: emailError };

    let supabaseError: string | null = null;
    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (!error && data.session) {
        const appUser = await syncSupabaseSession(data.session);
        if (appUser) return { success: true };
        supabaseError = 'Signed in, but account setup failed. Please try again.';
        // Session ok but backend sync failed — fall through to legacy check
      } else if (error && /email not confirmed/i.test(error.message)) {
        await supabase.auth.resend({ type: 'signup', email: cleanEmail });
        return { success: false, needsVerification: true, email: cleanEmail, error: 'Please verify your email with the code we sent you.' };
      } else if (error && !/invalid login credentials/i.test(error.message)) {
        supabaseError = error.message;
      }
      // Fall through: accounts created before Supabase Auth (legacy pusers)
      // have no auth.users row, so Supabase rejects them — backend still works.
    }
    try {
      const { authAPI } = await import('../services/api');
      const result = await authAPI.login(cleanEmail, password);
      if (result.success && result.user) {
        persistAppUser(result.user);
        return { success: true };
      }
      return { success: false, error: result.error || supabaseError || 'Invalid email or password' };
    } catch (err: any) {
      if (err.response?.data?.detail) return { success: false, error: err.response.data.detail };
      if (supabaseError) return { success: false, error: supabaseError };
      return { success: false, error: 'Connection error — could not reach the server. Please try again.' };
    }
  };

  const register = async (email: string, password: string, name: string): Promise<AuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    const emailError = validateEmail(cleanEmail);
    if (emailError) return { success: false, error: emailError };
    if (!isSupabaseConfigured) {
      try {
        const { authAPI } = await import('../services/api');
        const result = await authAPI.register(cleanEmail, password, name);
        return result.success ? { success: true } : { success: false, error: result.error || 'Registration failed' };
      } catch (err: any) {
        return { success: false, error: err.response?.data?.detail || 'Connection error' };
      }
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: getDashboardRedirectUrl(),
      },
    });
    if (error) {
      // GoTrue returns this opaque 500 when a DB trigger/constraint on
      // auth.users fails server-side (see supabase_fix_signup_trigger.sql).
      if (/database error saving new user/i.test(error.message)) {
        return {
          success: false,
          error: 'Could not create your account due to a server database error. Please try again in a moment, or use Continue with Google.',
        };
      }
      return {
        success: false,
        error: /email|invalid/i.test(error.message)
          ? `Invalid email address — ${error.message}`
          : error.message,
      };
    }

    // Email confirmation ON: no session yet — Supabase emailed a 6-digit code.
    // (Requires the confirmation template to contain {{ .Token }}; see README note in VerifyEmailPage.)
    if (!data.session) {
      return { success: true, needsVerification: true, email: cleanEmail };
    }
    // Confirmation OFF: session issued immediately.
    const appUser = await syncSupabaseSession(data.session);
    if (appUser) return { success: true };
    return { success: true, needsVerification: true, email: cleanEmail };
  };

  const verifyEmailCode = async (email: string, code: string) => {
    const cleanEmail = email.trim().toLowerCase();
    // 'signup' codes come from signUp/resend; 'email' from a signInWithOtp resend.
    let data = await supabase.auth.verifyOtp({ email: cleanEmail, token: code.trim(), type: 'signup' });
    if (data.error) {
      data = await supabase.auth.verifyOtp({ email: cleanEmail, token: code.trim(), type: 'email' });
    }
    if (data.error) return { success: false, error: data.error.message };
    if (data.data.session) {
      const appUser = await syncSupabaseSession(data.data.session);
      if (!appUser) return { success: false, error: 'Signed in, but account setup failed. Please try signing in.' };
    }
    return { success: true };
  };

  const resendVerificationCode = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { error } = await supabase.auth.resend({ type: 'signup', email: cleanEmail });
    if (error) {
      // Fallback: a fresh OTP sign-in email also carries a code.
      const { error: otpError } = await supabase.auth.signInWithOtp({ email: cleanEmail });
      if (otpError) return { success: false, error: otpError.message };
    }
    return { success: true };
  };

  const loginWithGoogle = async () => {
    // Direct-to-Google flow: redirect_uri is OUR origin (/auth/google/callback),
    // so Google's consent screen shows our domain — never supabase.co.
    // Falls back to Supabase OAuth only if VITE_GOOGLE_CLIENT_ID is unset.
    if (isGoogleClientConfigured && googleClientId) {
      const state = crypto.randomUUID();
      sessionStorage.setItem(GOOGLE_OAUTH_STATE_KEY, state);
      const params = new URLSearchParams({
        client_id: googleClientId,
        redirect_uri: getGoogleRedirectUrl(),
        response_type: 'code',
        scope: 'openid email profile',
        access_type: 'offline',
        prompt: 'select_account',
        state,
      });
      window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
      return { success: true }; // browser is redirecting to Google
    }
    if (!isSupabaseConfigured) return { success: false, error: 'Google sign-in is not configured (missing VITE_GOOGLE_CLIENT_ID).' };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getDashboardRedirectUrl(),
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) return { success: false, error: error.message };
    return { success: true }; // browser is redirecting to Google
  };

  const completeGoogleLogin = async (code: string) => {
    try {
      const { authAPI } = await import('../services/api');
      const result = await authAPI.googleLogin(code, getGoogleRedirectUrl());
      if (result.success && result.user) {
        persistAppUser(result.user);
        return { success: true };
      }
      return { success: false, error: result.error || 'Google sign-in failed' };
    } catch (err: any) {
      return { success: false, error: err.response?.data?.detail || 'Google sign-in failed. Please try again.' };
    }
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('interviewConfig');
    localStorage.removeItem('interviewState');
    if (isSupabaseConfigured) {
      supabase.auth.signOut().catch(() => {});
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, completeGoogleLogin, verifyEmailCode, resendVerificationCode, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
