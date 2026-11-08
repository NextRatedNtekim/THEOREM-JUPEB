/**
 * Exams (CBT) — server-driven. The CMS picks the questions, holds the
 * answer key, scores the attempt and keeps the history; the app only
 * displays questions, collects selections and shows the result.
 *
 * Practice CBT      → source 'PRACTICE' (practice questions)
 * JUPEB Exam Sim    → source 'PAST'     (authentic past questions)
 */
import { apiFetch, queryString } from '../lib/api';
import type { QuestionImage } from './content';

export type ExamSource = 'PAST' | 'PRACTICE';
export type Letter = 'A' | 'B' | 'C' | 'D';

export type ExamQuestion = {
  id: string;
  subjectId: string;
  topicId: string;
  year: number | null;
  text: string;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  position: number;
  images?: QuestionImage[];
};

export type StartedExam = {
  attemptId: string;
  mode: 'SUBJECT' | 'MIXED';
  source: ExamSource;
  sectionId: string | null;
  startedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  questions: ExamQuestion[];
};

export type StartExamInput = {
  mode: 'SUBJECT' | 'MIXED';
  source: ExamSource;
  subjectId?: string;
  /** MIXED only: the student's own subjects. */
  subjectIds?: string[];
  sectionId?: string;
  topicId?: string;
  questionCount: number;
  durationSeconds: number;
  /** LIBRARY = untimed Library practice (free on free sections). CBT (default) = Premium only. */
  origin?: 'LIBRARY' | 'CBT';
};

export function startExam(input: StartExamInput): Promise<StartedExam> {
  return apiFetch<StartedExam>('/api/mobile/exams/start', { method: 'POST', body: JSON.stringify(input) });
}

export type RevealedAnswer = {
  questionId: string;
  correctOption: Letter | null;
  explanation: string | null;
  images?: QuestionImage[];
};

/**
 * Practice only: asks the server for ONE question's correct option and
 * explanation before the attempt is submitted. The server refuses this for
 * Exam Simulation (past-question) attempts.
 */
export function revealAnswer(attemptId: string, questionId: string): Promise<RevealedAnswer> {
  return apiFetch<RevealedAnswer>(`/api/mobile/exams/${attemptId}/reveal`, {
    method: 'POST',
    body: JSON.stringify({ questionId }),
  });
}

export type ExamResultQuestion = {
  id: string;
  text: string;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  correctOption: Letter | null;
  explanation: string | null;
  selectedOption: Letter | null;
  isCorrect: boolean | null;
  images?: QuestionImage[];
};

export type ExamResult = {
  attemptId: string;
  score: number | null;
  totalQuestions: number;
  submittedAt: string | null;
  overtime: boolean;
  questions: ExamResultQuestion[];
};

/** Unanswered questions are simply omitted; the server scores them wrong. */
export function submitExam(attemptId: string, answers: { questionId: string; selectedOption: Letter }[]): Promise<ExamResult> {
  return apiFetch<ExamResult>(`/api/mobile/exams/${attemptId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ answers }),
  });
}

export type AttemptSummary = {
  id: string;
  mode: 'SUBJECT' | 'MIXED';
  subjectId: string | null;
  topicId: string | null;
  kind: ExamSource;
  sectionId: string | null;
  status: 'IN_PROGRESS' | 'SUBMITTED';
  score: number | null;
  totalQuestions: number;
  durationSeconds: number;
  startedAt: string;
  submittedAt: string | null;
};

export async function listAttempts(maxPages = 5): Promise<AttemptSummary[]> {
  const out: AttemptSummary[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const res = await apiFetch<{ attempts: AttemptSummary[]; hasNextPage: boolean }>(`/api/mobile/exams${queryString({ page })}`);
    out.push(...res.attempts);
    if (!res.hasNextPage) break;
  }
  return out;
}

export type Analytics = {
  overall: { totalAttempts: number; totalQuestionsAnswered: number; totalCorrect: number; accuracy: number };
  bySubject: { subjectId: string; subjectName: string; questionsAnswered: number; correct: number; accuracy: number }[];
  recentTrend: {
    attemptId: string;
    mode: 'SUBJECT' | 'MIXED';
    subjectId: string | null;
    subjectName: string | null;
    score: number | null;
    totalQuestions: number;
    accuracy: number;
    submittedAt: string | null;
  }[];
};

export const getAnalytics = () => apiFetch<Analytics>('/api/mobile/analytics');

/** Deletes the student's own exam history on the server. */
export const clearAttempts = () => apiFetch<{ deleted: number }>('/api/mobile/exams', { method: 'DELETE' });
