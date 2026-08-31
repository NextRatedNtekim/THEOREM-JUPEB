import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

/**
 * Study streak store.
 *
 * Confirmed as a real feature to build (not in the PRD, but approved).
 * Semantics implemented here (my interpretation, since none was
 * specified — flag if this should work differently):
 *   - `streakDays`: consecutive days with at least one recorded study
 *     activity (opening a note, finishing a CBT, etc.)
 *   - `dailyGoalProgress`: 0-1 progress toward a daily activity goal
 *     (drives the ring shown on Home) — resets each new day
 *
 * MOCK: seeded with the values shown in the Home mockup (12 days, 80%)
 * and held in memory only. No day-rollover, timezone handling, or
 * persistence yet — those need a real "what counts as a day" decision
 * plus backend/local storage once this moves past mock data.
 */
type StreakContextValue = {
  streakDays: number;
  dailyGoalProgress: number; // 0-1
  recordActivity: (amount?: number) => void;
};

const StreakContext = createContext<StreakContextValue | null>(null);

const MOCK_INITIAL_STREAK_DAYS = 12;
const MOCK_INITIAL_PROGRESS = 0.8;

export function StreakProvider({ children }: { children: React.ReactNode }) {
  const [streakDays, setStreakDays] = useState(MOCK_INITIAL_STREAK_DAYS);
  const [dailyGoalProgress, setDailyGoalProgress] = useState(MOCK_INITIAL_PROGRESS);

  const recordActivity = useCallback((amount: number = 0.1) => {
    setDailyGoalProgress((prev) => {
      const next = Math.min(1, prev + amount);
      // Crossing 100% for the first time today extends the streak.
      if (prev < 1 && next >= 1) {
        setStreakDays((days) => days + 1);
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ streakDays, dailyGoalProgress, recordActivity }),
    [streakDays, dailyGoalProgress, recordActivity]
  );

  return <StreakContext.Provider value={value}>{children}</StreakContext.Provider>;
}

export function useStreak() {
  const ctx = useContext(StreakContext);
  if (!ctx) throw new Error('useStreak must be used within StreakProvider');
  return ctx;
}
