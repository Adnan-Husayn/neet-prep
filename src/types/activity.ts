/**
 * Activity + progress types (spec Sections 4, 18, 20, 31, 32).
 */

import type { Subject } from './content';

export type AttemptMode =
  | 'practice'
  | 'exam'
  | 'timed'
  | 'weak'
  | 'mistake'
  | 'bookmarked'
  | 'rapid'
  | 'custom'
  | 'mock'
  | 'pyq';

export interface Attempt {
  id: string;
  questionId: string;
  selectedAnswer: number | null;
  correct: boolean;
  timeSpentSec: number;
  mode: AttemptMode;
  mockId?: string;
  /** ISO timestamp. */
  timestamp: string;
}

export interface StudySession {
  id: string;
  subject?: Subject;
  chapter?: string;
  durationSec: number;
  source: 'focus' | 'manual' | 'practice';
  startedAt: string;
  endedAt: string;
}

export type RevisionMode = '5min' | '10min' | '20min';

export interface RevisionLog {
  id: string;
  subject: Subject;
  chapter: string;
  mode: RevisionMode;
  /** ISO timestamp. */
  timestamp: string;
  durationSec: number;
}

/**
 * Precomputed per-day aggregates (spec Section 39: never scan years of
 * activity for heatmaps and charts). `date` is a local YYYY-MM-DD string.
 */
export interface DailyStat {
  date: string;
  questionsAttempted: number;
  questionsCorrect: number;
  studySec: number;
  revisions: number;
  flashcardsReviewed: number;
  mocksCompleted: number;
}

export function emptyDailyStat(date: string): DailyStat {
  return {
    date,
    questionsAttempted: 0,
    questionsCorrect: 0,
    studySec: 0,
    revisions: 0,
    flashcardsReviewed: 0,
    mocksCompleted: 0,
  };
}

/**
 * Streak state (spec Section 20). A day counts if ANY of:
 * 10+ questions attempted · 15+ min study · a revision completed ·
 * 10+ flashcards reviewed · a mock completed.
 * Day boundary = local midnight. One freeze per week.
 */
export interface StreakState {
  id: 'streak';
  current: number;
  longest: number;
  /** Local YYYY-MM-DD of the last counted day, or null. */
  lastCountedDate: string | null;
  freezesAvailable: number;
  /** ISO week id (e.g. "2026-W39") the freeze allowance belongs to. */
  freezeWeekId: string;
}
