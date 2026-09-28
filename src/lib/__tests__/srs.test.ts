import { describe, expect, it } from 'vitest';
import type { Flashcard } from '@/types/content';
import { buildQueue, deckCounts, gradeCard, isDue, isMastered, MASTERED_INTERVAL_DAYS } from '../srs';
import { addDaysToKey, toLocalDateKey } from '../time';

function card(overrides: Partial<Flashcard> = {}): Flashcard {
  return {
    id: 'c1',
    deckId: 'd1',
    front: 'front',
    back: 'back',
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueDate: '2026-01-01',
    status: 'new',
    lastReviewedAt: null,
    ...overrides,
  };
}

const TODAY = new Date(2026, 0, 10); // 2026-01-10 local
const TODAY_KEY = toLocalDateKey(TODAY);

describe('SM-2 grading (spec Section 13)', () => {
  it('a new card rated Good graduates to review with a 1-day interval', () => {
    const u = gradeCard(card(), 'good', TODAY);
    expect(u.status).toBe('review');
    expect(u.repetitions).toBe(1);
    expect(u.intervalDays).toBe(1);
    expect(u.dueDate).toBe(addDaysToKey(TODAY_KEY, 1));
  });

  it('Again resets repetitions and sends the card back to learning', () => {
    const review = card({ status: 'review', repetitions: 5, intervalDays: 20, easeFactor: 2.3 });
    const u = gradeCard(review, 'again', TODAY);
    expect(u.status).toBe('learning');
    expect(u.repetitions).toBe(0);
    expect(u.intervalDays).toBe(1);
  });

  it('the classic sequence: 1 day, then 6 days, then interval × ease', () => {
    const first = gradeCard(card(), 'good', TODAY);
    expect(first.intervalDays).toBe(1);
    const second = gradeCard({ ...card(), ...first, status: 'review' }, 'good', TODAY);
    expect(second.intervalDays).toBe(6);
    const third = gradeCard({ ...card(), ...second, status: 'review' }, 'good', TODAY);
    expect(third.intervalDays).toBe(Math.round(6 * second.easeFactor));
  });

  it('ease factor drops on Hard and rises on Easy, floored at 1.3', () => {
    const hard = gradeCard(card(), 'hard', TODAY);
    expect(hard.easeFactor).toBeLessThan(2.5);
    const easy = gradeCard(card(), 'easy', TODAY);
    expect(easy.easeFactor).toBeGreaterThan(2.5);
    const low = gradeCard(card({ easeFactor: 1.3 }), 'hard', TODAY);
    expect(low.easeFactor).toBe(1.3);
  });

  it('Hard on a new card keeps it in learning', () => {
    const u = gradeCard(card(), 'hard', TODAY);
    expect(u.status).toBe('learning');
    expect(u.repetitions).toBe(1);
  });

  it('a card becomes mastered when its interval reaches 21 days', () => {
    expect(MASTERED_INTERVAL_DAYS).toBe(21);
    expect(isMastered(20)).toBe(false);
    expect(isMastered(21)).toBe(true);
    const almost = card({ status: 'review', repetitions: 4, intervalDays: 15, easeFactor: 2.5 });
    const u = gradeCard(almost, 'good', TODAY);
    expect(u.intervalDays).toBeGreaterThanOrEqual(21);
    expect(u.status).toBe('mastered');
  });

  it('grading is pure: the input card is not mutated', () => {
    const c = card();
    gradeCard(c, 'easy', TODAY);
    expect(c.status).toBe('new');
    expect(c.repetitions).toBe(0);
  });
});

describe('due logic and queues', () => {
  it('due means due date is today or earlier', () => {
    expect(isDue(card({ dueDate: TODAY_KEY }), TODAY_KEY)).toBe(true);
    expect(isDue(card({ dueDate: '2026-01-01' }), TODAY_KEY)).toBe(true);
    expect(isDue(card({ dueDate: addDaysToKey(TODAY_KEY, 1) }), TODAY_KEY)).toBe(false);
  });

  it('buildQueue puts due reviews before new cards and honours the limits', () => {
    const cards = [
      card({ id: 'r1', status: 'review', dueDate: '2026-01-01' }),
      card({ id: 'r2', status: 'learning', dueDate: TODAY_KEY }),
      card({ id: 'r3', status: 'review', dueDate: addDaysToKey(TODAY_KEY, 5) }), // not due
      card({ id: 'n1', status: 'new' }),
      card({ id: 'n2', status: 'new' }),
      card({ id: 'n3', status: 'new' }),
    ];
    const q = buildQueue(cards, { newPerDay: 2, maxReviews: 10, todayKey: TODAY_KEY });
    expect(q.queue.map((c) => c.id)).toEqual(['r1', 'r2', 'n1', 'n2']);
    expect(q.reviews).toHaveLength(2);
    expect(q.newCards).toHaveLength(2);
  });

  it('maxReviews caps the due reviews', () => {
    const cards = Array.from({ length: 10 }, (_, i) =>
      card({ id: `r${i}`, status: 'review', dueDate: '2026-01-01' }),
    );
    const q = buildQueue(cards, { newPerDay: 20, maxReviews: 3, todayKey: TODAY_KEY });
    expect(q.reviews).toHaveLength(3);
  });

  it('deckCounts separates new, due and mastered', () => {
    const cards = [
      card({ id: 'a', status: 'new' }),
      card({ id: 'b', status: 'review', dueDate: '2026-01-01' }),
      card({ id: 'c', status: 'mastered', dueDate: '2026-01-01' }),
      card({ id: 'd', status: 'review', dueDate: addDaysToKey(TODAY_KEY, 3) }),
    ];
    expect(deckCounts(cards, TODAY_KEY)).toEqual({ new: 1, due: 2, mastered: 1, total: 4 });
  });
});
