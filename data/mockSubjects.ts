/**
 * Subjects/topics/questions.
 *
 * Subject list, names, and codes are REAL (client-supplied) — the 19
 * official JUPEB subjects. Topic and question content underneath most
 * of them is still MOCK/placeholder — real content arrives via the
 * CMS per PRD section 28. Screens never import this file directly —
 * they go through services/content.ts.
 *
 * Track classification (science vs arts) is MY OWN assumption based
 * on standard JUPEB/WAEC convention, since you gave one flat list of
 * 19 without splitting it — flag if any of these are wrong:
 *   Science: Agricultural Science, Biology, Chemistry, Mathematics, Physics
 *   Arts: everything else (including Geography and Economics, which
 *   are cross-track in some real JUPEB centres but placed under Arts
 *   here as a default)
 */
export type Track = 'science' | 'arts';
export type Topic = { id: string; name: string };
export type Subject = { id: string; name: string; code: string; track: Track; topics: Topic[] };

export const SUBJECTS: Subject[] = [
  {
    id: 'agricultural-science',
    name: 'Agricultural Science',
    code: 'AGR',
    track: 'science',
    topics: [],
  },
  {
    id: 'biology',
    name: 'Biology',
    code: 'BIO',
    track: 'science',
    topics: [
      { id: 'nutrition', name: 'Nutrition' },
      { id: 'respiration', name: 'Respiration' },
      { id: 'excretion', name: 'Excretion' },
      { id: 'ecological-adaptations', name: 'Ecological adaptations' },
      { id: 'protozoa', name: 'Protozoa' },
      { id: 'cnidaria', name: 'Cnidaria' },
      { id: 'platyhelminthes', name: 'Platyhelminthes' },
    ],
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    code: 'CHE',
    track: 'science',
    topics: [
      { id: 'organic-chemistry', name: 'Organic Chemistry' },
      { id: 'electrochemistry', name: 'Electrochemistry' },
      { id: 'acids-bases-salts', name: 'Acids, Bases and Salts' },
    ],
  },
  {
    id: 'mathematics',
    name: 'Mathematics',
    code: 'MAT',
    track: 'science',
    topics: [
      { id: 'algebra', name: 'Algebra' },
      { id: 'calculus', name: 'Calculus' },
      { id: 'statistics', name: 'Statistics' },
    ],
  },
  {
    id: 'physics',
    name: 'Physics',
    code: 'PHY',
    track: 'science',
    topics: [
      { id: 'waves-optics', name: 'Waves & Optics' },
      { id: 'mechanics', name: 'Mechanics' },
      { id: 'electricity', name: 'Electricity' },
    ],
  },
  { id: 'accounting', name: 'Accounting', code: 'ACC', track: 'arts', topics: [] },
  { id: 'business-studies', name: 'Business Studies', code: 'BUS', track: 'arts', topics: [] },
  { id: 'economics', name: 'Economics', code: 'ECO', track: 'arts', topics: [] },
  { id: 'geography', name: 'Geography', code: 'GEO', track: 'arts', topics: [] },
  { id: 'government', name: 'Government', code: 'GOV', track: 'arts', topics: [] },
  { id: 'christian-religious-studies', name: 'Christian Religious Studies', code: 'CRS', track: 'arts', topics: [] },
  { id: 'french', name: 'French', code: 'FRE', track: 'arts', topics: [] },
  { id: 'history', name: 'History', code: 'HIS', track: 'arts', topics: [] },
  { id: 'igbo', name: 'Igbo', code: 'IGB', track: 'arts', topics: [] },
  { id: 'islamic-religious-studies', name: 'Islamic Religious Studies', code: 'ISS', track: 'arts', topics: [] },
  { id: 'literature-in-english', name: 'Literature-in-English', code: 'LIT', track: 'arts', topics: [] },
  { id: 'music', name: 'Music', code: 'MUS', track: 'arts', topics: [] },
  { id: 'visual-arts', name: 'Visual Arts', code: 'VSA', track: 'arts', topics: [] },
  { id: 'yoruba', name: 'Yoruba', code: 'YOR', track: 'arts', topics: [] },
];

/** Hard product rule (confirmed): every topic has exactly 100 practice questions once real content lands. */
export const QUESTIONS_PER_TOPIC = 100;

export type PracticeQuestion = { id: string; text: string; options: string[]; correctIndex: number };

