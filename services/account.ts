import { apiFetch } from '../lib/api';

export type Me = { id: string; email: string | null; isPremium: boolean; premiumUntil: string | null };

/** The student's server-side status. Premium is decided by the CMS, never by a local flag. */
export const getMe = () => apiFetch<Me>('/api/mobile/me');

export type CheckoutSession = { authorizationUrl: string; reference: string; amountKobo: number };

/** Starts a real Paystack checkout. The CMS grants premium from Paystack's webhook, not from this call. */
export const startPremiumCheckout = () =>
  apiFetch<CheckoutSession>('/api/mobile/premium/checkout', { method: 'POST', body: JSON.stringify({}) });

export type VerifyStatus = 'granted' | 'already_processed' | 'not_successful' | 'unmatched_user' | 'underpaid';

/**
 * "I've paid — check it." The CMS asks Paystack directly whether this checkout
 * succeeded and grants premium if so, so unlocking doesn't depend on the webhook
 * arriving. Safe to call repeatedly.
 */
export const verifyPremiumPayment = (reference: string) =>
  apiFetch<{ status: VerifyStatus }>('/api/mobile/premium/verify', { method: 'POST', body: JSON.stringify({ reference }) });

/** Permanently deletes the account server-side (CMS data + sign-in account). */
export const deleteAccount = () => apiFetch<{ deleted: boolean }>('/api/mobile/me', { method: 'DELETE' });
