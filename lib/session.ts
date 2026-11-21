import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCombinationState } from '../services/setup';
import { readPersistedSession, supabase } from './supabase';

/**
 * Local "this student finished setup" marker.
 *
 * A combination is LOCKED once confirmed (it can only change through an
 * admin-approved request), so "setup complete" can never flip back to
 * "incomplete" for the same account. Remembering it on the device means a
 * returning student is routed straight into the app on every cold start,
 * with no network round-trip — and a slow connection, a Vercel cold start
 * or a dropped request can no longer make the app think they are a new
 * signup and send them through combination setup again.
 *
 * Stores the user id (not a bare boolean) so a different account on the
 * same phone never inherits it. Cleared on sign out.
 */
const SETUP_DONE_KEY = 'theorem:setup-complete-user';

export async function markSetupComplete(userId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(SETUP_DONE_KEY, userId);
  } catch {
    /* best-effort cache */
  }
}

export async function clearSetupComplete(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SETUP_DONE_KEY);
  } catch {
    /* best-effort cache */
  }
}

async function isSetupCompleteCached(userId: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(SETUP_DONE_KEY)) === userId;
  } catch {
    return false;
  }
}

export type ProfileCompletionResult = { status: 'complete' | 'incomplete' | 'error' };

/**
 * Has this student finished setup? Answered from the device marker when
 * present; otherwise asked of the CMS (students who set theirs before the
 * CMS held combinations are imported by the CMS on this very call).
 *
 * Tells a genuine server/network failure ('error') apart from an
 * actually-incomplete setup ('incomplete'). Only 'incomplete' may ever
 * send a student into combination setup.
 */
export async function checkProfileCompletion(userId?: string): Promise<ProfileCompletionResult> {
  if (userId && (await isSetupCompleteCached(userId))) return { status: 'complete' };
  try {
    const { combination } = await getCombinationState();
    if (combination) {
      if (userId) await markSetupComplete(userId);
      return { status: 'complete' };
    }
    return { status: 'incomplete' };
  } catch {
    return { status: 'error' };
  }
}

/**
 * Should this signed-in student skip combination setup?
 *
 * FIX: this used to return false when the lookup FAILED, so any network
 * blip right after login sent an existing student through combination
 * setup again (where saving then fails with COMBINATION_LOCKED). A failed
 * lookup now counts as "don't force setup" — only a definite 'incomplete'
 * answer does.
 */
export async function isProfileComplete(userId?: string): Promise<boolean> {
  const result = await checkProfileCompletion(userId);
  return result.status !== 'incomplete';
}

/**
 * Where to send a signed-in user after auth, given their profile state.
 * Returns null for 'error' (the lookup itself failed) — callers should
 * land in the app instead of re-onboarding a returning student over a
 * transient network failure.
 */
export function routeForCompletion(result: ProfileCompletionResult): '/(tabs)' | '/combination/track' | null {
  if (result.status === 'complete') return '/(tabs)';
  if (result.status === 'incomplete') return '/combination/track';
  return null;
}

/**
 * The signed-in user's id, read from the LOCAL session (no network).
 *
 * Login screens used to call supabase.auth.getUser() right after signing in.
 * That is a network request: when it failed on a weak connection, a student
 * who had just logged in successfully was treated as "no user" and pushed
 * through combination setup (or left stuck on the login screen).
 */
export async function getLocalUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user?.id) return data.session.user.id;
  } catch {
    /* fall through to the raw stored session */
  }
  return (await readPersistedSession())?.user?.id ?? null;
}

/**
 * "Has this device already shown the intro slides?" Kept across sign-outs on
 * purpose: a signed-out student should land on the sign-in options, not be
 * sent through the intro again on every cold start.
 */
const ONBOARDING_SEEN_KEY = 'theorem:onboarding-seen';

export async function markOnboardingSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, '1');
  } catch {
    /* best-effort */
  }
}

export async function hasSeenOnboarding(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_SEEN_KEY)) === '1';
  } catch {
    return false;
  }
}
