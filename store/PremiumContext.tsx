import React, { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react';

/**
 * Premium entitlement store. MOCK/in-memory only — per PRD section 13
 * and the roadmap doc, real entitlement must be verified server-side
 * (Supabase Edge Function + Paystack webhook), never trusted from a
 * local flag. activatePremium/resetPremium remain purely local mocks,
 * exactly as before.
 *
 * `syncFromServer` is new: it's a one-way hydration from the
 * `profiles.is_premium` column (see supabase/migrations/0001_init.sql)
 * so that if that flag is ever flipped server-side — for now only
 * manually in the Supabase dashboard, later by a real Paystack webhook
 * — the badge reflects it without needing the mock purchase flow.
 * It never overrides a local mock activation, and it's a no-op once
 * the value it already has matches, so it's safe to call on every
 * profile load.
 */
type PremiumContextValue = {
  isPremium: boolean;
  activatedAt: Date | null;
  expiresAt: Date | null;
  amountPaid: number;
  activatePremium: () => void;
  resetPremium: () => void;
  syncFromServer: (isPremiumOnServer: boolean) => void;
};

const PremiumContext = createContext<PremiumContextValue | null>(null);

const PREMIUM_PRICE_NGN = 4000;
const PREMIUM_DURATION_MONTHS = 9;

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [isPremium, setIsPremium] = useState(false);
  const [activatedAt, setActivatedAt] = useState<Date | null>(null);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const lastServerValue = useRef<boolean | null>(null);

  const activatePremium = useCallback(() => {
    const now = new Date();
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + PREMIUM_DURATION_MONTHS);
    setActivatedAt(now);
    setExpiresAt(expiry);
    setIsPremium(true);
  }, []);

  const resetPremium = useCallback(() => {
    setIsPremium(false);
    setActivatedAt(null);
    setExpiresAt(null);
  }, []);

  const syncFromServer = useCallback((isPremiumOnServer: boolean) => {
    if (lastServerValue.current === isPremiumOnServer) return;
    lastServerValue.current = isPremiumOnServer;
    if (isPremiumOnServer) {
      setIsPremium(true);
      // No expiry data comes from the DB yet (is_premium is a plain
      // boolean) — leave expiresAt unset rather than fabricate a date.
    } else {
      setIsPremium(false);
      setActivatedAt(null);
      setExpiresAt(null);
    }
  }, []);

  const value = useMemo(
    () => ({ isPremium, activatedAt, expiresAt, amountPaid: PREMIUM_PRICE_NGN, activatePremium, resetPremium, syncFromServer }),
    [isPremium, activatedAt, expiresAt, activatePremium, resetPremium, syncFromServer]
  );

  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}

export function usePremium() {
  const ctx = useContext(PremiumContext);
  if (!ctx) throw new Error('usePremium must be used within PremiumProvider');
  return ctx;
}
