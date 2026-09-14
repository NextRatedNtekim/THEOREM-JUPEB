/**
 * Content service — the single seam between screens and academic
 * content. Every function here returns mock data today; swap the
 * bodies for real backend calls later without touching screen code.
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
import { PAST_QUESTION_YEARS, MOCK_PAST_QUESTIONS, type PastQuestionYear, type PastQuestion } from '../data/mockPastQuestions';

export async function getSubjects(): Promise<Subject[]> {
  return SUBJECTS;
}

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

export type CbtQuestion = {
  id: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  text: string;
  options: string[];
  correctIndex: number;
};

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

export async function getQuestionsForTopic(topicId: string): Promise<CbtQuestion[]> {
  const found = await getTopic(topicId);
  if (!found) return [];
  const qs = MOCK_QUESTIONS[topicId] ?? [];
  return qs.map((q) => ({ ...q, subjectId: found.subject.id, subjectName: found.subject.name, topicId }));
}

/** Past Questions — available years for a subject (empty if none loaded yet). */
export async function getPastQuestionYears(subjectId: string): Promise<PastQuestionYear[]> {
  return PAST_QUESTION_YEARS[subjectId] ?? [];
}

export async function getPastQuestions(subjectId: string, year: number): Promise<PastQuestion[]> {
  return MOCK_PAST_QUESTIONS[`${subjectId}-${year}`] ?? [];
}
