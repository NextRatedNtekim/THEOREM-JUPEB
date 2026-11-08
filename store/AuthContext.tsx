import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { isAuthRetryableFetchError, type Session, type User } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from '../lib/supabase';
import { clearContentCache } from '../services/content';
import { registerForPush, unregisterPush } from '../lib/push';
import { clearAllSecureNotes } from '../lib/secureNotes';
import { clearAllOfflinePacks, currentUserId } from '../lib/offlinePacks';
import { clearOfflineAttempts, flushOfflineAttempts } from '../lib/offlineAttempts';
import { clearCachedPremium } from '../lib/premiumCache';
import { clearSetupComplete } from '../lib/session';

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
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  /** Signs out of this device and wipes everything cached for the account. */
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

    // FIX (stay signed in): getSession() refreshes an expired access token
    // over the network. On a slow/flaky connection that refresh can fail
    // with a *retryable* error even though the stored login is perfectly
    // good — and the old code took the resulting null session as "signed
    // out". Retry a couple of times before concluding anything, and stay in
    // 'loading' meanwhile (the splash waits for it).
    (async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (!mounted.current) return;
        if (data.session) {
          setSession(data.session);
          setStatus('authenticated');
          return;
        }
        if (!sessionError || !isAuthRetryableFetchError(sessionError)) break; // genuinely no session
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }
      if (!mounted.current) return;
      setStatus((prev) => (prev === 'authenticated' ? prev : 'unauthenticated'));
    })();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted.current) return;
      // An INITIAL_SESSION with no session can just mean the startup refresh
      // failed over the network; the bootstrap above decides that case.
      if (event === 'INITIAL_SESSION' && !newSession) return;
      setSession(newSession);
      setStatus(newSession ? 'authenticated' : 'unauthenticated');
    });

    return () => {
      mounted.current = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;
  useEffect(() => {
    if (userId) registerForPush();
  }, [userId]);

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
    // FIX: without redirectTo the reset email linked to the Supabase site
    // URL, so the in-app Reset Password screen could never be reached.
    // Must be listed under Authentication → URL Configuration → Redirect URLs.
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: Linking.createURL('reset-password'),
    });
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

  // FIX: reset-password.tsx called updatePassword() but AuthContext never
  // exposed it (a compile error, and the screen could not finish).
  const updatePassword = useCallback(async (newPassword: string) => {
    setError(null);
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) {
      const message = friendlyAuthError(updateError.message);
      setError(message);
      return { error: message };
    }
    return { error: null };
  }, []);

  /**
   * Functional sign-out. Order matters:
   *  1. detach this device from push notifications (needs the live token),
   *  2. drop the cached CMS content (it carries this student's lock flags),
   *  3. end the Supabase session; if that fails (offline), still clear the
   *     local session so the student is never stuck "signed in" on a
   *     device they meant to sign out of.
   * Every per-user store resets when `user` becomes null, and the root
   * AuthGate (app/_layout.tsx) sends the student back to the welcome
   * screen — so this works from any screen, and also when a session
   * expires on its own.
   */
  const signOut = useCallback(async () => {
    setError(null);
    await unregisterPush();
    // Practice finished offline and not uploaded yet: give it a few seconds to go through
    // before this account's data is wiped from the phone.
    const uid = await currentUserId();
    if (uid) await Promise.race([flushOfflineAttempts(uid).catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
    clearContentCache();
    await clearSetupComplete();
    // Downloaded study notes belong to the signed-in account: remove them so the next
    // person to use this phone (or a lapsed subscriber) can't read them.
    await clearAllSecureNotes();
    // Same for downloaded questions (offline packs).
    await clearAllOfflinePacks();
    await clearOfflineAttempts();
    await clearCachedPremium();
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) await supabase.auth.signOut({ scope: 'local' });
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
      updatePassword,
      signInWithGoogle,
      signOut,
    }),
    [status, session, error, signUpWithEmail, signInWithEmail, sendPasswordReset, updatePassword, signInWithGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
