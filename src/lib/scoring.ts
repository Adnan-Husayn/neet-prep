/**
 * Scoring (spec Sections 10–11). Pure functions, unit tested.
 * Marking: +4 correct, −1 incorrect, 0 unattempted.
 */

import { NEET_PATTERN } from './examPattern';

export interface ScoredItem {
  correct: boolean;
  attempted: boolean;
}

export interface ScoreSummary {
  score: number;
  maxScore: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number; // correct ÷ attempted, 0 when nothing attempted
}

/** Score a set of items (e.g. a mock's responses). */
export function scoreItems(
  items: ScoredItem[],
  marksCorrect = NEET_PATTERN.marksCorrect,
  marksIncorrect = NEET_PATTERN.marksIncorrect,
): ScoreSummary {
  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;
  for (const item of items) {
    if (!item.attempted) unattempted++;
    else if (item.correct) correct++;
    else incorrect++;
  }
  const attempted = correct + incorrect;
  return {
    score: correct * marksCorrect + incorrect * marksIncorrect,
    maxScore: items.length * marksCorrect,
    correct,
    incorrect,
    unattempted,
    accuracy: attempted === 0 ? 0 : correct / attempted,
  };
}

/** Accuracy as a 0–100 percentage, rounded to 1 decimal. */
export function accuracyPct(correct: number, attempted: number): number {
  if (attempted <= 0) return 0;
  return Math.round((correct / attempted) * 1000) / 10;
}

/**
 * Trend arrow comparing a recent accuracy against a baseline.
 * Returns 'up' | 'down' | 'flat' — a ±2pt band avoids noise flicker.
 */
export function trendArrow(recent: number, baseline: number): 'up' | 'down' | 'flat' {
  if (recent - baseline >= 2) return 'up';
  if (baseline - recent >= 2) return 'down';
  return 'flat';
}
