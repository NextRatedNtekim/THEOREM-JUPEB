/**
 * Shared client-side validation for the auth screens.
 *
 * These are cheap, fast pre-checks that catch obviously-bad input
 * before it ever hits the network — they are NOT a substitute for
 * Supabase's own server-side validation, just a way to give the user
 * an instant, specific message instead of a round-trip error.
 */

// Deliberately simple — full RFC 5322 validation is not worth the
// complexity here. This catches the common "no @", "no domain",
// "trailing space" mistakes without rejecting valid edge-case emails.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Requires at least 8 characters, one letter, and one number.
 * This is intentionally not overly strict (no forced special
 * characters) — long-enough + not-purely-numeric stops the weakest
 * passwords without frustrating users. Tighten if your threat model
 * needs more.
 */
export function isStrongEnoughPassword(password: string): boolean {
  return (
    password.length >= MIN_PASSWORD_LENGTH &&
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

export function passwordRequirementsMessage(): string {
  return `Password must be at least ${MIN_PASSWORD_LENGTH} characters and include a letter and a number.`;
}

/**
 * Specific, honest message for the first thing wrong with a password, or
 * null when it passes. Each rule has its own message so the screen never
 * says "too short" about a password that is long enough.
 */
export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password)) return 'Password must include at least one letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  return null;
}
