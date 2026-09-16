import { supabase } from './supabase';
import type { ProfileRow } from './database.types';

export const COMBINATION_SUBJECT_COUNT = 3;

/**
 * Queries the profiles table directly (not through StudentProfileContext)
 * so callers right after a sign-in/sign-up action get a definitive answer
 * immediately, instead of racing the context's own async fetch.
 *
 * The `as ProfileRow` cast below works around a known @supabase/supabase-js
 * typing fragility where the generic `Database` inference collapses to
 * `never` in some large-project TS configurations — it does not affect
 * runtime behavior, only the compile-time type of `data`.
 */
export async function isProfileComplete(userId: string): Promise<boolean> {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
  const row = data as ProfileRow | null;
  if (!row) return false;
  return !!row.academic_category && !!row.university && (row.subject_ids?.length ?? 0) === COMBINATION_SUBJECT_COUNT;
}

export type ProfileCompletionResult = { status: 'complete' | 'incomplete' | 'error' };

/**
 * Same check as isProfileComplete, but tells a genuine DB/network
 * failure apart from an actually-incomplete profile. Without this, a
 * returning, fully-onboarded user who hits a network blip right at
 * cold start gets silently treated the same as a brand-new user and
 * routed back into combination/track — see app/index.tsx for how the
 * 'error' case is handled (land in the app rather than re-onboard a
 * real user over a transient failure).
 */
export async function checkProfileCompletion(userId: string): Promise<ProfileCompletionResult> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) return { status: 'error' };
  const row = data as ProfileRow | null;
  if (!row) return { status: 'error' };
  const complete = !!row.academic_category && !!row.university && (row.subject_ids?.length ?? 0) === COMBINATION_SUBJECT_COUNT;
  return { status: complete ? 'complete' : 'incomplete' };
}
