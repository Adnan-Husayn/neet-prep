import { describe, expect, it } from 'vitest';
import type { Flashcard } from '@/types/content';
import { cardKind, formatWait, gradeAnki, nextCard, previewIntervals, DEFAULT_ANKI_OPTIONS } from '../ankiSched';
import { addDaysToKey, toLocalDateKey } from '../time';

const NOW = new Date(2026, 0, 10, 9, 0, 0);
const TODAY = toLocalDateKey(NOW);
const MIN = 60_000;

function card(o: Partial<Flashcard> = {}): Flashcard {
  return {
    id: 'c', deckId: 'd', front: 'f', back: 'b', easeFactor: 2.5, intervalDays: 0, repetitions: 0,
    dueDate: TODAY, status: 'new', lastReviewedAt: null, ...o,
  };
}
const review = (o: Partial<Flashcard> = {}) =>
  card({ status: 'review', intervalDays: 10, repetitions: 4, dueDate: TODAY, ...o });
/** Apply an update to a card. */
const apply = (c: Flashcard, u: ReturnType<typeof gradeAnki>): Flashcard => ({ ...c, ...u, dueAt: u.dueAt, step: u.step, relearning: u.relearning });
const nofuzz = { fuzz: false };

describe('Anki scheduler — new cards and learning steps', () => {
  it('Again on a new card: learning, back in 1 minute', () => {
    const u = gradeAnki(card(), 'again', NOW, null, nofuzz);
    expect(u.status).toBe('learning');
    expect(u.step).toBe(0);
    expect(u.dueAt).toBe(NOW.getTime() + 1 * MIN);
  });

  it('Good walks the steps 1m → 10m → graduates to a 1-day review', () => {
    const a = apply(card(), gradeAnki(card(), 'good', NOW, null, nofuzz));
    expect(a.status).toBe('learning');
    expect(a.step).toBe(1);
    expect(a.dueAt).toBe(NOW.getTime() + 10 * MIN);
    const g = gradeAnki(a, 'good', NOW, null, nofuzz);
    expect(g.status).toBe('review');
    expect(g.intervalDays).toBe(1);
    expect(g.dueDate).toBe(addDaysToKey(TODAY, 1));
    expect(g.dueAt).toBeUndefined();
    expect(g.easeFactor).toBe(2.5);
  });

  it('Hard on step 0 waits the average of the first two steps (5.5 min)', () => {
    const u = gradeAnki(card(), 'hard', NOW, null, nofuzz);
    expect(u.step).toBe(0);
    expect(u.dueAt).toBe(NOW.getTime() + 5.5 * MIN);
  });

  it('Easy on a new card graduates with the easy interval (4 days)', () => {
    const u = gradeAnki(card(), 'easy', NOW, null, nofuzz);
    expect(u.status).toBe('review');
    expect(u.intervalDays).toBe(4);
  });

  it('Again mid-learning returns to the first step', () => {
    const a = apply(card(), gradeAnki(card(), 'good', NOW, null, nofuzz));
    const u = gradeAnki(a, 'again', NOW, null, nofuzz);
    expect(u.step).toBe(0);
    expect(u.dueAt).toBe(NOW.getTime() + 1 * MIN);
  });

  it('custom steps and no steps are honoured', () => {
    const u = gradeAnki(card(), 'good', NOW, { learnSteps: [] }, nofuzz);
    expect(u.status).toBe('review');
    const v = gradeAnki(card(), 'again', NOW, { learnSteps: [30, 1440] }, nofuzz);
    expect(v.dueAt).toBe(NOW.getTime() + 30 * MIN);
  });
});

describe('Anki scheduler — reviews', () => {
  it('Good: interval × ease, ease unchanged', () => {
    const u = gradeAnki(review(), 'good', NOW, null, nofuzz);
    expect(u.intervalDays).toBe(25);
    expect(u.easeFactor).toBe(2.5);
    expect(u.dueDate).toBe(addDaysToKey(TODAY, 25));
  });

  it('Hard: ×1.2 and ease −0.15; Easy: ×ease×1.3 and ease +0.15', () => {
    const h = gradeAnki(review(), 'hard', NOW, null, nofuzz);
    expect(h.intervalDays).toBe(12);
    expect(h.easeFactor).toBe(2.35);
    const e = gradeAnki(review(), 'easy', NOW, null, nofuzz);
    expect(e.intervalDays).toBe(32);
    expect(e.easeFactor).toBe(2.65);
  });

  it('intervals keep Again < Hard < Good < Easy even for tiny intervals', () => {
    const c = review({ intervalDays: 1, easeFactor: 1.3 });
    const h = gradeAnki(c, 'hard', NOW, null, nofuzz).intervalDays;
    const g = gradeAnki(c, 'good', NOW, null, nofuzz).intervalDays;
    const e = gradeAnki(c, 'easy', NOW, null, nofuzz).intervalDays;
    expect(h).toBeGreaterThan(1);
    expect(g).toBeGreaterThan(h);
    expect(e).toBeGreaterThan(g);
  });

  it('overdue cards earn a bonus (Good adds half the days late)', () => {
    const late = review({ dueDate: addDaysToKey(TODAY, -10) });
    expect(gradeAnki(late, 'good', NOW, null, nofuzz).intervalDays).toBe(Math.floor((10 + 5) * 2.5));
  });

  it('ease never falls below 1.3', () => {
    const c = review({ easeFactor: 1.35 });
    expect(gradeAnki(c, 'hard', NOW, null, nofuzz).easeFactor).toBe(1.3);
    expect(gradeAnki(c, 'again', NOW, null, nofuzz).easeFactor).toBe(1.3);
  });

  it('interval modifier and the maximum interval apply', () => {
    expect(gradeAnki(review(), 'good', NOW, { intervalModifier: 0.8 }, nofuzz).intervalDays).toBe(20);
    expect(gradeAnki(review({ intervalDays: 30000 }), 'good', NOW, null, nofuzz).intervalDays).toBe(36500);
  });

  it('fuzz stays within Anki\'s range and is reproducible with a seeded rng', () => {
    const lo = gradeAnki(review({ intervalDays: 20 }), 'good', NOW, null, { rng: () => 0 }).intervalDays;
    const hi = gradeAnki(review({ intervalDays: 20 }), 'good', NOW, null, { rng: () => 0.999 }).intervalDays;
    // 20 × 2.5 = 50 days; Anki fuzzes ±max(4, 5%) = ±4.
    expect(lo).toBe(46);
    expect(hi).toBe(54);
  });
});

