import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

/**
 * Premium entitlement store.
 *
 * MOCK/in-memory only — per PRD section 13 and the roadmap doc, real
 * entitlement must be verified server-side (Supabase Edge Function +
 * Paystack webhook), never trusted from a local flag. This exists so
 * the UI (Home banner visibility, Profile premium card, etc.) has
 * something real to read while the payment flow itself is pure UI
 * with simulated transitions (confirmed) ahead of real Paystack
 * integration.
 */
type PremiumContextValue = {
  isPremium: boolean;
  expiresAt: Date | null;
  amountPaid: number;
  activatePremium: () => void;
  resetPremium: () => void;
};

const PremiumContext = createContext<PremiumContextValue | null>(null);

const PREMIUM_PRICE_NGN = 4000;
const PREMIUM_DURATION_MONTHS = 9;

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [isPremium, setIsPremium] = useState(false);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);

  const activatePremium = useCallback(() => {
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + PREMIUM_DURATION_MONTHS);
    setExpiresAt(expiry);
    setIsPremium(true);
  }, []);

  const resetPremium = useCallback(() => {
    setIsPremium(false);
    setExpiresAt(null);
  }, []);

  const value = useMemo(
    () => ({ isPremium, expiresAt, amountPaid: PREMIUM_PRICE_NGN, activatePremium, resetPremium }),
    [isPremium, expiresAt, activatePremium, resetPremium]
  );

  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}

export function usePremium() {
  const ctx = useContext(PremiumContext);
  if (!ctx) throw new Error('usePremium must be used within PremiumProvider');
  return ctx;
}
