import { describe, expect, it } from 'vitest';
import type { Flashcard, ReviewLogEntry } from '@/types/content';
import {
  cardCounts, easeBuckets, forecast, intervalBuckets, reviewsByDay, studyStreakDays, todaySummary, trueRetention,
} from '../flashcardStats';
import { addDaysToKey, toLocalDateKey } from '../time';

const TODAY = toLocalDateKey(new Date());
const day = (n: number) => addDaysToKey(TODAY, n);

function card(id: string, o: Partial<Flashcard> = {}): Flashcard {
  return { id, deckId: 'd', front: 'f', back: 'b', easeFactor: 2.5, intervalDays: 0, repetitions: 0, dueDate: TODAY, status: 'new', lastReviewedAt: null, ...o };
}
const review = (id: string, interval: number, o: Partial<Flashcard> = {}) =>
  card(id, { status: 'review', intervalDays: interval, repetitions: 3, ...o });
function log(d: string, o: Partial<ReviewLogEntry> = {}): ReviewLogEntry {
  return { id: Math.random().toString(36), cardId: 'c', deckId: 'd', ts: 0, day: d, rating: 'good', kind: 'review', intervalBefore: 5, intervalAfter: 10, easeAfter: 2.5, durationMs: 6000, ...o };
}

describe('flashcard statistics', () => {
  it('counts cards by state, with suspended and buried kept apart', () => {
    const cards = [
      card('n'), review('y', 10), review('m', 30), card('l', { status: 'learning', dueAt: 1, step: 0 }),
      card('s', { suspended: true }), card('b', { buriedUntil: day(1) }), card('past', { buriedUntil: day(-1) }),
    ];
    expect(cardCounts(cards, TODAY)).toEqual({ new: 2, learning: 1, young: 1, mature: 1, suspended: 1, buried: 1, total: 7 });
  });

  it('reviewsByDay covers every day, splits by card state and sums minutes', () => {
    const rows = reviewsByDay([
      log(TODAY, { kind: 'new' }), log(TODAY, { kind: 'learning' }), log(TODAY), log(TODAY), log(day(-2)), log(day(-40)),
    ], TODAY, 7);
    expect(rows).toHaveLength(7);
    expect(rows[6]).toMatchObject({ day: TODAY, new: 1, learning: 1, review: 2, total: 4, minutes: 0.4 });
    expect(rows[4]).toMatchObject({ day: day(-2), total: 1 });
    expect(rows.reduce((n, r) => n + r.total, 0)).toBe(5); // the 40-day-old entry is outside the window
  });

  it('forecast puts overdue cards on today and ignores new and suspended ones', () => {
    const cards = [review('a', 5, { dueDate: day(-3) }), review('b', 5, { dueDate: TODAY }), review('c', 5, { dueDate: day(2) }), review('x', 5, { dueDate: day(2), suspended: true }), card('n')];
    const f = forecast(cards, TODAY, 5);
    expect(f.map((d) => d.count)).toEqual([2, 0, 1, 0, 0]);
  });

  it('buckets intervals and ease', () => {
    const cards = [review('1', 1), review('2', 3), review('3', 21), review('4', 200), review('5', 5, { easeFactor: 1.3 }), card('n')];
    expect(intervalBuckets(cards).map((b) => b.count)).toEqual([1, 1, 1, 0, 1, 0, 0, 1]);
    expect(easeBuckets(cards).map((b) => b.count)).toEqual([1, 0, 0, 4, 0]);
  });

  it('true retention separates young from mature cards and ignores learning steps', () => {
    const r = trueRetention([
      log(TODAY, { intervalBefore: 3 }), log(TODAY, { intervalBefore: 3, rating: 'again' }),
      log(TODAY, { intervalBefore: 40 }), log(day(-1), { intervalBefore: 40 }), log(TODAY, { kind: 'new', rating: 'again' }),
      log(day(-90), { intervalBefore: 40, rating: 'again' }),
    ], TODAY, 30);
    expect(r.young).toEqual({ total: 2, correct: 1, percent: 50 });
    expect(r.mature).toEqual({ total: 2, correct: 2, percent: 100 });
    expect(r.all.percent).toBe(75);
    expect(trueRetention([], TODAY, 30).all.percent).toBeNull();
  });

  it("today's summary and the study streak", () => {
    const entries = [log(TODAY), log(TODAY, { rating: 'again' }), log(day(-1)), log(day(-2)), log(day(-4))];
    expect(todaySummary(entries, TODAY)).toEqual({ answered: 2, again: 1, minutes: 0.2, correctPercent: 50 });
    expect(studyStreakDays(entries, TODAY)).toBe(3);
    expect(studyStreakDays([log(day(-1))], TODAY)).toBe(1); // today not studied yet: streak still alive
    expect(studyStreakDays([log(day(-3))], TODAY)).toBe(0);
  });
});