describe('Anki scheduler — lapses, relearning, leeches', () => {
  it('Again on a review card: lapse, ease −0.2, relearn in 10 minutes', () => {
    const u = gradeAnki(review(), 'again', NOW, null, nofuzz);
    expect(u.status).toBe('learning');
    expect(u.relearning).toBe(true);
    expect(u.lapses).toBe(1);
    expect(u.easeFactor).toBe(2.3);
    expect(u.dueAt).toBe(NOW.getTime() + 10 * MIN);
    expect(u.intervalDays).toBe(1); // 0% of 10, floored at the minimum
    expect(cardKind(apply(review(), u))).toBe('relearning');
  });

  it('passing relearning graduates back to review with the lapse interval', () => {
    const lapsed = apply(review({ intervalDays: 20 }), gradeAnki(review({ intervalDays: 20 }), 'again', NOW, { lapseMultiplier: 0.5 }, nofuzz));
    expect(lapsed.intervalDays).toBe(10);
    const g = gradeAnki(lapsed, 'good', NOW, { lapseMultiplier: 0.5 }, nofuzz);
    expect(g.status).toBe('review');
    expect(g.intervalDays).toBe(10);
    expect(g.relearning).toBeUndefined();
  });

  it('the 8th lapse flags a leech', () => {
    const u = gradeAnki(review({ lapses: 7 }), 'again', NOW, null, nofuzz);
    expect(u.lapses).toBe(8);
    expect(u.leech).toBe(true);
    expect(gradeAnki(review({ lapses: 3 }), 'again', NOW, null, nofuzz).leech).toBeUndefined();
  });

  it('no relearning steps: straight back to review by days', () => {
    const u = gradeAnki(review(), 'again', NOW, { relearnSteps: [] }, nofuzz);
    expect(u.status).toBe('review');
    expect(u.dueDate).toBe(addDaysToKey(TODAY, 1));
  });

  it('a legacy learning card without dueAt is treated as a review card', () => {
    const legacy = card({ status: 'learning', intervalDays: 1, repetitions: 0 });
    expect(cardKind(legacy)).toBe('review');
    expect(gradeAnki(legacy, 'good', NOW, null, nofuzz).status).toBe('review');
  });

  it('cards reaching 21 days are mastered', () => {
    expect(gradeAnki(review({ intervalDays: 10 }), 'good', NOW, null, nofuzz).status).toBe('mastered');
  });
});

describe('previews and session ordering', () => {
  it('formats waits like Anki', () => {
    expect(formatWait(30_000)).toBe('<1m');
    expect(formatWait(10 * MIN)).toBe('10m');
    expect(formatWait(3 * 3_600_000)).toBe('3h');
    expect(formatWait(4 * 86_400_000)).toBe('4d');
    expect(formatWait(45 * 86_400_000)).toBe('1.5mo');
    expect(formatWait(400 * 86_400_000)).toBe('1.1y');
  });

  it('button captions for a new card: 1m, 6m, 10m, 4d', () => {
    expect(previewIntervals(card(), NOW)).toEqual({ again: '1m', hard: '6m', good: '10m', easy: '4d' });
  });

  it('captions for a review card', () => {
    expect(previewIntervals(review(), NOW)).toEqual({ again: '10m', hard: '12d', good: '25d', easy: '1.1mo' });
  });

  it('nextCard: due learning first, then pending, then learn-ahead', () => {
    const learning = card({ id: 'L', status: 'learning', dueAt: NOW.getTime() - MIN, step: 0 });
    const soon = card({ id: 'S', status: 'learning', dueAt: NOW.getTime() + 10 * MIN, step: 1 });
    const far = card({ id: 'F', status: 'learning', dueAt: NOW.getTime() + 60 * MIN, step: 1 });
    const rev = review({ id: 'R' });
    expect(nextCard([learning, rev], ['R'], NOW)?.card.id).toBe('L');
    expect(nextCard([soon, rev], ['R'], NOW)?.card.id).toBe('R');
    expect(nextCard([soon, far], [], NOW)).toMatchObject({ from: 'ahead', card: { id: 'S' } });
    expect(nextCard([far], [], NOW)).toBeNull();
  });

  it('defaults match Anki', () => {
    expect(DEFAULT_ANKI_OPTIONS).toMatchObject({
      learnSteps: [1, 10], relearnSteps: [10], graduatingDays: 1, easyDays: 4, startEase: 2.5,
      easyBonus: 1.3, hardMultiplier: 1.2, intervalModifier: 1, maxIntervalDays: 36500, leechThreshold: 8,
    });
  });
});
