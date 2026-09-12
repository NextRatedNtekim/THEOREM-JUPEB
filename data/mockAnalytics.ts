/**
 * MOCK DATA — performance analytics (PRD section 18). Real numbers
 * come from aggregated CBT attempt history once a backend exists.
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
