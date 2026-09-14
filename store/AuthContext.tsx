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
 *
 * CHANGED (network/timeout/rate-limit hardening):
 *  - Every network call that used to be a bare `await supabase.auth.X()`
 *    is now wrapped in `withTimeout()` and a try/catch. Previously, a
 *    fully-offline device would make React Native's `fetch` throw
 *    (e.g. `TypeError: Network request failed`) with nothing catching
 *    it — the promise returned by signIn/signUp/etc. would reject
 *    instead of resolving to `{ error }`, so the calling screen's
 *    `setLoading(false)` was never reached and the spinner froze
 *    forever with no message shown.
 *  - `code` is now returned alongside `error` on every method so
 *    screens *can* show distinct UI for network vs timeout vs
 *    rate-limit vs a plain wrong-password case, without breaking any
 *    existing `if (error) { ... }` check (error is still always a
 *    string | null).
 *  - `signInWithEmail` now tracks failed attempts and imposes a
 *    temporary client-side cooldown after too many — this is a
 *    first line of defense alongside whatever rate limiting your
 *    Supabase project enforces server-side (check Dashboard →
 *    Authentication → Rate Limits too; this does not replace that).
 *  - `sendPasswordReset` now also has a minimum interval between
 *    requests, to stop a user (or a script) from spamming reset
 *    emails to an inbox.
 *  - `signUpWithEmail` and `sendPasswordReset` now pass a redirect URL
 *    so their emails actually deep-link back into the app instead of
 *    whatever the Supabase project's default Site URL is.
 *  - New `updatePassword` method for the reset-password screen to
 *    call once the user has followed the email link back into the app.
 */
type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
type AuthMethod = 'google' | 'email' | null;

/**
 * 'auth'         — a real Supabase auth error (wrong password, email
 *                  already registered, etc.) — safe to show as-is.
 * 'network'      — the request never reached the server (offline,
 *                  DNS failure, etc.)
 * 'timeout'      — the request was sent but took too long to respond
 *                  (e.g. very slow connection).
 * 'rate_limited' — blocked client-side before ever hitting the
 *                  network, because of too many recent attempts.
 * 'unknown'      — anything else unexpected.
 */
export type AuthErrorCode = 'auth' | 'network' | 'timeout' | 'rate_limited' | 'unknown';

