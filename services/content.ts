/**
 * Content service — the single seam between screens and academic
 * content. Everything here is REAL: it reads the THEOREM CMS through
 * `/api/mobile/*`. (It used to return mock data from /data/mock*.ts;
 * those files are gone.)
 *
 * Hierarchy: Subject → Section (001–004) → Topic → Notes / Past
 * Questions / Practice Questions. Past and Practice are separate
 * categories and are never mixed.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError, apiFetch, queryString } from '../lib/api';
import { readPackPastYears, readPackQuestions, readPackQuestionsByIds } from '../lib/offlinePacks';


export type TopicCounts = { pastMcq: number; pastTheory: number; practiceMcq: number; practiceTheory: number };
export type Topic = { id: string; name: string; slug: string; /** Position in the course outline (null = not numbered yet). The server already returns topics in this order. */ number?: number | null; sectionId: string; counts: TopicCounts };
export type Section = {
  id: string;
  number: string;
  /** Display code, e.g. "CHE 001". */
  code: string;
  title: string;
  isPremium: boolean;
  /** True when THIS student can't open it (premium section, free account). */
  locked: boolean;
  noteCount: number;
  counts: TopicCounts;
  topics: Topic[];
};
export type Subject = {
  id: string;
  name: string;
  slug: string;
  /** Course code, e.g. "CHE". Falls back to the first letters of the name. */
  code: string;
  sections: Section[];
  /** Every topic across all sections of this subject. */
  topics: Topic[];
};

type RawSubjectsResponse = {
  isPremium: boolean;
  subjects: {
    id: string;
    name: string;
    slug: string;
    courseCode: string | null;
    sections: {
      id: string;
      number: string;
      code: string;
      title: string;
      isPremium: boolean;
      locked: boolean;
      noteCount: number;
      counts: TopicCounts;
      topics: { id: string; name: string; slug: string; number?: number | null; counts: TopicCounts }[];
    }[];
  }[];
};

export type SubjectsPayload = { subjects: Subject[]; isPremium: boolean };

// Small in-memory cache so moving between tabs doesn't refetch the whole
// hierarchy each time. Cleared on sign-out (see clearContentCache) so one
// student's `locked` flags can never leak to the next account.
const CACHE_TTL_MS = 60_000;
let cache: { at: number; data: SubjectsPayload } | null = null;
let inflight: Promise<SubjectsPayload> | null = null;

/** The last hierarchy the server sent, kept on the device so the Library opens offline. */
const SUBJECTS_KEY = 'theorem:subjects-payload';

export function clearContentCache() {
  cache = null;
  inflight = null;
  AsyncStorage.removeItem(SUBJECTS_KEY).catch(() => {});
}

function shape(raw: RawSubjectsResponse): SubjectsPayload {
  const subjects: Subject[] = raw.subjects.map((s) => {
    const code = (s.courseCode ?? s.name.replace(/[^A-Za-z]/g, '').slice(0, 3)).toUpperCase();
    const sections: Section[] = s.sections.map((sec) => ({
      ...sec,
      topics: sec.topics.map((t) => ({ ...t, sectionId: sec.id })),
    }));
    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      code,
      sections,
      topics: sections.flatMap((sec) => sec.topics),
    };
  });
  return { subjects, isPremium: raw.isPremium };
}

