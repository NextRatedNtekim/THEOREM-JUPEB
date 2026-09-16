import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from '../lib/supabase';

// Required once per app, at module scope, per expo-web-browser's own
// docs — it lets a pending openAuthSessionAsync() call resolve
// correctly when the OAuth browser redirects back into the app.
WebBrowser.maybeCompleteAuthSession();

/**
 * Real Supabase Auth: email + password, and Google via OAuth (PKCE).
 *
 * The Google flow: ask Supabase for its /authorize URL, open it in a
 * real browser tab (not a WebView — Google blocks sign-in inside
 * embedded WebViews), catch the redirect back to our own `theorem://`
 * scheme, then exchange the `code` it carries for a real session.
 * None of this trusts the client — Supabase itself verifies the
 * Google token server-side before ever issuing a session.
 *
 * `status` lets screens distinguish "still restoring the session"
 * from "definitely logged out" so the app never flashes the wrong
 * screen on cold start — see app/index.tsx.
 */
type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
type AuthMethod = 'google' | 'email' | null;

type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  method: AuthMethod;
  email: string | null;
  error: string | null;
  signUpWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Turns a raw Supabase error into something safe to show a user. */
function friendlyAuthError(message: string | undefined): string {
  if (!message) return 'Something went wrong. Please try again.';
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'An account with this email already exists.';
  }
  if (lower.includes('password') && lower.includes('least')) return 'Password is too short.';
  if (lower.includes('email') && lower.includes('invalid')) return 'Enter a valid email address.';
  if (lower.includes('network')) return 'Network error — check your connection and try again.';
  return message;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted.current) return;
      setSession(data.session);
      setStatus(data.session ? 'authenticated' : 'unauthenticated');
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted.current) return;
      setSession(newSession);
      setStatus(newSession ? 'authenticated' : 'unauthenticated');
    });

    return () => {
      mounted.current = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
    if (signUpError) {
      const message = friendlyAuthError(signUpError.message);
      setError(message);
      return { error: message, needsEmailConfirmation: false };
    }
    // If the Supabase project has "Confirm email" enabled, signUp
    // succeeds but returns no session until the user clicks the
    // confirmation link — the caller needs to know this so it doesn't
    // route the user into screens that require an authenticated user.
    return { error: null, needsEmailConfirmation: !data.session };
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      const message = friendlyAuthError(signInError.message);
      setError(message);
      return { error: message };
    }
    return { error: null };
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    setError(null);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email);
    if (resetError) {
      const message = friendlyAuthError(resetError.message);
      setError(message);
      return { error: message };
    }
    return { error: null };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      // Must match a Redirect URL registered in Supabase Dashboard →
      // Authentication → URL Configuration (see chat for setup steps).
      const redirectTo = Linking.createURL('auth-callback');

      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (oauthError || !data?.url) {
        const message = friendlyAuthError(oauthError?.message);
        setError(message);
        return { error: message };
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === 'cancel' || result.type === 'dismiss') {
        // User backed out of the Google screen — not a real error,
        // nothing to show.
        return { error: null };
      }
      if (result.type !== 'success' || !result.url) {
        const message = 'Google sign-in did not complete. Please try again.';
        setError(message);
        return { error: message };
      }

      const code = new URL(result.url).searchParams.get('code');
      if (!code) {
        const message = 'Google sign-in did not return a valid response. Please try again.';
        setError(message);
        return { error: message };
      }

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        const message = friendlyAuthError(exchangeError.message);
        setError(message);
        return { error: message };
      }
      return { error: null };
    } catch {
      const message = 'Google sign-in failed. Please try again.';
      setError(message);
      return { error: message };
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      user: session?.user ?? null,
      method: session?.user ? (session.user.app_metadata?.provider === 'google' ? 'google' : 'email') : null,
      email: session?.user?.email ?? null,
      error,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      signInWithGoogle,
      signOut,
    }),
    [status, session, error, signUpWithEmail, signInWithEmail, sendPasswordReset, signInWithGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
