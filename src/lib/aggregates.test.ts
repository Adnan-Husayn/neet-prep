/**
 * Integration tests for the shared daily-aggregate recorders: every feature
 * funnels through these so DailyStats can't drift out of sync.
 * Runs against fake IndexedDB.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import {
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
