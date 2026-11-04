import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useCbtHistory } from './CbtHistoryContext';
import { getSubjects, type QuestionImage } from '../services/content';
import { ApiError } from '../lib/api';
import { currentUserId, readPackPracticeMcq } from '../lib/offlinePacks';
import { enqueueAttempt, flushOfflineAttempts, newClientId } from '../lib/offlineAttempts';
import { revealAnswer as fetchRevealedAnswer, startExam, submitExam, type ExamQuestion, type ExamSource, type Letter } from '../services/exams';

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
  /**
   * Library practice: no countdown, no auto-submit, and each question has a
   * "Show answer" button. Practice only — never set for the Exam Simulation.
   */
  untimed?: boolean;
  /** Offline practice from a downloaded pack: graded on the phone and NOT saved to history. */
  local?: boolean;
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
  /** True once the student tapped "Show answer" (untimed practice). The choice is then locked. */
  revealed: boolean;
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
  /** Untimed practice: fetches and shows the current question's answer + explanation. Throws on failure. */
  revealCurrentAnswer: () => Promise<void>;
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
    revealed: false,
    images: q.images ?? [],
  };
}

export function CbtSessionProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { refresh: refreshHistory } = useCbtHistory();
  const [session, setSession] = useState<CbtSession | null>(null);
  /** Offline practice only: answers for the running local session, never sent to the screen until revealed/graded. */
  const localKey = useRef(new Map<string, { correctIndex: number; explanation: string | null; images: QuestionImage[] }>());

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
        // Untimed practice still needs a duration for the server; use the
        // maximum so it can never be flagged overtime in practice.
        durationSeconds: config.untimed ? 4 * 3600 : Math.min(4 * 3600, Math.max(60, config.timeLimitMinutes * 60)),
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

  /** Builds an untimed practice session from a downloaded pack. Resolves to the number of questions, 0 if none are downloaded. */
  const startLocalPractice = useCallback(async (config: CbtConfig) => {
    const pool = await readPackPracticeMcq({ subjectId: config.subjectIds[0], sectionId: config.sectionId, topicId: config.topicId });
    if (pool.length === 0) return 0;

    // Fisher–Yates, like the server's draw.
    const picked = [...pool];
    for (let i = picked.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }
    const chosen = picked.slice(0, Math.min(config.requestedQuestionCount, picked.length));

    const subjects = await getSubjects().catch(() => []);
    const nameOf = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Subject';

    localKey.current.clear();
    const questions: CbtQuestion[] = chosen.map((q) => {
      const options = [q.optionA, q.optionB, q.optionC, q.optionD].filter((o): o is string => !!o);
      localKey.current.set(q.id, {
        correctIndex: LETTERS.indexOf(q.correctOption as Letter),
        explanation: q.explanation,
        images: q.images as QuestionImage[],
      });
      return {
        id: q.id,
        subjectId: q.subjectId,
        subjectName: nameOf(q.subjectId),
        topicId: q.topicId,
        text: q.text,
        options,
        correctIndex: null,
        explanation: null,
        revealed: false,
        // Diagrams for the question and its options only; the explanation's come with the answer.
        images: (q.images as QuestionImage[]).filter((i) => i.slot !== 'EXPLANATION'),
      };
    });

    setSession({
      config: { ...config, local: true },
      attemptId: `local:${newClientId()}`,
      questions,
      answers: new Array(questions.length).fill(null),
      currentIndex: 0,
      startedAt: Date.now(),
      timeLimitSeconds: 0,
      submittedAt: null,
      score: null,
      overtime: false,
    });
    return questions.length;
  }, []);

  const startTopicPractice = useCallback(
    async ({ subjectId, sectionId, topicId }: { subjectId: string; sectionId?: string; topicId?: string }) => {
      const config: CbtConfig = {
        mode: 'practice',
        subjectIds: [subjectId],
        sectionId,
        topicId,
        requestedQuestionCount: 20,
        timeLimitMinutes: 30,
        untimed: true,
      };
      try {
        return await startSession(config);
      } catch (e) {
        // No connection: practise from the downloaded section instead.
        if (e instanceof ApiError && e.isOffline) {
          const started = await startLocalPractice(config);
          if (started > 0) return started;
        }
        throw e;
      }
    },
    [startSession, startLocalPractice]
  );

  const selectAnswer = useCallback((optionIndex: number) => {
    setSession((prev) => {
      if (!prev || prev.submittedAt) return prev;
      // Once the answer is shown the choice is locked.
      if (prev.questions[prev.currentIndex]?.revealed) return prev;
      const answers = [...prev.answers];
      answers[prev.currentIndex] = optionIndex;
      return { ...prev, answers };
    });
  }, []);

  const revealCurrentAnswer = useCallback(async () => {
    const current = session;
    if (!current || current.submittedAt || !current.config.untimed) return;
    const question = current.questions[current.currentIndex];
    if (!question || question.revealed) return;

    // Offline practice: the answer is already on the phone.
    if (current.config.local) {
      const key = localKey.current.get(question.id);
      if (!key) return;
      setSession((prev) => {
        if (!prev || prev.attemptId !== current.attemptId) return prev;
        return {
          ...prev,
          questions: prev.questions.map((q) =>
            q.id === question.id ? { ...q, correctIndex: key.correctIndex, explanation: key.explanation, revealed: true, images: key.images } : q
          ),
        };
      });
      return;
    }

    // May throw (offline, rate limit) — the screen shows the error.
    const result = await fetchRevealedAnswer(current.attemptId, question.id);
    const index = result.correctOption ? LETTERS.indexOf(result.correctOption) : -1;

    setSession((prev) => {
      if (!prev || prev.attemptId !== current.attemptId) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === question.id
            ? {
                ...q,
                correctIndex: index >= 0 ? index : null,
                explanation: result.explanation,
                revealed: true,
                images: result.images && result.images.length > 0 ? result.images : q.images,
              }
            : q
        ),
      };
    });
  }, [session]);

  const goToIndex = useCallback((index: number) => {
    setSession((prev) => (prev ? { ...prev, currentIndex: Math.max(0, Math.min(index, prev.questions.length - 1)) } : prev));
  }, []);

  const submit = useCallback(async () => {
    const current = session;
    if (!current || current.submittedAt) return;

    // Offline practice: grade on the phone for an instant result, then queue it. The CMS
    // re-grades it when the phone is back online and adds it to History and Analytics.
    if (current.config.local) {
      let score = 0;
      const graded = current.questions.map((q, i) => {
        const key = localKey.current.get(q.id);
        if (key && current.answers[i] === key.correctIndex) score++;
        return key ? { ...q, correctIndex: key.correctIndex, explanation: key.explanation, images: key.images } : q;
      });
      const finishedAt = Date.now();
      setSession((prev) => (prev && prev.attemptId === current.attemptId ? { ...prev, questions: graded, score, submittedAt: finishedAt } : prev));

      const userId = await currentUserId();
      if (userId) {
        await enqueueAttempt(userId, {
          clientId: current.attemptId.slice('local:'.length),
          subjectId: current.config.subjectIds[0],
          sectionId: current.config.sectionId,
          topicId: current.config.topicId,
          startedAt: new Date(current.startedAt).toISOString(),
          submittedAt: new Date(finishedAt).toISOString(),
          answers: current.questions.map((q, i) => ({
            questionId: q.id,
            selectedOption: current.answers[i] === null ? null : (LETTERS[current.answers[i] as number] ?? null),
          })),
        }).catch(() => {});
        // If we are in fact online (a weak signal can fail the start but not the upload), this lands now.
        flushOfflineAttempts(userId)
          .then((s) => {
            if (s.synced > 0) refreshHistory();
          })
          .catch(() => {});
      }
      return;
    }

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
    () => ({ session, startSession, startTopicPractice, selectAnswer, revealCurrentAnswer, goToIndex, submit, resetSession }),
    [session, startSession, startTopicPractice, selectAnswer, revealCurrentAnswer, goToIndex, submit, resetSession]
  );

  return <CbtSessionContext.Provider value={value}>{children}</CbtSessionContext.Provider>;
}

export function useCbtSession() {
  const ctx = useContext(CbtSessionContext);
  if (!ctx) throw new Error('useCbtSession must be used within CbtSessionProvider');
  return ctx;
}
