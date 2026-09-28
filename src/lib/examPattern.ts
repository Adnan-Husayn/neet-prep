/**
 * Official NEET-UG exam pattern (spec Section 10).
 * Stored in a config file so it can be updated if NTA changes it.
 */

import type { Subject } from '@/types/content';

export interface ExamPattern {
  totalQuestions: number;
  questionsPerSubject: Record<Subject, number>;
  durationMin: number;
  maxMarks: number;
  marksCorrect: number;
  marksIncorrect: number;
  marksUnattempted: number;
}

export const NEET_PATTERN: ExamPattern = {
  totalQuestions: 180,
  questionsPerSubject: { physics: 45, chemistry: 45, botany: 45, zoology: 45 },
  durationMin: 180,
  maxMarks: 720,
  marksCorrect: 4,
  marksIncorrect: -1,
  marksUnattempted: 0,
};
