/**
 * Content service — the single seam between screens and academic
 * content (subjects, topics, notes, questions, course outlines).
 *
 * Every function here returns mock data today. When a real backend
 * exists (Supabase, per the agreed roadmap), only the function BODIES
 * change — swap the mock array lookups for supabase.from(...) calls.
 * No screen should ever import data/mockSubjects.ts directly; import
 * from here instead, so this file stays the only thing that needs to
 * change later.
 *
 * All functions are async (return Promises) even though the mock
 * versions resolve instantly — this matches the shape real network
 * calls will have, so screens are already written correctly for it.
 */
import {
  SUBJECTS,
  QUESTIONS_PER_TOPIC,
  MOCK_QUESTIONS,
  MOCK_SECTIONS,
  type Subject,
  type Topic,
  type PracticeQuestion,
  type NoteSection,
  type Track,
} from '../data/mockSubjects';

export async function getSubjects(): Promise<Subject[]> {
  return SUBJECTS;
}

/** Subjects belonging to a track (science/arts) — used by the post-auth combination setup. */
export async function getSubjectsByTrack(track: Track): Promise<Subject[]> {
  return SUBJECTS.filter((s) => s.track === track);
}

export async function getSubject(subjectId: string): Promise<Subject | undefined> {
  return SUBJECTS.find((s) => s.id === subjectId);
}

export async function getTopics(subjectId: string): Promise<Topic[]> {
  return SUBJECTS.find((s) => s.id === subjectId)?.topics ?? [];
}

export async function getTopic(topicId: string): Promise<{ topic: Topic; subject: Subject } | undefined> {
  for (const subject of SUBJECTS) {
    const topic = subject.topics.find((t) => t.id === topicId);
    if (topic) return { topic, subject };
  }
  return undefined;
}

export async function getPracticeQuestions(topicId: string): Promise<PracticeQuestion[]> {
  return MOCK_QUESTIONS[topicId] ?? [];
}

export function getQuestionsPerTopic(): number {
  return QUESTIONS_PER_TOPIC;
}

export async function getNoteSections(topicId: string): Promise<NoteSection[]> {
  return MOCK_SECTIONS[topicId] ?? [];
}

/** A question annotated with which subject/topic it came from — shape the CBT engine works with. */
export type CbtQuestion = {
  id: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  text: string;
  options: string[];
  correctIndex: number;
};

/**
 * All available mock questions across the given subjects (topic-
 * agnostic — CBT Setup's "Specific/Random topics" toggle doesn't yet
 * have a topic picker of its own in the design, so both modes draw
 * from the same pool for now).
 *
 * MOCK DATA CAVEAT: only a handful of sample questions exist per topic
 * today. If a session requests more questions than exist across the
 * chosen subjects, the caller gets back everything available — it's
 * the caller's job to tell the user the session was capped.
 */
export async function getQuestionsForSubjects(subjectIds: string[]): Promise<CbtQuestion[]> {
  const out: CbtQuestion[] = [];
  for (const subject of SUBJECTS) {
    if (!subjectIds.includes(subject.id)) continue;
    for (const topic of subject.topics) {
      const qs = MOCK_QUESTIONS[topic.id] ?? [];
      for (const q of qs) {
        out.push({ ...q, subjectId: subject.id, subjectName: subject.name, topicId: topic.id });
      }
    }
  }
  return out;
}

/** All available mock questions for a single topic (used by the "Start practice" shortcut from Topic Questions). */
export async function getQuestionsForTopic(topicId: string): Promise<CbtQuestion[]> {
  const found = await getTopic(topicId);
  if (!found) return [];
  const qs = MOCK_QUESTIONS[topicId] ?? [];
  return qs.map((q) => ({ ...q, subjectId: found.subject.id, subjectName: found.subject.name, topicId }));
}
