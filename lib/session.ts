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
