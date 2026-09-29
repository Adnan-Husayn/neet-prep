/**
 * Mistake Book outcomes with spaced repetition (spec Section 16 + SM-2).
 * Runs against fake IndexedDB; only Date is faked so days can advance.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/db/database';
import { applyMistakeOutcome } from '../mistakeOutcomes';

/** Move "now" to day N of the test (day 0 = 2026-09-29, local noon). */
function setDay(n: number) {
  vi.setSystemTime(new Date(2026, 8, 29 + n, 12, 0, 0));
}

async function only() {
  const all = await db.mistakes.toArray();
  expect(all).toHaveLength(1);
  return all[0]!;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setDay(0);
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('mistake outcomes with spaced repetition', () => {
  it('a wrong answer creates a mistake due tomorrow', async () => {
    await applyMistakeOutcome('q1', false, 0, 2, 'practice');
    const m = await only();
    expect(m.dueDate).toBe('2026-09-30');
    expect(m.repetitions).toBe(1);
    expect(m.intervalDays).toBe(1);
    expect(m.resolved).toBe(false);
  });

  it('a correct answer when due pushes the review out, and a second correct day resolves it', async () => {
    await applyMistakeOutcome('q1', false, 0, 2, 'practice');
    setDay(1); // due
    await applyMistakeOutcome('q1', true, 2, 2, 'practice');
    let m = await only();
    expect(m.correctStreak).toBe(1);
    expect(m.repetitions).toBe(2);
    expect(m.intervalDays).toBe(6);
    expect(m.dueDate).toBe('2026-10-06'); // day 1 + 6
    expect(m.resolved).toBe(false);

    setDay(7); // due again
    await applyMistakeOutcome('q1', true, 2, 2, 'practice');
    m = await only();
    expect(m.resolved).toBe(true);
    expect(m.correctStreak).toBe(2);
  });

  it('a correct answer before it is due counts toward resolution but does not move the schedule', async () => {
    await applyMistakeOutcome('q1', false, 0, 2, 'practice');
    setDay(1);
    await applyMistakeOutcome('q1', true, 2, 2, 'practice'); // due, rescheduled to day 7
    const afterFirst = await only();
    setDay(2); // not due (next due day 7), but a separate day
    await applyMistakeOutcome('q1', true, 2, 2, 'practice');
    const m = await only();
    expect(m.resolved).toBe(true);
    expect(m.dueDate).toBe(afterFirst.dueDate);
    expect(m.intervalDays).toBe(afterFirst.intervalDays);
  });

  it('a wrong answer resets the schedule to tomorrow and the correct streak', async () => {
    await applyMistakeOutcome('q1', false, 0, 2, 'practice');
    setDay(1);
    await applyMistakeOutcome('q1', true, 2, 2, 'practice'); // streak 1, due day 7
    setDay(7);
    await applyMistakeOutcome('q1', false, 1, 2, 'practice');
    const m = await only();
    expect(m.correctStreak).toBe(0);
    expect(m.repetitions).toBe(0);
    expect(m.intervalDays).toBe(1);
    expect(m.dueDate).toBe('2026-10-07'); // day 7 + 1
    expect(m.selectedAnswer).toBe(1);
  });

  it('a second correct answer on the same day does not count twice', async () => {
    await applyMistakeOutcome('q1', false, 0, 2, 'practice');
    setDay(1);
    await applyMistakeOutcome('q1', true, 2, 2, 'practice');
    const first = await only();
    await applyMistakeOutcome('q1', true, 2, 2, 'practice');
    expect(await only()).toEqual(first);
  });

  it('a mistake saved before scheduling existed is due now and gets scheduled on review', async () => {
    await db.mistakes.add({
      id: 'legacy', questionId: 'q1', selectedAnswer: 0, correctAnswer: 2, category: null, note: '',
      timestamp: new Date(2026, 8, 20).toISOString(), source: 'practice', resolved: false, resolvedAt: null,
      correctStreak: 0, lastPracticedAt: new Date(2026, 8, 20).toISOString(),
    });
    await applyMistakeOutcome('q1', true, 2, 2, 'practice');
    const m = await only();
    expect(m.correctStreak).toBe(1);
    expect(m.intervalDays).toBe(6);
    expect(m.dueDate).toBe('2026-10-05'); // day 0 + 6
  });

  it('a correct answer with no mistake on file does nothing', async () => {
    await applyMistakeOutcome('q1', true, 2, 2, 'practice');
    expect(await db.mistakes.count()).toBe(0);
  });
});
