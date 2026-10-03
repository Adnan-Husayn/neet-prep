/**
 * Daily aggregate helpers (spec Section 39: precomputed daily aggregates so
 * heatmaps and charts never scan years of activity).
 *
 * The pure fold helpers stay testable; the async `record*` functions are the
 * single write path every feature uses so DailyStats can never silently
 * drift out of sync with the raw activity tables.
 */

import { emptyDailyStat, type DailyStat, type StreakState } from '@/types/activity';
import { localDateKeyOf } from './time';
import { db } from '@/db/database';
import { computeStreak } from './streak';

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

/**
 * Rebuild dailyStats from the raw activity tables (spec Section 39; Phase 15
 * import flows call this after restoring a backup).
 *
 * The live write path (the record* functions above) keeps dailyStats in sync
 * on every action, so this is only needed when the aggregates are missing
 * or suspect: it folds attempts, study sessions, revision logs, completed
 * mocks, and flashcard review dates back into per-day rows, then re-derives
 * and persists the streak from the rebuilt stats.
 *
 * Note: flashcardsReviewed is exact when the review log exists. Older data only
 * has each card's lastReviewedAt, so a card reviewed several times in one day
 * counts once, and only for the day it was last touched.
 *
 * Also re-derives and persists the streak from the rebuilt stats, so the
 * repair covers dailyStats and streaks together.
 */
export async function rebuildAggregates(): Promise<{ days: number }> {
  const [attempts, sessions, revisions, mocks, flashcards, reviewLog] = await Promise.all([
    db.attempts.toArray(),
    db.studySessions.toArray(),
    db.revisionLogs.toArray(),
    db.mocks.toArray(),
    db.flashcards.toArray(),
    db.reviewLog.toArray(),
  ]);

  const stats = new Map<string, DailyStat>();

  for (const a of attempts) {
    const day = ensureDay(stats, a.timestamp);
    day.questionsAttempted += 1;
    if (a.correct) day.questionsCorrect += 1;
  }
  for (const s of sessions) {
    ensureDay(stats, s.endedAt).studySec += Math.max(0, Math.round(s.durationSec));
  }
  for (const r of revisions) {
    ensureDay(stats, r.timestamp).revisions += 1;
  }
  for (const m of mocks) {
    if (m.status !== 'completed' || !m.result?.submittedAt) continue;
    ensureDay(stats, m.result.submittedAt).mocksCompleted += 1;
  }
  if (reviewLog.length > 0) {
    // Exact: one entry per answer.
    for (const r of reviewLog) ensureDay(stats, new Date(r.ts).toISOString()).flashcardsReviewed += 1;
  } else {
    // Older data without a review log: approximate from each card's last review.
    for (const f of flashcards) {
      if (!f.lastReviewedAt) continue;
      ensureDay(stats, f.lastReviewedAt).flashcardsReviewed += 1;
    }
  }

  const stored = await db.streak.get('streak');
  const streak: StreakState = computeStreak({
    state: stored ?? null,
    statsByDate: indexByDate([...stats.values()]),
    today: new Date(),
  });
  await db.transaction('rw', db.dailyStats, db.streak, async () => {
    await db.dailyStats.clear();
    if (stats.size > 0) await db.dailyStats.bulkPut([...stats.values()]);
    await db.streak.put(streak);
  });
  return { days: stats.size };
}

/**
 * Recompute the streak from dailyStats and persist it if it changed.
 * Idempotent — safe to call on every page load that shows a streak.
 */
export async function refreshStreak(): Promise<StreakState> {
  const [stats, stored] = await Promise.all([db.dailyStats.toArray(), db.streak.get('streak')]);
  const streak = computeStreak({ state: stored ?? null, statsByDate: indexByDate(stats), today: new Date() });
  if (JSON.stringify(stored) !== JSON.stringify(streak)) {
    await db.streak.put(streak);
  }
  return streak;
}

/**
 * Startup guard (wired into AuthGate): if dailyStats is empty but raw
 * activity exists, rebuild the aggregates once. No-op on a genuine first
 * launch (no raw data) and whenever aggregates are already present.
 * Never throws — a failure here must not block the app.
 */
export async function ensureAggregates(): Promise<void> {
  try {
    const [statsCount, attemptCount, sessionCount, revisionCount, mockCount, cardCount] =
      await Promise.all([
        db.dailyStats.count(),
        db.attempts.count(),
        db.studySessions.count(),
        db.revisionLogs.count(),
        db.mocks.filter((m) => m.status === 'completed').count(),
        db.flashcards.filter((f) => f.lastReviewedAt != null).count(),
      ]);
    const hasRawData =
      attemptCount + sessionCount + revisionCount + mockCount + cardCount > 0;
    if (statsCount === 0 && hasRawData) {
      await rebuildAggregates();
    }
  } catch {
    /* non-fatal — pages degrade to friendly empty states */
  }
}
