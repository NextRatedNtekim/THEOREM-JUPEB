import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

/** Study streak store. MOCK: in-memory, seeded 12 days / 80%. */
type StreakContextValue = {
  streakDays: number;
  dailyGoalProgress: number;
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
      if (prev < 1 && next >= 1) setStreakDays((days) => days + 1);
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
