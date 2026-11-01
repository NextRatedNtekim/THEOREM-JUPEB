import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { clearAttempts, listAttempts, type AttemptSummary } from '../services/exams';
import { getSubjects } from '../services/content';
import { errorMessage } from '../lib/api';

/**
 * CBT attempt history — REAL, read from the CMS (`GET /api/mobile/exams`).
 *
 * The server records every attempt when it is started and scores it when
 * it is submitted, so history survives reinstalls and is identical across
 * devices. (It used to be an in-memory list that reset on every app
 * restart.) Only submitted attempts are listed here; in-progress ones
 * are not history yet.
 *
 * `refresh()` reloads — called automatically on sign-in and after every
 * submitted exam. History is cleared automatically on sign-out.
 */
export type CbtHistoryEntry = {
  id: string;
  /** 'practice' = Practice CBT (practice questions); 'exam' = JUPEB Exam Simulation (past questions). */
  mode: 'practice' | 'exam';
  subjectNames: string[];
  questionCount: number;
  correctCount: number;
  scorePercent: number;
  timeUsedSeconds: number;
  timeLimitSeconds: number;
  completedAt: number; // epoch ms
};

type CbtHistoryContextValue = {
  entries: CbtHistoryEntry[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  /** Deletes the history on the server too. */
  clearHistory: () => Promise<void>;
};

const CbtHistoryContext = createContext<CbtHistoryContextValue | null>(null);

function toEntry(a: AttemptSummary, subjectNameById: Map<string, string>): CbtHistoryEntry {
  const submitted = a.submittedAt ? new Date(a.submittedAt).getTime() : new Date(a.startedAt).getTime();
  const used = Math.max(0, Math.round((submitted - new Date(a.startedAt).getTime()) / 1000));
  const correct = a.score ?? 0;
  return {
    id: a.id,
    mode: a.kind === 'PRACTICE' ? 'practice' : 'exam',
    subjectNames: a.subjectId ? [subjectNameById.get(a.subjectId) ?? 'Subject'] : ['Mixed subjects'],
    questionCount: a.totalQuestions,
    correctCount: correct,
    scorePercent: a.totalQuestions > 0 ? Math.round((correct / a.totalQuestions) * 100) : 0,
    timeUsedSeconds: used,
    timeLimitSeconds: a.durationSeconds,
    completedAt: submitted,
  };
}

export function CbtHistoryProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const [entries, setEntries] = useState<CbtHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    if (!user) return;
    const mine = ++requestId.current;
    setLoading(true);
    try {
      const [attempts, subjects] = await Promise.all([listAttempts(), getSubjects().catch(() => [])]);
      if (mine !== requestId.current) return;
      const names = new Map(subjects.map((s) => [s.id, s.name]));
      setEntries(attempts.filter((a) => a.status === 'SUBMITTED').map((a) => toEntry(a, names)));
      setError(null);
    } catch (e) {
      if (mine === requestId.current) setError(errorMessage(e, 'Could not load your CBT history.'));
    } finally {
      if (mine === requestId.current) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (status === 'loading') return;
    if (!user) {
      requestId.current++;
      setEntries([]);
      setError(null);
      setLoading(false);
      return;
    }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, user?.id]);

  const clearHistory = useCallback(async () => {
    await clearAttempts();
    setEntries([]);
  }, []);

  const value = useMemo(
    () => ({ entries, loading, error, refresh, clearHistory }),
    [entries, loading, error, refresh, clearHistory]
  );

  return <CbtHistoryContext.Provider value={value}>{children}</CbtHistoryContext.Provider>;
}

export function useCbtHistory() {
  const ctx = useContext(CbtHistoryContext);
  if (!ctx) throw new Error('useCbtHistory must be used within CbtHistoryProvider');
  return ctx;
}
