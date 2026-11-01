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
