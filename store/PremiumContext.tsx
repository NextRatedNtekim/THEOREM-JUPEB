import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { ApiError } from '../lib/api';
import { checkoutInFlight, readPendingCheckouts, removePendingCheckout } from '../lib/checkout';
import { readCachedPremium, saveCachedPremium } from '../lib/premiumCache';
import { getMe, verifyPremiumPayment, type Me } from '../services/account';
import { useAuth } from './AuthContext';

/**
 * Premium entitlement — REAL, and decided by the CMS.
 *
 * Premium is granted only by the verified Paystack webhook (or manually by
 * an admin) and read from `GET /api/mobile/me`. The app never flips a
 * local flag: the old `activatePremium()` / `resetPremium()` mocks are
 * gone, because a client-side flag is exactly what must NOT be trusted.
 * (The CMS independently enforces premium on every locked section, so
 * even a tampered client can't unlock content.)
 *
 * `refresh()` re-reads the status — call it after a checkout returns.
 */
export const PREMIUM_PRICE_NGN = 4500;
export const PREMIUM_DURATION_MONTHS = 9;

/** Don't re-check saved payments more often than this (resume can fire repeatedly). */
const RECONCILE_MIN_GAP_MS = 20_000;

export type Payment = { reference: string; amountKobo: number; createdAt: string };

type PremiumContextValue = {
  loading: boolean;
  /** Set when the status couldn't be loaded; isPremium is then false. */
  error: string | null;
  isPremium: boolean;
  /** When access ends (null if never premium). */
  expiresAt: Date | null;
  /** When premium was last granted/extended. */
  activatedAt: Date | null;
  /** Amount of the most recent confirmed payment, in naira. */
  amountPaid: number;
  payments: Payment[];
  refresh: () => Promise<Me | null>;
};

const PremiumContext = createContext<PremiumContextValue | null>(null);

type ServerStatus = Me & { grantedAt?: string | null; payments?: Payment[] };

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const [data, setData] = useState<ServerStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const reconciling = useRef(false);
  const lastReconcile = useRef(0);

  const refresh = useCallback(async (): Promise<Me | null> => {
    if (!user) {
      setData(null);
      return null;
    }
    const mine = ++requestId.current;
    setLoading(true);
    try {
      const me = (await getMe()) as ServerStatus;
      if (mine !== requestId.current) return null; // a newer request (or sign-out) superseded this one
      setData(me);
      setError(null);
      saveCachedPremium(user.id, me.isPremium ? me.premiumUntil : null);
      return me;
    } catch (e) {
      // No connection: a student who was Premium when last online stays Premium (for up to
      // 7 days) so downloaded content and offline CBT keep working. Online checks decide again.
      if (e instanceof ApiError && e.isOffline) {
        const until = await readCachedPremium(user.id);
        if (until && mine === requestId.current) {
          setData((prev) => ({ ...(prev ?? { id: user.id, email: null }), isPremium: true, premiumUntil: until }) as ServerStatus);
          setError(null);
          return null;
        }
      }
      if (mine === requestId.current) setError('Could not check your subscription.');
      return null;
    } finally {
      if (mine === requestId.current) setLoading(false);
    }
  }, [user]);

  /**
   * Re-checks any payment that was started but never confirmed, e.g. because
   * the app was closed while the student was paying. Asks the CMS to verify
   * each saved Paystack reference (safe to repeat: the CMS answers
   * "already_processed" for one it has handled) and reloads premium status.
   * Premium is still only ever granted by the server.
   */
  const reconcilePending = useCallback(async () => {
    if (!user || reconciling.current) return;
    if (Date.now() - lastReconcile.current < RECONCILE_MIN_GAP_MS) return;
    reconciling.current = true;
    lastReconcile.current = Date.now();
    try {
      const pending = await readPendingCheckouts(user.id);
      let newlyGranted = false;
      for (const item of pending) {
        const result = await verifyPremiumPayment(item.reference).catch(() => null);
        if (!result) break; // offline / server hiccup: try again on the next launch or resume
        if (result.status === 'granted' || result.status === 'already_processed') {
          await removePendingCheckout(item.reference);
          if (result.status === 'granted') newlyGranted = true;
        } else if (result.status === 'underpaid' || result.status === 'unmatched_user') {
          // Paid but flagged for review: waiting won't fix it, so stop re-checking. Support resolves it.
          await removePendingCheckout(item.reference);
        }
        // 'not_successful': keep it; the checkout may still be completing (or was abandoned and will expire).
      }
      if (pending.length) {
        const me = await refresh();
        if (newlyGranted && me?.isPremium && !checkoutInFlight()) {
          Alert.alert('Premium unlocked', 'Your payment was confirmed and Premium is now active on your account.');
        }
      }
    } finally {
      reconciling.current = false;
    }
  }, [user, refresh]);

  // Coming back to the app (e.g. from the banking app) re-checks saved payments.
  useEffect(() => {
    if (!user) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reconcilePending();
    });
    return () => sub.remove();
  }, [user, reconcilePending]);

  useEffect(() => {
    if (status === 'loading') return;
    if (!user) {
      requestId.current++; // drop any in-flight response for the previous account
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }
    refresh();
    reconcilePending(); // app launch: settle any payment that was interrupted last time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, user?.id]);

  const value = useMemo<PremiumContextValue>(() => {
    const expiresAt = data?.premiumUntil ? new Date(data.premiumUntil) : null;
    const payments = data?.payments ?? [];
    return {
      loading,
      error,
      isPremium: data?.isPremium ?? false,
      expiresAt,
      activatedAt: data?.grantedAt ? new Date(data.grantedAt) : null,
      amountPaid: payments[0] ? payments[0].amountKobo / 100 : PREMIUM_PRICE_NGN,
      payments,
      refresh,
    };
  }, [data, loading, error, refresh]);

  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}

export function usePremium() {
  const ctx = useContext(PremiumContext);
  if (!ctx) throw new Error('usePremium must be used within PremiumProvider');
  return ctx;
}
