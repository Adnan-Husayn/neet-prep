/**
 * Streak calculation (spec Section 20). The compute* functions are pure and
 * unit tested; refreshStreak() is the async companion that re-derives the
 * persisted streak from dailyStats. Every surface that displays the streak
 * (dashboard, analytics) calls it on load so the number is never stale.
 *
 * A day counts toward the streak if ANY of:
 * - 10+ questions attempted
 * - 15+ minutes of logged study time
 * - A revision session completed
 * - 10+ flashcards reviewed
 * - A mock test completed
 *
 * Day boundary = local midnight. One streak freeze per week: a single missed
 * day doesn't break the streak if a freeze is available (it is consumed).
 */

import type { DailyStat, StreakState } from '@/types/activity';
import { db } from '@/db/database';
import { indexByDate } from './aggregates';
import { addDaysToKey, daysBetween, isoWeekId, toLocalDateKey } from './time';

export function dayCountsTowardStreak(day: DailyStat): boolean {
  return (
    day.questionsAttempted >= 10 ||
    day.studySec >= 15 * 60 ||
    day.revisions >= 1 ||
    day.flashcardsReviewed >= 10 ||
    day.mocksCompleted >= 1
  );
}

export interface StreakInput {
  /** Current persisted state (null on very first run). */
  state: StreakState | null;
  /** All daily stats, keyed by local YYYY-MM-DD. Only counted days matter. */
  statsByDate: Map<string, DailyStat>;
  today: Date;
}

/**
 * Recompute the streak from daily stats. Deterministic and idempotent:
 * walks back from today over counted days, consuming at most one freeze
 * for a single missed day when available.
 */
export function computeStreak({ state, statsByDate, today }: StreakInput): StreakState {
  const todayKey = toLocalDateKey(today);
  const weekId = isoWeekId(today);
  const prev = state ?? {
    id: 'streak' as const,
    current: 0,
    longest: 0,
    lastCountedDate: null,
    freezesAvailable: 1,
    freezeWeekId: weekId,
  };
  // Weekly freeze allowance resets on a new ISO week.
  let freezesAvailable = prev.freezeWeekId === weekId ? prev.freezesAvailable : 1;

  let current = 0;
  let cursor = todayKey;
  // If today isn't counted yet, the streak is still alive — start from yesterday.
  if (!counts(statsByDate.get(cursor))) {
    cursor = addDaysToKey(cursor, -1);
  }
  let freezeUsed = false;
  for (;;) {
    const stat = statsByDate.get(cursor);
    if (counts(stat)) {
      current++;
      cursor = addDaysToKey(cursor, -1);
      continue;
    }
    // One missed day: consume the weekly freeze if available (and not already used).
    if (!freezeUsed && freezesAvailable > 0 && daysBetween(cursor, todayKey) <= 7) {
      freezeUsed = true;
      freezesAvailable -= 1;
      cursor = addDaysToKey(cursor, -1);
      continue;
    }
    break;
  }

  const longest = Math.max(prev.longest, current);
  return {
    id: 'streak',
    current,
    longest,
    lastCountedDate: current > 0 ? addDaysToKey(cursor, 1) : prev.lastCountedDate,
    freezesAvailable,
    freezeWeekId: weekId,
  };
}

function counts(stat: DailyStat | undefined): boolean {
  return !!stat && dayCountsTowardStreak(stat);
}

/** Supportive, zero-guilt line after a missed day (spec Section 20). */
export function welcomeBackLine(): string {
  return 'Welcome back. Every day is a fresh start.';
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
