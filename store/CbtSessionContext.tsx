import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { getQuestionsForSubjects, getQuestionsForTopic, type CbtQuestion } from '../services/content';

/**
 * Active CBT session store — backs Screens 15/16/17/19 (Setup, Active
 * Question, Results, Exam Simulation). In-memory only, cleared on
 * submit/back-to-CBT; per PRD section 15, real attempts must be scored
 * and saved (offline-first, synced later) — this is the local-session
 * seam that a persistence layer plugs into.
 *
 * Timer model: startedAt + timeLimitSeconds are fixed at session
 * start; screens compute "remaining" locally from elapsed time rather
 * than the store ticking a shared countdown, so there's a single
 * source of truth for "how much time was actually used" at submit.
 */
export type CbtConfig = {
  mode: 'practice' | 'exam';
  subjectIds: string[];
  topicMode?: 'specific' | 'random';
  requestedQuestionCount: number;
  timeLimitMinutes: number;
};

export type CbtSession = {
  config: CbtConfig;
  questions: CbtQuestion[];
  answers: (number | null)[]; // index-aligned with questions; null = unanswered
  currentIndex: number;
  startedAt: number;
  timeLimitSeconds: number;
  submittedAt: number | null;
};

type CbtSessionContextValue = {
  session: CbtSession | null;
  /** Returns the actual question count used (may be less than requested — mock data is limited). */
  startSession: (config: CbtConfig) => Promise<number>;
  startTopicPractice: (topicId: string) => Promise<number>;
  selectAnswer: (optionIndex: number) => void;
  goToIndex: (index: number) => void;
  submit: () => void;
  resetSession: () => void;
};

const CbtSessionContext = createContext<CbtSessionContextValue | null>(null);

export function CbtSessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<CbtSession | null>(null);

  const beginWithQuestions = useCallback((questions: CbtQuestion[], config: CbtConfig) => {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    const used = shuffled.slice(0, config.requestedQuestionCount);
    const timeLimitMinutes = used.length; // 1 question = 1 minute, matches PRD default scaling
    setSession({
      config,
      questions: used,
      answers: new Array(used.length).fill(null),
      currentIndex: 0,
      startedAt: Date.now(),
      timeLimitSeconds: Math.max(timeLimitMinutes, 1) * 60,
      submittedAt: null,
    });
    return used.length;
  }, []);

  const startSession = useCallback(
    async (config: CbtConfig) => {
      const pool = await getQuestionsForSubjects(config.subjectIds);
      return beginWithQuestions(pool, config);
    },
    [beginWithQuestions]
  );

  const startTopicPractice = useCallback(
    async (topicId: string) => {
      const pool = await getQuestionsForTopic(topicId);
      return beginWithQuestions(pool, {
        mode: 'practice',
        subjectIds: pool[0] ? [pool[0].subjectId] : [],
        requestedQuestionCount: pool.length,
        timeLimitMinutes: pool.length,
      });
    },
    [beginWithQuestions]
  );

  const selectAnswer = useCallback((optionIndex: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const answers = [...prev.answers];
      answers[prev.currentIndex] = optionIndex;
      return { ...prev, answers };
    });
  }, []);

  const goToIndex = useCallback((index: number) => {
    setSession((prev) => (prev ? { ...prev, currentIndex: index } : prev));
  }, []);

  const submit = useCallback(() => {
    setSession((prev) => (prev ? { ...prev, submittedAt: Date.now() } : prev));
  }, []);

  const resetSession = useCallback(() => setSession(null), []);

  const value = useMemo(
    () => ({ session, startSession, startTopicPractice, selectAnswer, goToIndex, submit, resetSession }),
    [session, startSession, startTopicPractice, selectAnswer, goToIndex, submit, resetSession]
  );

  return <CbtSessionContext.Provider value={value}>{children}</CbtSessionContext.Provider>;
}

export function useCbtSession() {
  const ctx = useContext(CbtSessionContext);
  if (!ctx) throw new Error('useCbtSession must be used within CbtSessionProvider');
  return ctx;
}
