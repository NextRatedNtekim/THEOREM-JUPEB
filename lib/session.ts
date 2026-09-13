import { supabase } from './supabase';
import type { ProfileRow } from './database.types';

export const COMBINATION_SUBJECT_COUNT = 3;

/**
 * CHANGED: the original isProfileComplete() discarded the query's
 * `error` entirely and returned `false` whenever `data` came back
 * null — which happens both for "brand new user, no profile row yet"
 * AND "the request failed" (dropped connection right after sign-in,
 * RLS misconfiguration, etc.). Those are very different situations:
 * the first should route to onboarding, the second should tell the
 * user something went wrong rather than silently restart their setup.
 *
 * `checkProfileCompletion` distinguishes the two. `isProfileComplete`
 * is kept as a thin wrapper for any existing call site that only
 * wants a boolean and is fine treating a failed lookup as "not
 * complete" for a non-critical UI hint — new auth-flow call sites
 * should use `checkProfileCompletion` directly instead.
 */
export type ProfileCompletionResult =
  | { status: 'complete' }
  | { status: 'incomplete' }
  | { status: 'error'; error: string };

export async function checkProfileCompletion(userId: string): Promise<ProfileCompletionResult> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();

  if (error) {
    // PGRST116 = PostgREST's "no rows returned" from .single() — a
    // genuinely new user with no profile row yet is expected and is
    // NOT a failure; every other error code means the query itself
    // broke (network drop, RLS denial, etc.) and should be surfaced.
    if (error.code === 'PGRST116') return { status: 'incomplete' };
    return { status: 'error', error: error.message };
  }

  const row = data as ProfileRow | null;
  if (!row) return { status: 'incomplete' };

  const complete =
    !!row.academic_category &&
    !!row.university &&
    (row.subject_ids?.length ?? 0) === COMBINATION_SUBJECT_COUNT;

  return complete ? { status: 'complete' } : { status: 'incomplete' };
}

/**
 * Back-compat wrapper. Prefer `checkProfileCompletion` in new code so
 * callers can react to a lookup failure instead of it silently
 * collapsing into "incomplete".
 */
export async function isProfileComplete(userId: string): Promise<boolean> {
  const result = await checkProfileCompletion(userId);
  return result.status === 'complete';
}

/**
 * Shared post-auth routing decision, used by welcome/login/signup so
 * the same "what happens after a successful sign-in" logic doesn't
 * get re-implemented (and re-diverge) in four different screens.
 * Returns `null` when the lookup itself failed — the caller should
 * show an error rather than silently routing into onboarding.
 */
export function routeForCompletion(
  result: ProfileCompletionResult
): '/(tabs)' | '/combination/track' | null {
  if (result.status === 'complete') return '/(tabs)';
  if (result.status === 'incomplete') return '/combination/track';
  return null;
}
