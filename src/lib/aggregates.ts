/**
 * Daily aggregate helpers (spec Section 39: precomputed daily aggregates so
 * heatmaps and charts never scan years of activity).
 *
 * The pure fold helpers stay testable; the async `record*` functions are the
 * single write path every feature uses so DailyStats can never silently
 * drift out of sync with the raw activity tables.
 */

import { emptyDailyStat, type DailyStat } from '@/types/activity';
import { localDateKeyOf } from './time';
import { db } from '@/db/database';

/** Fold one attempt into its day's aggregate. */
export function applyAttempt(stat: DailyStat, correct: boolean): DailyStat {
  return {
    ...stat,
    questionsAttempted: stat.questionsAttempted + 1,
    questionsCorrect: stat.questionsCorrect + (correct ? 1 : 0),
  };
}

/** Fold study seconds into a day's aggregate. */
export function applyStudySec(stat: DailyStat, seconds: number): DailyStat {
  return { ...stat, studySec: stat.studySec + seconds };
}

/** Build a date-keyed map from a list of daily stats. */
export function indexByDate(stats: DailyStat[]): Map<string, DailyStat> {
  return new Map(stats.map((s) => [s.date, s]));
}

/** Ensure a stat row exists for an ISO timestamp's local day. */
export function ensureDay(stats: Map<string, DailyStat>, isoTimestamp: string): DailyStat {
  const key = localDateKeyOf(isoTimestamp);
  let stat = stats.get(key);
  if (!stat) {
    stat = emptyDailyStat(key);
    stats.set(key, stat);
  }
  return stat;
}

/** Accuracy 0–100 for a day (0 when nothing attempted). */
export function dayAccuracy(stat: DailyStat): number {
  if (stat.questionsAttempted === 0) return 0;
  return Math.round((stat.questionsCorrect / stat.questionsAttempted) * 1000) / 10;
}

/**
 * Upsert helper: load the local day's row for an ISO timestamp, apply the
 * fold, and write it back. All activity features go through this so the
 * dashboard heatmap, streak, and analytics stay in sync.
 */
async function upsertDay(isoTimestamp: string, fold: (s: DailyStat) => DailyStat): Promise<void> {
  const key = localDateKeyOf(isoTimestamp);
  const existing = await db.dailyStats.get(key);
  await db.dailyStats.put(fold(existing ?? emptyDailyStat(key)));
}

/** Record one answered question into its day's aggregate. */
export function recordAttemptAggregate(correct: boolean, isoTimestamp: string): Promise<void> {
  return upsertDay(isoTimestamp, (s) => applyAttempt(s, correct));
}

/** Record study seconds into a day's aggregate. */
export function recordStudyAggregate(seconds: number, isoTimestamp: string): Promise<void> {
  return upsertDay(isoTimestamp, (s) => applyStudySec(s, Math.max(0, Math.round(seconds))));
}

/** Record one completed revision session. */
export function recordRevisionAggregate(isoTimestamp: string): Promise<void> {
  return upsertDay(isoTimestamp, (s) => ({ ...s, revisions: s.revisions + 1 }));
}

/** Record flashcard reviews into a day's aggregate. */
export function recordFlashcardsAggregate(count: number, isoTimestamp: string): Promise<void> {
  return upsertDay(isoTimestamp, (s) => ({ ...s, flashcardsReviewed: s.flashcardsReviewed + count }));
}

/** Record one completed mock test. */
export function recordMockAggregate(isoTimestamp: string): Promise<void> {
  return upsertDay(isoTimestamp, (s) => ({ ...s, mocksCompleted: s.mocksCompleted + 1 }));
}
