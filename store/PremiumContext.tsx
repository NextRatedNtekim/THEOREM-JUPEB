import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '../lib/api';
import { readCachedPremium, saveCachedPremium } from '../lib/premiumCache';
import { getMe, type Me } from '../services/account';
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
