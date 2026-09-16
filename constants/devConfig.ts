/**
 * DEV-ONLY SHORTCUTS. Every flag here must be off/empty before shipping
 * a real build — these exist purely to skip UI you're not working on
 * right now.
 */

/**
 * When both are set, onboarding's "Get Started"/"Skip" buttons sign in
 * with these credentials directly (via the real supabase.auth call —
 * this is not a fake session) instead of routing to the (auth) screens.
 * Real session, real RLS-scoped data, just no login UI in the way.
 *
 * Use a throwaway Supabase account you don't mind resetting — this
 * constant will end up visible to anyone who reads the app bundle.
 */
export const DEV_AUTO_SIGN_IN_EMAIL = '';
export const DEV_AUTO_SIGN_IN_PASSWORD = '';

/**
 * Skips splash's session-restore wait AND the entire
 * Splash → Onboarding → Auth flow, landing straight on the tabs.
 * Independent of the auto-sign-in flags above — this skips onboarding
 * too, which the auto-sign-in flags deliberately do not.
 */
export const DEV_SKIP_TO_TABS = false;
