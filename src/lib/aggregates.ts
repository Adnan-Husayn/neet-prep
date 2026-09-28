/**
 * Daily aggregate helpers (spec Section 39: precomputed daily aggregates so
 * heatmaps and charts never scan years of activity).
 */

import { emptyDailyStat, type DailyStat } from '@/types/activity';
import { localDateKeyOf } from './time';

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
