/**
 * Remembers the most recent Paystack checkout for this app session so the
 * "payment delayed" screen can show the REAL reference and start time
 * (it used to print a hard-coded "THM-8827-PXQ · 3 min ago").
 */
let last: { reference: string; startedAt: number } | null = null;

export const setLastCheckout = (reference: string) => {
  last = { reference, startedAt: Date.now() };
};
export const getLastCheckout = () => last;
export const clearLastCheckout = () => {
  last = null;
};

/**
 * Two screens can watch for a payment to be confirmed (the "Connecting to
 * Paystack" screen and the page the student lands on when Paystack hands them
 * back). Whichever sees the result first takes this one-time claim and does
 * the navigation; the other then stays out of the way.
 */
let claimed = false;
export const resetConfirmationClaim = () => {
  claimed = false;
};
export const claimConfirmation = () => {
  if (claimed) return false;
  claimed = true;
  return true;
};
