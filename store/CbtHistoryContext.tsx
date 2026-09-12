import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { CbtSession } from './CbtSessionContext';

/**
 * CBT attempt history — records a summary of every submitted session
 * (Practice CBT or Exam Simulation). Powers CBT History (Screen 26)
 * and Analytics > Progress (Screen 27) for real, instead of decorative
 * numbers.
 *
 * MOCK/in-memory only — resets on app reload. Real attempts must be
 * scored and saved per PRD section 15 (offline-first, synced when
 * online); this is the seam a persistence layer replaces. Starts
 * empty for a fresh install — screens reading this should show an
 * honest empty state rather than fake data until attempts exist.
 */
export type CbtHistoryEntry = {
  id: string;
  mode: 'practice' | 'exam';
  subjectNames: string[];
  questionCount: number;
  correctCount: number;
  scorePercent: number;
  timeUsedSeconds: number;
  timeLimitSeconds: number;
  completedAt: number; // Date.now()
};

type CbtHistoryContextValue = {
  entries: CbtHistoryEntry[];
  recordAttempt: (session: CbtSession) => void;
  clearHistory: () => void;
};

const CbtHistoryContext = createContext<CbtHistoryContextValue | null>(null);

export function CbtHistoryProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<CbtHistoryEntry[]>([]);

  const recordAttempt = useCallback((session: CbtSession) => {
    if (!session.submittedAt) return;
    const correctCount = session.answers.filter((a, i) => a === session.questions[i].correctIndex).length;
    const entry: CbtHistoryEntry = {
      id: `attempt-${session.startedAt}`,
      mode: session.config.mode,
      subjectNames: Array.from(new Set(session.questions.map((q) => q.subjectName))),
      questionCount: session.questions.length,
      correctCount,
      scorePercent: session.questions.length > 0 ? Math.round((correctCount / session.questions.length) * 100) : 0,
      timeUsedSeconds: Math.round((session.submittedAt - session.startedAt) / 1000),
      timeLimitSeconds: session.timeLimitSeconds,
      completedAt: session.submittedAt,
    };
    setEntries((prev) => [entry, ...prev]);
  }, []);

  const clearHistory = useCallback(() => setEntries([]), []);

  const value = useMemo(() => ({ entries, recordAttempt, clearHistory }), [entries, recordAttempt, clearHistory]);

  return <CbtHistoryContext.Provider value={value}>{children}</CbtHistoryContext.Provider>;
}

export function useCbtHistory() {
  const ctx = useContext(CbtHistoryContext);
  if (!ctx) throw new Error('useCbtHistory must be used within CbtHistoryProvider');
  return ctx;
}