export async function getSubjectsPayload(force = false): Promise<SubjectsPayload> {
  if (!force && cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.data;
  if (!force && inflight) return inflight;
  inflight = apiFetch<RawSubjectsResponse>('/api/mobile/subjects')
    .then((raw) => {
      const data = shape(raw);
      cache = { at: Date.now(), data };
      AsyncStorage.setItem(SUBJECTS_KEY, JSON.stringify(raw)).catch(() => {});
      return data;
    })
    .catch(async (e) => {
      // No connection: fall back to the last copy so downloaded content stays reachable.
      if (e instanceof ApiError && e.isOffline) {
        try {
          const saved = await AsyncStorage.getItem(SUBJECTS_KEY);
          if (saved) return shape(JSON.parse(saved) as RawSubjectsResponse);
        } catch {
          // fall through to the original error
        }
      }
      throw e;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export async function getSubjects(force = false): Promise<Subject[]> {
  return (await getSubjectsPayload(force)).subjects;
}

/**
 * Resolves ids stored on a profile against the live subject list. Profiles
 * saved before the CMS integration hold slug-style ids ("biology"), newer
 * ones hold the CMS uuid — accept both so no existing student loses their
 * combination.
 */
export function resolveSubjects(storedIds: string[], subjects: Subject[]): Subject[] {
  const out: Subject[] = [];
  for (const id of storedIds) {
    const found = subjects.find((s) => s.id === id || s.slug === id);
    if (found && !out.includes(found)) out.push(found);
  }
  return out;
}

export function findSubject(subjects: Subject[], id: string | undefined): Subject | undefined {
  return id ? subjects.find((s) => s.id === id) : undefined;
}

export function findSection(subjects: Subject[], sectionId: string | undefined) {
  if (!sectionId) return undefined;
  for (const subject of subjects) {
    const section = subject.sections.find((s) => s.id === sectionId);
    if (section) return { subject, section };
  }
  return undefined;
}

export function findTopic(subjects: Subject[], topicId: string | undefined) {
  if (!topicId) return undefined;
  for (const subject of subjects) {
    for (const section of subject.sections) {
      const topic = section.topics.find((t) => t.id === topicId);
      if (topic) return { subject, section, topic };
    }
  }
  return undefined;
}

// ───────────── Study notes (files, per section) ─────────────

export type StudyNote = {
  id: string;
  subjectId: string;
  sectionId: string;
  topicId: string | null;
  title: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  isPremium: boolean;
  locked: boolean;
  /** The in-app reader shows PDFs only; anything else can't be opened. */
  viewable: boolean;
  updatedAt: string;
};

export async function getNotes(params: { subjectId?: string; sectionId?: string; topicId?: string }): Promise<StudyNote[]> {
  const out: StudyNote[] = [];
  for (let page = 1; page <= 10; page++) {
    const res = await apiFetch<{ notes: StudyNote[]; hasNextPage: boolean }>(`/api/mobile/notes${queryString({ ...params, page })}`);
    out.push(...res.notes);
    if (!res.hasNextPage) break;
  }
  return out;
}

export type NoteDownloadInfo = { url: string; expiresInSeconds: number; title: string; fileType: string; fileSize: number; updatedAt: string };

/**
 * A 60-second link for the app's downloader. It is never shown to the
 * student or opened in a browser — see lib/secureNotes.ts. Throws
 * ApiError(403, PREMIUM_REQUIRED) if the note's section is locked.
 */
export function getNoteDownloadInfo(noteId: string): Promise<NoteDownloadInfo> {
  return apiFetch<NoteDownloadInfo>(`/api/mobile/notes/${noteId}/download`);
}

// ───────────── Questions ─────────────

export type ImageSlot = 'QUESTION' | 'OPTION_A' | 'OPTION_B' | 'OPTION_C' | 'OPTION_D' | 'EXPLANATION';
/** A diagram. `url` is signed and expires after about an hour — don't persist it. */
export type QuestionImage = { id: string; slot: ImageSlot; url: string; fileName: string; position: number };

export type QuestionKind = 'PAST' | 'PRACTICE';
export type QuestionType = 'MCQ' | 'THEORY';

export type Question = {
  id: string;
  subjectId: string;
  topicId: string;
  sectionId: string | null;
  kind: QuestionKind;
  type: QuestionType;
  year: number | null;
  questionNumber: string | null;
  text: string;
  /** MCQ only. */
  options: string[];
  /** MCQ only, and only present in Read Mode for past questions. */
  correctIndex: number | null;
  explanation: string | null;
  /** THEORY only — read-only model answer. */
  modelAnswer: string | null;
  /** Diagrams for the question, its options and its explanation / model answer. */
  images: QuestionImage[];
};

type RawQuestion = {
  id: string;
  subjectId: string;
  topicId: string;
  sectionId: string | null;
  kind: QuestionKind;
  type: QuestionType;
  year: number | null;
  questionNumber: string | null;
  text: string;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  correctOption?: 'A' | 'B' | 'C' | 'D' | null;
  explanation?: string | null;
  modelAnswer?: string | null;
  images?: QuestionImage[];
};

const LETTER_INDEX = { A: 0, B: 1, C: 2, D: 3 } as const;

export function shapeQuestion(q: RawQuestion): Question {
  return {
    id: q.id,
    subjectId: q.subjectId,
    topicId: q.topicId,
    sectionId: q.sectionId,
    kind: q.kind,
    type: q.type,
    year: q.year,
    questionNumber: q.questionNumber,
    text: q.text,
    options: [q.optionA, q.optionB, q.optionC, q.optionD].filter((o): o is string => !!o),
    correctIndex: q.correctOption ? LETTER_INDEX[q.correctOption] : null,
    explanation: q.explanation ?? null,
    modelAnswer: q.modelAnswer ?? null,
    images: q.images ?? [],
  };
}

export type QuestionQuery = {
  subjectId?: string;
  sectionId?: string;
  topicId?: string;
  kind: QuestionKind;
  type?: QuestionType | 'all';
  year?: number;
  /** 'read' = Read Mode: includes answers for PAST MCQs. */
  mode?: 'read';
};

/**
 * Fetches every page for a query (capped) and returns the questions.
 * Read Mode screens group and filter these client-side, so they need the
 * full set for one subject/section rather than a single page.
 */
export async function getQuestions(query: QuestionQuery, maxPages = 20): Promise<Question[]> {
  const out: Question[] = [];
  try {
    for (let page = 1; page <= maxPages; page++) {
      const res = await apiFetch<{ questions: RawQuestion[]; hasNextPage: boolean }>(
        `/api/mobile/questions${queryString({ ...query, page })}`
      );
      out.push(...res.questions.map(shapeQuestion));
      if (!res.hasNextPage) break;
    }
  } catch (e) {
    // Offline: serve the downloaded pack, showing only what the online screen would show.
    if (e instanceof ApiError && e.isOffline) {
      const local = await readPackQuestions(query);
      if (local.length > 0) return local.map((q) => shapeQuestion(hideAnswersLikeServer(q, query)));
    }
    throw e;
  }
  return out;
}

/**
 * Packs hold answers for every question so offline practice can grade.
 * Read screens must still behave exactly as online: MCQ answers appear only
 * for past questions in Read Mode (theory model answers always do).
 */
function hideAnswersLikeServer(q: RawQuestion, query: QuestionQuery): RawQuestion {
  if (q.type === 'THEORY') return q;
  if (query.mode === 'read' && q.kind === 'PAST') return q;
  return { ...q, correctOption: null, explanation: null };
}

/** Distinct years present in a list of past questions, newest first, with counts. */
export function yearsOf(questions: Question[]): { year: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const q of questions) {
    if (q.year !== null) counts.set(q.year, (counts.get(q.year) ?? 0) + 1);
  }
  return [...counts.entries()].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year);
}

/** Looks up specific questions (e.g. the student's bookmarks). Locked-section questions are omitted by the server. */
export async function getQuestionsByIds(ids: string[]): Promise<Question[]> {
  const out: Question[] = [];
  try {
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      const res = await apiFetch<{ questions: RawQuestion[] }>(`/api/mobile/questions${queryString({ ids: chunk.join(',') })}`);
      out.push(...res.questions.map(shapeQuestion));
    }
  } catch (e) {
    if (e instanceof ApiError && e.isOffline) {
      // Bookmarks offline: only the questions that live in downloaded packs. Answers stay hidden, as online.
      const local = await readPackQuestionsByIds(ids);
      if (local.length > 0) return local.map((q) => shapeQuestion(hideAnswersLikeServer(q, { kind: q.kind })));
    }
    throw e;
  }
  return out;
}

// ───────────── Past questions by year ─────────────

/** One year of past papers for a subject. `lockedCount` = more questions in premium sections this student hasn't unlocked. */
export type PastYear = { year: number; count: number; lockedCount: number };

/** Years that have past questions for a subject, newest first (powers "Browse by year"). */
export async function getPastYears(subjectId: string): Promise<PastYear[]> {
  try {
    const res = await apiFetch<{ years: PastYear[] }>(`/api/mobile/questions/years${queryString({ subjectId })}`);
    return res.years;
  } catch (e) {
    if (e instanceof ApiError && e.isOffline) {
      const local = await readPackPastYears(subjectId);
      if (local.length > 0) return local;
    }
    throw e;
  }
}
