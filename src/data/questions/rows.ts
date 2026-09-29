import type { Difficulty, Question, Subject } from '@/types/content';

/** Compact seed-question row: id, unit, chapter, topic, difficulty, stem, options, answer, explanation, concept. */
export type Row = [
  id: string,
  unit: string,
  chapter: string,
  topic: string,
  difficulty: Difficulty,
  question: string,
  options: [string, string, string, string],
  correctAnswer: 0 | 1 | 2 | 3,
  explanation: string,
  concept: string,
];

/** Expand rows into Question records. Seed questions are never PYQs. */
export function buildQuestions(subject: Subject, rows: Row[]): Question[] {
  return rows.map(
    ([id, unit, chapter, topic, difficulty, question, options, correctAnswer, explanation, concept]) => ({
      id,
      subject,
      unit,
      chapter,
      topic,
      question,
      options,
      correctAnswer,
      explanation,
      concept,
      difficulty,
      source: 'Practice Question',
      isPYQ: false,
    }),
  );
}
