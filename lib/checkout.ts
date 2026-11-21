import AsyncStorage from '@react-native-async-storage/async-storage';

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

/**
 * Unconfirmed checkouts, kept on the phone.
 *
 * `last` above lives in memory only. If Android closes the app while the
 * student is in their banking app (very common), the reference was lost and
 * nothing ever re-checked the payment, so it depended entirely on Paystack's
 * webhook. Every checkout reference is now saved here BEFORE the Paystack page
 * opens, and PremiumContext verifies the saved ones on every app launch and
 * resume until the server confirms them. A reference is only removed once the
 * server has settled it (granted / already processed / needs support), or after
 * 48 hours.
 */
const PENDING_KEY = 'theorem:pending-checkouts';
const PENDING_MAX_AGE_MS = 48 * 60 * 60 * 1000;
const PENDING_MAX_KEPT = 10;

export type PendingCheckout = { userId: string; reference: string; startedAt: number };

async function loadPending(): Promise<PendingCheckout[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list)
      ? list.filter((p) => p && typeof p.userId === 'string' && typeof p.reference === 'string' && typeof p.startedAt === 'number')
      : [];
  } catch {
    return [];
  }
}

async function savePending(list: PendingCheckout[]): Promise<void> {
  try {
    if (list.length) await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(list));
    else await AsyncStorage.removeItem(PENDING_KEY);
  } catch {
    /* best effort */
  }
}

/** Remember a checkout that has started but is not confirmed yet. */
export async function addPendingCheckout(userId: string, reference: string): Promise<void> {
  const now = Date.now();
  const list = (await loadPending()).filter((p) => p.reference !== reference && now - p.startedAt < PENDING_MAX_AGE_MS);
  list.push({ userId, reference, startedAt: now });
  await savePending(list.slice(-PENDING_MAX_KEPT));
}

/** This student's unconfirmed checkouts, oldest first. Expired ones are dropped. */
export async function readPendingCheckouts(userId: string): Promise<PendingCheckout[]> {
  const all = await loadPending();
  const now = Date.now();
  const fresh = all.filter((p) => now - p.startedAt < PENDING_MAX_AGE_MS);
  if (fresh.length !== all.length) await savePending(fresh);
  return fresh.filter((p) => p.userId === userId);
}

/** The server has settled this payment (or it needs support): stop re-checking it. */
export async function removePendingCheckout(reference: string): Promise<void> {
  const list = await loadPending();
  const next = list.filter((p) => p.reference !== reference);
  if (next.length !== list.length) await savePending(next);
}

/**
 * How many Paystack screens are actively watching a payment right now. The
 * background re-check stays quiet (no pop-up) while one of them is, so the
 * student isn't told twice.
 */
let watchers = 0;
export function trackCheckoutInFlight(): () => void {
  watchers++;
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    watchers = Math.max(0, watchers - 1);
  };
}
export const checkoutInFlight = () => watchers > 0;
