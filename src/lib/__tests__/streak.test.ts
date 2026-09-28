import { describe, expect, it } from 'vitest';
import { emptyDailyStat, type DailyStat } from '@/types/activity';
import { computeStreak, dayCountsTowardStreak } from '../streak';
import { toLocalDateKey } from '../time';

function countedDay(dateKey: string): DailyStat {
  return { ...emptyDailyStat(dateKey), questionsAttempted: 10 };
}

function statsFor(keys: string[]): Map<string, DailyStat> {
  return new Map(keys.map((k) => [k, countedDay(k)]));
}

/** Local date key for n days ago (respects the user's timezone). */
function daysAgo(n: number, base: Date): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() - n);
  return toLocalDateKey(d);
}

describe('dayCountsTowardStreak', () => {
  it('counts a day meeting any single criterion', () => {
    const base = emptyDailyStat('2026-09-28');
    expect(dayCountsTowardStreak({ ...base, questionsAttempted: 10 })).toBe(true);
    expect(dayCountsTowardStreak({ ...base, studySec: 15 * 60 })).toBe(true);
    expect(dayCountsTowardStreak({ ...base, revisions: 1 })).toBe(true);
    expect(dayCountsTowardStreak({ ...base, flashcardsReviewed: 10 })).toBe(true);
    expect(dayCountsTowardStreak({ ...base, mocksCompleted: 1 })).toBe(true);
  });

  it('does not count an idle day', () => {
    const base = emptyDailyStat('2026-09-28');
    expect(dayCountsTowardStreak({ ...base, questionsAttempted: 9 })).toBe(false);
    expect(dayCountsTowardStreak(base)).toBe(false);
  });
});

describe('computeStreak', () => {
  it('counts consecutive days ending today', () => {
    const today = new Date(2026, 8, 28, 12, 0, 0); // local noon, no TZ ambiguity
    const keys = [0, 1, 2, 3, 4].map((n) => daysAgo(n, today));
    const s = computeStreak({ state: null, statsByDate: statsFor(keys), today });
    expect(s.current).toBe(5);
    expect(s.longest).toBe(5);
  });

  it('stays alive when today is not counted yet', () => {
    const today = new Date(2026, 8, 28, 8, 0, 0);
    const keys = [1, 2, 3].map((n) => daysAgo(n, today));
    const s = computeStreak({ state: null, statsByDate: statsFor(keys), today });
    expect(s.current).toBe(3);
  });

  it('consumes one freeze for a single missed day', () => {
    const today = new Date(2026, 8, 28, 12, 0, 0);
    // Missed yesterday (1 day ago), counted otherwise.
    const keys = [0, 2, 3, 4].map((n) => daysAgo(n, today));
    const s = computeStreak({ state: null, statsByDate: statsFor(keys), today });
    expect(s.current).toBe(4);
    expect(s.freezesAvailable).toBe(0);
  });

  it('is idempotent: recomputing does not spend the freeze again', () => {
    const today = new Date(2026, 8, 30, 12, 0, 0);
    const stats = statsFor([0, 2, 3].map((n) => daysAgo(n, today)));
    const first = computeStreak({ state: null, statsByDate: stats, today });
    const second = computeStreak({ state: first, statsByDate: stats, today });
    expect(first.current).toBe(3);
    expect(second).toEqual(first);
  });

  it('allows only one freeze within a week', () => {
    const today = new Date(2026, 8, 30, 12, 0, 0);
    // Missed 1 and 3 days ago: the first miss is bridged, the second breaks it.
    const stats = statsFor([0, 2, 4, 5].map((n) => daysAgo(n, today)));
    const s = computeStreak({ state: null, statsByDate: stats, today });
    expect(s.current).toBe(2);
    expect(s.freezesAvailable).toBe(0);
  });

  it('breaks on two consecutive missed days', () => {
    const today = new Date(2026, 8, 28, 12, 0, 0);
    const keys = [0, 3, 4].map((n) => daysAgo(n, today)); // missed 1 and 2 days ago
    const s = computeStreak({ state: null, statsByDate: statsFor(keys), today });
    expect(s.current).toBe(1);
  });

  it('resets the weekly freeze in a new ISO week', () => {
    const today = new Date(2026, 8, 28, 12, 0, 0); // a Monday
    const state = {
      id: 'streak' as const,
      current: 10,
      longest: 10,
      lastCountedDate: daysAgo(1, today),
      freezesAvailable: 0,
      freezeWeekId: '2026-W38', // last week
    };
    // 8 consecutive counted days; the miss beyond them is > 7 days back,
    // so the fresh freeze is NOT consumed.
    const keys = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => daysAgo(n, today));
    const s = computeStreak({ state, statsByDate: statsFor(keys), today });
    expect(s.freezeWeekId).not.toBe('2026-W38');
    expect(s.freezesAvailable).toBe(1);
    expect(s.current).toBe(8);
  });

  it('keeps the longest streak across breaks', () => {
    const today = new Date(2026, 8, 28, 12, 0, 0);
    const state = {
      id: 'streak' as const,
      current: 0,
      longest: 12,
      lastCountedDate: daysAgo(5, today),
      freezesAvailable: 1,
      freezeWeekId: '2026-W39',
    };
    const s = computeStreak({ state, statsByDate: statsFor([daysAgo(0, today)]), today });
    expect(s.current).toBe(1);
    expect(s.longest).toBe(12);
  });

  it('uses local midnight as the day boundary', () => {
    // 2026-09-28T00:30 local must belong to the 28th, not the 27th.
    const d = new Date(2026, 8, 28, 0, 30, 0);
    expect(toLocalDateKey(d)).toBe('2026-09-28');
    const late = new Date(2026, 8, 27, 23, 30, 0);
    expect(toLocalDateKey(late)).toBe('2026-09-27');
  });
});