type AuthResult = { error: string | null; code?: AuthErrorCode; retryAfterSeconds?: number };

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
  ) => Promise<AuthResult & { needsEmailConfirmation: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (newPassword: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_TIMEOUT_MS = 15_000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 30_000;
const MIN_RESET_INTERVAL_MS = 60_000;

class AuthTimeoutError extends Error {}

/** Races a Supabase call against a timeout so the UI never hangs forever. */
function withTimeout<T>(promise: Promise<T>, ms: number = AUTH_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new AuthTimeoutError('Request timed out')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * React Native's fetch throws `TypeError: Network request failed`
 * when there's no connectivity at all. This is deliberately a loose
 * string match rather than relying on a specific error class, since
 * the exact error shape can vary by RN/JS-engine version.
 */
function isNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('network error') ||
    msg.includes('the internet connection appears to be offline')
  );
}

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

/** Shared classification for anything thrown out of a withTimeout() call. */
function classifyThrown(err: unknown): AuthResult {
  if (err instanceof AuthTimeoutError) {
    return { error: 'Request timed out — check your connection and try again.', code: 'timeout' };
  }
  if (isNetworkError(err)) {
    return { error: 'No internet connection. Please check your network and try again.', code: 'network' };
  }
  return { error: 'Something went wrong. Please try again.', code: 'unknown' };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  // Client-side login throttling. Refs (not state) because updating
  // them must never trigger a re-render — they're read/written inside
  // callbacks, not rendered directly.
  const failedLoginAttempts = useRef(0);
  const loginLockoutUntil = useRef<number | null>(null);
  const lastResetRequestAt = useRef<number>(0);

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
    try {
      // Matches the deep link handled in (auth)/reset-password.tsx's
      // sibling flow — must also be registered in Supabase Dashboard →
      // Authentication → URL Configuration → Redirect URLs.
      const emailRedirectTo = Linking.createURL('auth-callback');
      const { data, error: signUpError } = await withTimeout(
        supabase.auth.signUp({ email, password, options: { emailRedirectTo } })
      );
      if (signUpError) {
        const message = friendlyAuthError(signUpError.message);
        setError(message);
        return { error: message, code: 'auth' as const, needsEmailConfirmation: false };
      }
      // If the Supabase project has "Confirm email" enabled, signUp
      // succeeds but returns no session until the user clicks the
      // confirmation link — the caller needs to know this so it
      // doesn't route the user into screens that require an
      // authenticated user.
      return { error: null, needsEmailConfirmation: !data.session };
    } catch (err) {
      const result = classifyThrown(err);
      setError(result.error);
      return { ...result, needsEmailConfirmation: false };
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setError(null);

    if (loginLockoutUntil.current && Date.now() < loginLockoutUntil.current) {
      const retryAfterSeconds = Math.ceil((loginLockoutUntil.current - Date.now()) / 1000);
      const message = `Too many failed attempts. Try again in ${retryAfterSeconds}s.`;
      setError(message);
      return { error: message, code: 'rate_limited' as const, retryAfterSeconds };
    }

    try {
      const { error: signInError } = await withTimeout(
        supabase.auth.signInWithPassword({ email, password })
      );
      if (signInError) {
        failedLoginAttempts.current += 1;
        if (failedLoginAttempts.current >= MAX_LOGIN_ATTEMPTS) {
          loginLockoutUntil.current = Date.now() + LOGIN_LOCKOUT_MS;
          failedLoginAttempts.current = 0;
        }
        const message = friendlyAuthError(signInError.message);
        setError(message);
        return { error: message, code: 'auth' as const };
      }
      failedLoginAttempts.current = 0;
      loginLockoutUntil.current = null;
      return { error: null };
    } catch (err) {
      const result = classifyThrown(err);
      setError(result.error);
      return result;
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    setError(null);

    const elapsed = Date.now() - lastResetRequestAt.current;
    if (lastResetRequestAt.current > 0 && elapsed < MIN_RESET_INTERVAL_MS) {
      const retryAfterSeconds = Math.ceil((MIN_RESET_INTERVAL_MS - elapsed) / 1000);
      const message = `Please wait ${retryAfterSeconds}s before requesting another reset email.`;
      setError(message);
      return { error: message, code: 'rate_limited' as const, retryAfterSeconds };
    }

    try {
      const redirectTo = Linking.createURL('reset-password');
      const { error: resetError } = await withTimeout(
        supabase.auth.resetPasswordForEmail(email, { redirectTo })
      );
      if (resetError) {
        const message = friendlyAuthError(resetError.message);
        setError(message);
        return { error: message, code: 'auth' as const };
      }
      lastResetRequestAt.current = Date.now();
      return { error: null };
    } catch (err) {
      const result = classifyThrown(err);
      setError(result.error);
      return result;
    }
  }, []);

  /**
   * Called from (auth)/reset-password.tsx after the user has followed
   * the emailed link back into the app and a session has been
   * established from its `code` param (see that screen for the
   * exchangeCodeForSession step — the same pattern signInWithGoogle
   * uses below, required because detectSessionInUrl is false).
   */
  const updatePassword = useCallback(async (newPassword: string) => {
    setError(null);
    try {
      const { error: updateError } = await withTimeout(
        supabase.auth.updateUser({ password: newPassword })
      );
      if (updateError) {
        const message = friendlyAuthError(updateError.message);
        setError(message);
        return { error: message, code: 'auth' as const };
      }
      return { error: null };
    } catch (err) {
      const result = classifyThrown(err);
      setError(result.error);
      return result;
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      // Must match a Redirect URL registered in Supabase Dashboard →
      // Authentication → URL Configuration (see chat for setup steps),
      // AND match the route registered at app/auth-callback.tsx.
      const redirectTo = Linking.createURL('auth-callback');

      const { data, error: oauthError } = await withTimeout(
        supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, skipBrowserRedirect: true },
        })
      );
      if (oauthError || !data?.url) {
        const message = friendlyAuthError(oauthError?.message);
        setError(message);
        return { error: message, code: 'auth' as const };
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

      // CHANGED: on Android, the redirect can arrive as a plain deep
      // link that app/auth-callback.tsx catches and exchanges instead
      // of this promise ever resolving with the URL (see that file's
      // comment for the full explanation). Whichever path wins the
      // race, check for a real session before deciding this failed or
      // was cancelled — otherwise a successful Android sign-in that
      // the *other* path already completed would incorrectly report
      // "cancelled" or an error back to the caller here.
      const { data: existingSession } = await supabase.auth.getSession();
      if (existingSession.session) {
        return { error: null };
      }

      if (result.type === 'cancel' || result.type === 'dismiss') {
        // User backed out of the Google screen — not a real error,
        // nothing to show.
        return { error: null };
      }
      if (result.type !== 'success' || !result.url) {
        const message = 'Google sign-in did not complete. Please try again.';
        setError(message);
        return { error: message, code: 'unknown' as const };
      }

      const code = new URL(result.url).searchParams.get('code');
      if (!code) {
        const message = 'Google sign-in did not return a valid response. Please try again.';
        setError(message);
        return { error: message, code: 'unknown' as const };
      }

      const { error: exchangeError } = await withTimeout(supabase.auth.exchangeCodeForSession(code));
      if (exchangeError) {
        // The code may already have been consumed by auth-callback.tsx
        // winning the race (a PKCE code is single-use) — re-check for
        // a session before treating this as a genuine failure.
        const { data: recheck } = await supabase.auth.getSession();
        if (recheck.session) {
          return { error: null };
        }
        const message = friendlyAuthError(exchangeError.message);
        setError(message);
        return { error: message, code: 'auth' as const };
      }
      return { error: null };
    } catch (err) {
      const result = classifyThrown(err);
      setError(result.error);
      return result;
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
      updatePassword,
      signInWithGoogle,
      signOut,
    }),
    [
      status,
      session,
      error,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      updatePassword,
      signInWithGoogle,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
