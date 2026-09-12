/**
 * MOCK DATA — Past Questions (PRD section 10: "past questions shall
 * preserve relevant metadata such as subject, year, topic, question
 * number, question, options, correct answer, and explanation").
 *
 * Only 2025/Biology has real sample worked questions with
 * explanations (matches Screen 24's exact content) — every other
 * year/subject shows an honest "not available yet" state. The
 * "solved" counts on the year grid are illustrative metadata for the
 * years that exist; real content and full historical years arrive
 * via the CMS.
 */
export type PastQuestionYear = { year: number; solvedCount: number };

export const PAST_QUESTION_YEARS: Record<string, PastQuestionYear[]> = {
  biology: [
    { year: 2025, solvedCount: 50 },
    { year: 2024, solvedCount: 50 },
    { year: 2023, solvedCount: 50 },
    { year: 2022, solvedCount: 45 },
    { year: 2021, solvedCount: 45 },
    { year: 2020, solvedCount: 40 },
    { year: 2019, solvedCount: 40 },
    { year: 2018, solvedCount: 40 },
    { year: 2017, solvedCount: 35 },
  ],
};

export type PastQuestion = {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

/** Key: `${subjectId}-${year}` */
export const MOCK_PAST_QUESTIONS: Record<string, PastQuestion[]> = {
  'biology-2025': [
    {
      id: 'bio-2025-1',
      text: 'The process by which green plants manufacture their own food using sunlight is known as:',
      options: ['Respiration', 'Photosynthesis', 'Transpiration', 'Fermentation'],
      correctIndex: 1,
      explanation:
        'Photosynthesis is the process by which green plants and some other organisms use sunlight, water, and carbon dioxide to produce glucose and oxygen. It takes place mainly in the chloroplasts of leaf cells, using the pigment chlorophyll to capture light energy.',
    },
    {
      id: 'bio-2025-2',
      text: 'Which organelle is responsible for protein synthesis in a cell?',
      options: ['Mitochondrion', 'Ribosome', 'Golgi body', 'Lysosome'],
      correctIndex: 1,
      explanation:
        'Ribosomes are the sites of protein synthesis, translating messenger RNA into polypeptide chains. They can be found free in the cytoplasm or attached to the rough endoplasmic reticulum.',
    },
    {
      id: 'bio-2025-3',
      text: 'Osmosis is best described as the movement of:',
      options: [
        'Solute molecules from a high to low concentration',
        'Water molecules from a high to low water potential through a partially permeable membrane',
        'Gases across a respiratory surface',
        'Food substances through the alimentary canal',
      ],
      correctIndex: 1,
      explanation:
        'Osmosis is specifically the diffusion of water molecules from a region of higher water potential to a region of lower water potential across a partially permeable membrane.',
    },
  ],
};