/** MOCK — ordered reading sections for a topic's Study Notes content. */
export type NoteSection = { id: string; name: string };
export const MOCK_SECTIONS: Record<string, NoteSection[]> = {
  nutrition: [
    { id: 'intro-to-nutrition', name: 'Introduction to nutrition' },
    { id: 'classification-of-nutrients', name: 'Classification of nutrients' },
    { id: 'carbohydrates', name: 'Carbohydrates' },
    { id: 'proteins', name: 'Proteins' },
    { id: 'fats-and-oils', name: 'Fats and oils' },
    { id: 'vitamins', name: 'Vitamins' },
    { id: 'mineral-salts', name: 'Mineral salts' },
    { id: 'water', name: 'Water' },
    { id: 'balanced-diet', name: 'Balanced diet' },
  ],
};

/**
 * MOCK — a few sample questions per topic (real banks come via CMS).
 * Only topics with real mock content have entries here; the 15
 * newly-added subjects have no topics/questions loaded yet.
 */
export const MOCK_QUESTIONS: Record<string, PracticeQuestion[]> = {
  nutrition: [
    { id: 'nutrition-1', text: 'Which of the following is NOT a macronutrient?', options: ['Carbohydrate', 'Protein', 'Vitamin', 'Fat'], correctIndex: 2 },
    { id: 'nutrition-2', text: 'The deficiency of vitamin C causes?', options: ['Rickets', 'Scurvy', 'Night blindness', 'Beriberi'], correctIndex: 1 },
    { id: 'nutrition-3', text: 'Carbohydrates are mainly used for?', options: ['Energy', 'Growth', 'Enzyme production', 'Insulation'], correctIndex: 0 },
    { id: 'nutrition-4', text: 'Which vitamin is also known as ascorbic acid?', options: ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K'], correctIndex: 1 },
    { id: 'nutrition-5', text: 'Protein building blocks are called?', options: ['Fatty acids', 'Amino acids', 'Glucose units', 'Nucleotides'], correctIndex: 1 },
    { id: 'nutrition-6', text: 'Kwashiorkor is caused by deficiency of?', options: ['Protein', 'Carbohydrate', 'Vitamin C', 'Iron'], correctIndex: 0 },
  ],
  respiration: [
    { id: 'respiration-1', text: 'The site of aerobic respiration in a cell is the?', options: ['Nucleus', 'Mitochondrion', 'Ribosome', 'Golgi body'], correctIndex: 1 },
    { id: 'respiration-2', text: 'The end products of aerobic respiration are?', options: ['CO2 and water', 'O2 and glucose', 'Lactic acid', 'Ethanol and CO2'], correctIndex: 0 },
  ],
  'organic-chemistry': [
    { id: 'organic-1', text: 'The general formula of alkanes is?', options: ['CnH2n', 'CnH2n+2', 'CnH2n-2', 'CnHn'], correctIndex: 1 },
    { id: 'organic-2', text: 'Which functional group defines an alcohol?', options: ['-COOH', '-OH', '-CHO', '-NH2'], correctIndex: 1 },
  ],
  electrochemistry: [
    { id: 'electro-1', text: 'In electrolysis, reduction occurs at the?', options: ['Anode', 'Cathode', 'Salt bridge', 'Electrolyte'], correctIndex: 1 },
  ],
  'waves-optics': [
    { id: 'waves-1', text: 'The speed of light in a vacuum is approximately?', options: ['3×10^8 m/s', '3×10^6 m/s', '3×10^5 m/s', '3×10^10 m/s'], correctIndex: 0 },
    { id: 'waves-2', text: 'A converging lens is also known as a?', options: ['Concave lens', 'Convex lens', 'Plano lens', 'Diverging lens'], correctIndex: 1 },
  ],
  mechanics: [
    { id: 'mechanics-1', text: "Newton's second law relates force to?", options: ['Mass and velocity', 'Mass and acceleration', 'Weight and distance', 'Momentum and time'], correctIndex: 1 },
  ],
  algebra: [
    { id: 'algebra-1', text: 'The roots of x² - 5x + 6 = 0 are?', options: ['2 and 3', '1 and 6', '-2 and -3', '2 and -3'], correctIndex: 0 },
    { id: 'algebra-2', text: 'If log₂ x = 3, then x equals?', options: ['6', '8', '9', '16'], correctIndex: 1 },
  ],
  calculus: [
    { id: 'calculus-1', text: 'The derivative of x³ with respect to x is?', options: ['x²', '3x²', '3x', 'x³/3'], correctIndex: 1 },
  ],
};
