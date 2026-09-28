/**
 * Integration tests for the shared daily-aggregate recorders: every feature
 * funnels through these so DailyStats can't drift out of sync.
 * Runs against fake IndexedDB.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { toLocalDateKey } from './time';
import {
  ensureAggregates,
  rebuildAggregates,
  recordAttemptAggregate,
  recordFlashcardsAggregate,
  recordMockAggregate,
  recordRevisionAggregate,
  recordStudyAggregate,
} from './aggregates';

async function reset() {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}

beforeEach(async () => {
  await reset();
});

describe('daily aggregate recorders', () => {
  it('folds attempts into the local day', async () => {
    await recordAttemptAggregate(true, '2026-09-28T10:00:00.000Z');
    await recordAttemptAggregate(false, '2026-09-28T11:00:00.000Z');
    const rows = await db.dailyStats.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.questionsAttempted).toBe(2);
    expect(rows[0]!.questionsCorrect).toBe(1);
  });

  it('accumulates study seconds from multiple sources', async () => {
    await recordStudyAggregate(1500, '2026-09-28T10:00:00.000Z');
    await recordStudyAggregate(600, '2026-09-28T12:00:00.000Z');
    const row = await db.dailyStats.get('2026-09-28');
    expect(row?.studySec).toBe(2100);
  });

  it('records revisions, flashcards and mocks without clobbering each other', async () => {
    const ts = '2026-09-28T10:00:00.000Z';
    await recordAttemptAggregate(true, ts);
    await recordRevisionAggregate(ts);
    await recordFlashcardsAggregate(5, ts);
    await recordMockAggregate(ts);
    const row = await db.dailyStats.get('2026-09-28');
    expect(row?.questionsAttempted).toBe(1);
    expect(row?.revisions).toBe(1);
    expect(row?.flashcardsReviewed).toBe(5);
    expect(row?.mocksCompleted).toBe(1);
    expect(row?.studySec).toBe(0);
  });

  it('clamps negative study seconds', async () => {
    await recordStudyAggregate(-100, '2026-09-28T10:00:00.000Z');
    const row = await db.dailyStats.get('2026-09-28');
    expect(row?.studySec).toBe(0);
  });
});

describe('rebuildAggregates', () => {
  // Seeded days are relative to today so the streak assertion is deterministic.
  const DAY1 = toLocalDateKey(new Date());
  const DAY2 = toLocalDateKey(new Date(Date.now() - 86_400_000));

  async function seedRaw() {
    await db.attempts.bulkAdd([
      { id: 'a1', questionId: 'q1', selectedAnswer: 0, correct: true, timeSpentSec: 30, mode: 'practice', timestamp: `${DAY1}T10:00:00.000Z` },
      { id: 'a2', questionId: 'q2', selectedAnswer: 1, correct: false, timeSpentSec: 45, mode: 'practice', timestamp: `${DAY1}T11:00:00.000Z` },
      { id: 'a3', questionId: 'q3', selectedAnswer: 2, correct: true, timeSpentSec: 60, mode: 'mock', mockId: 'm1', timestamp: `${DAY2}T09:00:00.000Z` },
    ]);
    await db.studySessions.add({
      id: 's1', durationSec: 1500, source: 'focus',
      startedAt: `${DAY1}T08:00:00.000Z`, endedAt: `${DAY1}T08:25:00.000Z`,
    });
    await db.revisionLogs.add({
      id: 'r1', subject: 'physics', chapter: 'Kinematics', mode: '5min',
      timestamp: `${DAY1}T12:00:00.000Z`, durationSec: 300,
    });
    await db.mocks.add({
      id: 'm1', status: 'completed', createdAt: `${DAY2}T08:00:00.000Z`,
      config: {}, responses: {}, markedForReview: [], visited: [],
      startedAt: `${DAY2}T08:00:00.000Z`, endsAt: Date.now(),
      result: { submittedAt: `${DAY2}T09:30:00.000Z` },
    } as never);
    await db.mocks.add({
      id: 'm2', status: 'in-progress', createdAt: `${DAY1}T08:00:00.000Z`,
      config: {}, responses: {}, markedForReview: [], visited: [],
      startedAt: `${DAY1}T08:00:00.000Z`, endsAt: Date.now(), result: null,
    } as never);
    await db.flashcards.bulkAdd([
      { id: 'f1', lastReviewedAt: `${DAY1}T13:00:00.000Z` } as never,
      { id: 'f2', lastReviewedAt: null } as never,
    ]);
  }

  it('recomputes dailyStats from raw records', async () => {
    await seedRaw();
    const { days } = await rebuildAggregates();
    expect(days).toBe(2);

    const d1 = await db.dailyStats.get(DAY1);
    expect(d1?.questionsAttempted).toBe(2);
    expect(d1?.questionsCorrect).toBe(1);
    expect(d1?.studySec).toBe(1500);
    expect(d1?.revisions).toBe(1);
    expect(d1?.mocksCompleted).toBe(0); // in-progress mock must not count
    expect(d1?.flashcardsReviewed).toBe(1); // only the reviewed card counts

    const d2 = await db.dailyStats.get(DAY2);
    expect(d2?.questionsAttempted).toBe(1);
    expect(d2?.questionsCorrect).toBe(1);
    expect(d2?.mocksCompleted).toBe(1);
  });

  it('rebuilds the streak from the rebuilt stats', async () => {
    await seedRaw();
    await db.streak.clear(); // simulate a lost/corrupt streak record
    await rebuildAggregates();

    const streak = await db.streak.get('streak');
    // DAY1 (today) and DAY2 (yesterday) both count -> a 2-day live streak.
    expect(streak?.current).toBe(2);
    expect(streak?.longest).toBe(2);
  });

  it('replaces stale aggregates instead of adding to them', async () => {
    await seedRaw();
    await db.dailyStats.put({
      date: DAY1, questionsAttempted: 999, questionsCorrect: 0,
      studySec: 0, revisions: 0, flashcardsReviewed: 0, mocksCompleted: 0,
    });
    await rebuildAggregates();
    const d1 = await db.dailyStats.get(DAY1);
    expect(d1?.questionsAttempted).toBe(2);
  });

  it('ensureAggregates rebuilds only when stats are missing but raw data exists', async () => {
    // Genuine first launch: nothing anywhere — must stay a no-op.
    await ensureAggregates();
    expect(await db.dailyStats.count()).toBe(0);

    await seedRaw();
    await ensureAggregates();
    expect(await db.dailyStats.count()).toBe(2);

    // Aggregates present: must not wipe them.
    await db.dailyStats.put({
      date: '2099-01-01', questionsAttempted: 1, questionsCorrect: 1,
      studySec: 0, revisions: 0, flashcardsReviewed: 0, mocksCompleted: 0,
    });
    await ensureAggregates();
    const rows = await db.dailyStats.toArray();
    expect(rows.some((r) => r.date === '2099-01-01')).toBe(true);
  });
});
