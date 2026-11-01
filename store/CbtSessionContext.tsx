import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useCbtHistory } from './CbtHistoryContext';
import { getSubjects, type QuestionImage } from '../services/content';
import { startExam, submitExam, type ExamQuestion, type ExamSource, type Letter } from '../services/exams';

/**
 * Active CBT session — REAL and server-driven.
 *
 * The CMS chooses the questions, keeps the answer key, scores the attempt
 * and stores it. The app only shows questions and sends selections. Two
 * consequences worth knowing:
 *  - `correctIndex`/`explanation` are null while the exam is running (the
 *    server never sends them before submission) and are filled in from the
 *    server's graded result once `submit()` succeeds.
 *  - Practice CBT draws PRACTICE questions; the JUPEB Exam Simulation
 *    draws PAST questions. They are never mixed.
 */
export type CbtConfig = {
  /** 'practice' → Practice CBT, 'exam' → JUPEB Exam Simulation. */
  mode: 'practice' | 'exam';
  subjectIds: string[];
  sectionId?: string;
  topicId?: string;
  requestedQuestionCount: number;
  timeLimitMinutes: number;
};

export type CbtQuestion = {
  id: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  text: string;
  options: string[];
  /** null until the server has graded the attempt. */
  correctIndex: number | null;
  explanation: string | null;
  /** Diagrams for the question, its options and (after grading) its explanation. */
  images: QuestionImage[];
};

export type CbtSession = {
  config: CbtConfig;
  attemptId: string;
  questions: CbtQuestion[];
  answers: (number | null)[];
  currentIndex: number;
  startedAt: number;
  timeLimitSeconds: number;
  submittedAt: number | null;
  /** Server-graded number of correct answers (null until submitted). */
  score: number | null;
  overtime: boolean;
};

type CbtSessionContextValue = {
  session: CbtSession | null;
  /** Starts an exam on the server. Resolves to the number of questions served. Throws ApiError. */
  startSession: (config: CbtConfig) => Promise<number>;
  /** Practice CBT scoped to one topic (or section). */
  startTopicPractice: (scope: { subjectId: string; sectionId?: string; topicId?: string }) => Promise<number>;
  selectAnswer: (optionIndex: number) => void;
  goToIndex: (index: number) => void;
  /** Sends answers for grading. Throws on failure; the session stays open so the student can retry. */
  submit: () => Promise<void>;
  resetSession: () => void;
};

const CbtSessionContext = createContext<CbtSessionContextValue | null>(null);

const LETTERS: Letter[] = ['A', 'B', 'C', 'D'];

function toCbtQuestion(q: ExamQuestion, subjectName: (id: string) => string): CbtQuestion {
  return {
    id: q.id,
    subjectId: q.subjectId,
    subjectName: subjectName(q.subjectId),
    topicId: q.topicId,
    text: q.text,
    options: [q.optionA, q.optionB, q.optionC, q.optionD].filter((o): o is string => !!o),
    correctIndex: null,
    explanation: null,
    images: q.images ?? [],
  };
}

export function CbtSessionProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { refresh: refreshHistory } = useCbtHistory();
  const [session, setSession] = useState<CbtSession | null>(null);

  // A different account must never inherit a half-finished exam.
  useEffect(() => {
    if (!user) setSession(null);
  }, [user]);

  const begin = useCallback(
    async (config: CbtConfig, input: Parameters<typeof startExam>[0]) => {
      const [started, subjects] = await Promise.all([startExam(input), getSubjects().catch(() => [])]);
      const nameOf = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Subject';
      const questions = started.questions.map((q) => toCbtQuestion(q, nameOf));
      setSession({
        config,
        attemptId: started.attemptId,
        questions,
        answers: new Array(questions.length).fill(null),
        currentIndex: 0,
        // Use the server's clock for the start so the timer matches what
        // the server will accept as "on time".
        startedAt: new Date(started.startedAt).getTime(),
        timeLimitSeconds: started.durationSeconds,
        submittedAt: null,
        score: null,
        overtime: false,
      });
      return questions.length;
    },
    []
  );

  const startSession = useCallback(
    async (config: CbtConfig) => {
      const source: ExamSource = config.mode === 'practice' ? 'PRACTICE' : 'PAST';
      const base = {
        source,
        questionCount: Math.min(100, Math.max(1, config.requestedQuestionCount)),
        durationSeconds: Math.min(4 * 3600, Math.max(60, config.timeLimitMinutes * 60)),
      };
      // One subject → a subject exam (optionally scoped to a section/topic).
      // Several subjects → a mixed exam restricted to the student's own subjects.
      const input =
        config.subjectIds.length === 1
          ? { ...base, mode: 'SUBJECT' as const, subjectId: config.subjectIds[0], sectionId: config.sectionId, topicId: config.topicId }
          : { ...base, mode: 'MIXED' as const, subjectIds: config.subjectIds };
      return begin(config, input);
    },
    [begin]
  );

  const startTopicPractice = useCallback(
    async ({ subjectId, sectionId, topicId }: { subjectId: string; sectionId?: string; topicId?: string }) => {
      const config: CbtConfig = {
        mode: 'practice',
        subjectIds: [subjectId],
        sectionId,
        topicId,
        requestedQuestionCount: 20,
        timeLimitMinutes: 30,
      };
      return startSession(config);
    },
    [startSession]
  );

  const selectAnswer = useCallback((optionIndex: number) => {
    setSession((prev) => {
      if (!prev || prev.submittedAt) return prev;
      const answers = [...prev.answers];
      answers[prev.currentIndex] = optionIndex;
      return { ...prev, answers };
    });
  }, []);

  const goToIndex = useCallback((index: number) => {
    setSession((prev) => (prev ? { ...prev, currentIndex: Math.max(0, Math.min(index, prev.questions.length - 1)) } : prev));
  }, []);

  const submit = useCallback(async () => {
    const current = session;
    if (!current || current.submittedAt) return;

    const answers = current.answers
      .map((selected, i) => (selected === null ? null : { questionId: current.questions[i].id, selectedOption: LETTERS[selected] }))
      .filter((a): a is { questionId: string; selectedOption: Letter } => a !== null);

    // May throw (offline, rate limit). Deliberately NOT caught here: the
    // screen shows the error and the session stays open for a retry — the
    // server accepts a re-submit and returns the same result if the first
    // attempt actually landed.
    const result = await submitExam(current.attemptId, answers);

    const byId = new Map(result.questions.map((q) => [q.id, q]));
    setSession((prev) => {
      if (!prev || prev.attemptId !== current.attemptId) return prev;
      return {
        ...prev,
        submittedAt: result.submittedAt ? new Date(result.submittedAt).getTime() : Date.now(),
        score: result.score ?? 0,
        overtime: result.overtime,
        questions: prev.questions.map((q) => {
          const graded = byId.get(q.id);
          if (!graded) return q;
          const index = graded.correctOption ? LETTERS.indexOf(graded.correctOption) : -1;
          return {
            ...q,
            correctIndex: index >= 0 ? index : null,
            explanation: graded.explanation,
            // The graded result carries the explanation's diagram too.
            images: graded.images && graded.images.length > 0 ? graded.images : q.images,
          };
        }),
      };
    });
    refreshHistory();
  }, [session, refreshHistory]);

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
