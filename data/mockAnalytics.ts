/**
 * MOCK DATA — performance analytics (PRD section 18). Real numbers
 * come from aggregated CBT attempt history once a backend exists;
 * these are static placeholders shaped to match Screens 20/21 exactly.
 */
export const MOCK_OVERVIEW = {
  overallAccuracy: 74,
  totalAttempts: 22,
  questionsAnswered: 880,
  highestScore: 96,
  avgCompletionMinutes: 31,
  strongestSubject: { name: 'Biology', value: 88 },
  weakestSubject: { name: 'Chemistry', value: 58 },
};

export type TopicStat = { name: string; subject: string; value: number };

export const MOCK_WEAKEST_TOPICS: TopicStat[] = [
  { name: 'Organic Chemistry', subject: 'Chemistry', value: 42 },
  { name: 'Electrochemistry', subject: 'Chemistry', value: 51 },
  { name: 'Waves & Optics', subject: 'Physics', value: 57 },
];

export const MOCK_STRONGEST_TOPICS: TopicStat[] = [
  { name: 'Nutrition', subject: 'Biology', value: 94 },
  { name: 'Ecological Adaptations', subject: 'Biology', value: 89 },
];

/**
 * Maps a topic name shown in Analytics -> Topics back to a real
 * topic id in the content data, so tapping a row can jump to Study
 * Notes (confirmed destination). Falls back to undefined if no match
 * exists yet in the mock content set.
 */
export const TOPIC_NAME_TO_ID: Record<string, string> = {
  'Organic Chemistry': 'organic-chemistry',
  'Electrochemistry': 'electrochemistry',
  'Waves & Optics': 'waves-optics',
  'Nutrition': 'nutrition',
  'Ecological Adaptations': 'ecological-adaptations',
};

export const MOCK_INSIGHT = {
  subject: 'Chemistry',
  topic: 'Organic Chemistry',
  message: "your recent accuracy is below your average. Consider reviewing this topic.",
};
