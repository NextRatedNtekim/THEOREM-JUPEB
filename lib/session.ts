import { getCombinationState } from '../services/setup';

/**
 * Has this student finished setup? Decided by the CMS: they are complete
 * once they have a (locked) subject combination. Students who set theirs
 * before the CMS held combinations are imported by the CMS on this very
 * call, so they are recognised as complete without redoing anything.
 *
 * Asked directly (not through a context) so callers right after a sign-in
 * get a definitive answer instead of racing a context's own fetch.
 */
export async function isProfileComplete(_userId?: string): Promise<boolean> {
  try {
    return (await getCombinationState()).combination !== null;
  } catch {
    return false;
  }
}

export type ProfileCompletionResult = { status: 'complete' | 'incomplete' | 'error' };

/**
 * Same check, but tells a genuine server/network failure apart from an
 * actually-incomplete setup. A returning student who hits a network blip
 * at cold start must not be treated like a brand-new user and sent back
 * through setup — see app/index.tsx for how 'error' is handled (land in
 * the app).
 */
export async function checkProfileCompletion(_userId?: string): Promise<ProfileCompletionResult> {
  try {
    const { combination } = await getCombinationState();
    return { status: combination ? 'complete' : 'incomplete' };
  } catch {
    return { status: 'error' };
  }
}

/**
 * Where to send a signed-in user after auth, given their profile state.
 * Returns null for 'error' (the lookup itself failed) — callers should
 * land in the app instead of re-onboarding a returning student over a
 * transient network failure.
 *
 * FIX (Stage 4): auth-callback.tsx imported this and it didn't exist,
 * which broke the Google/OAuth return path at compile time.
 */
export function routeForCompletion(result: ProfileCompletionResult): '/(tabs)' | '/combination/track' | null {
  if (result.status === 'complete') return '/(tabs)';
  if (result.status === 'incomplete') return '/combination/track';
  return null;
}
