/**
 * Mock exam types (spec Sections 10–11, 32).
 * The official pattern lives in src/lib/examPattern.ts so it can be
 * updated if NTA changes it.
 */

import type { Difficulty, Subject } from './content';

export type MockType = 'full' | 'subject' | 'chapter' | 'custom';

export interface MockConfig {
  type: MockType;
  name: string;
  /** Ordered question ids. */
  questionIds: string[];
  durationSec: number;
  marksCorrect: number;
  marksIncorrect: number;
  subjects: Subject[];
}

export type MockStatus = 'in-progress' | 'completed' | 'abandoned';

export interface MockResult {
  score: number;
  maxScore: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  timeUsedSec: number;
  subjectBreakdown: Record<Subject, { correct: number; incorrect: number; unattempted: number; score: number }>;
  difficultyBreakdown: Record<Difficulty, { attempted: number; correct: number; accuracy: number }>;
  submittedAt: string;
}

export interface MockTest {
  id: string;
  config: MockConfig;
  /** questionId → selected option index (null = visited but unanswered). */
  responses: Record<string, number | null>;
  markedForReview: string[];
  /** Question ids the student has opened (for the palette "not visited" state). */
  visited: string[];
  /** ISO timestamp when the test started. */
  startedAt: string;
  /** Epoch ms when the timer hits zero (survives refresh). */
  endsAt: number;
  status: MockStatus;
  result: MockResult | null;
  createdAt: string;
}
