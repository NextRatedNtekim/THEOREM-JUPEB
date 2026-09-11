import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

/**
 * Real Supabase Auth (email + password). Google sign-in UI is kept
 * (see welcome.tsx) but not wired to real OAuth in this pass — that
 * needs its own Google Cloud / Supabase provider setup, which is
 * outside this task's scope.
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
  signInWithGoogle: () => void;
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

  const signInWithGoogle = useCallback(() => {
    // NOT IMPLEMENTED: real Google OAuth needs expo-auth-session +
    // a configured Google provider in the Supabase dashboard. Out of
    // scope for this pass (spec section 1 only asked for email+password).
    setError('Google sign-in is coming soon — please continue with email for now.');
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      user: session?.user ?? null,
      method: session?.user ? 'email' : null,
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
