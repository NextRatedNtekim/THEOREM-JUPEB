import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { getQuestionsForSubjects, getQuestionsForTopic, type CbtQuestion } from '../services/content';
import { useCbtHistory } from './CbtHistoryContext';

/**
 * Active CBT session store — backs CBT Setup, Active Question,
 * Results, Exam Simulation. In-memory only; on submit, a summary is
 * hcanded to CbtHistoryContext before the session itself is cleared.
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
  answers: (number | null)[];
  currentIndex: number;
  startedAt: number;
  timeLimitSeconds: number;
  submittedAt: number | null;
};

type CbtSessionContextValue = {
  session: CbtSession | null;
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
  const { recordAttempt } = useCbtHistory();

  const beginWithQuestions = useCallback((questions: CbtQuestion[], config: CbtConfig) => {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    const used = shuffled.slice(0, config.requestedQuestionCount);
    const timeLimitMinutes = used.length;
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
    setSession((prev) => {
      if (!prev) return prev;
      const finalSession = { ...prev, submittedAt: Date.now() };
      recordAttempt(finalSession);
      return finalSession;
    });
  }, [recordAttempt]);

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
