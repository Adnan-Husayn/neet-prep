/**
 * Pure SM-2 spaced-repetition logic (spec Section 13).
 *
 * Ratings: Again / Hard / Good / Easy (keys 1–4 in the UI).
 * States: New → Learning → Review → Mastered.
 * A card is Mastered when its interval reaches 21 days, but it stays
 * in the review rotation like any other due card.
 */

import type { Flashcard } from '@/types/content';
import { addDaysToKey, toLocalDateKey } from './time';

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

/** SM-2 quality mapped from the four ratings. */
export const RATING_QUALITY: Record<SrsRating, number> = {
  again: 0,
  hard: 3,
  good: 4,
  easy: 5,
};

/** A card is mastered when its interval reaches 21 days (spec Section 13). */
export const MASTERED_INTERVAL_DAYS = 21;

export function isMastered(intervalDays: number): boolean {
  return intervalDays >= MASTERED_INTERVAL_DAYS;
}

export interface SrsUpdate {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueDate: string;
  status: Flashcard['status'];
}

/**
 * Grade a card with SM-2. `today` is injectable for tests.
 * Returns the new scheduling fields (no persistence here).
 */
export function gradeCard(
  card: Pick<Flashcard, 'easeFactor' | 'intervalDays' | 'repetitions' | 'status'>,
  rating: SrsRating,
  today: Date = new Date(),
): SrsUpdate {
  const q = RATING_QUALITY[rating];
  const todayKey = toLocalDateKey(today);

  let { easeFactor, intervalDays, repetitions, status } = card;

  if (q < 3) {
    // Forgot: back to learning, short interval, streak reset.
    repetitions = 0;
    intervalDays = 1;
    status = 'learning';
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));

    // Ease adjustment (standard SM-2), floored at 1.3.
    easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - q) * (0.28 + (5 - q) * 0.02)));

    // Easy on a new/learning card jumps straight to a longer first interval.
    if (rating === 'easy' && repetitions <= 2) intervalDays = Math.max(intervalDays, 4);

    if (status === 'new') status = rating === 'hard' ? 'learning' : 'review';
    else if (status === 'learning') status = 'review';
  }

  if (isMastered(intervalDays)) status = 'mastered';

  return {
    easeFactor: Math.round(easeFactor * 100) / 100,
    intervalDays,
    repetitions,
    dueDate: addDaysToKey(todayKey, intervalDays),
    status,
  };
}

/** A card is due when its due date is today or earlier. */
export function isDue(card: Pick<Flashcard, 'dueDate'>, todayKey: string): boolean {
  return card.dueDate <= todayKey;
}

export interface StudyQueue {
  /** Due reviews (learning + review + mastered), oldest due first. */
  reviews: Flashcard[];
  /** Fresh cards, up to the daily new-card limit. */
  newCards: Flashcard[];
  /** Everything in study order: reviews first, then new cards. */
  queue: Flashcard[];
}

/**
 * Build today's study queue for a set of cards.
 * Reviews due today (capped by maxReviews) come before new cards
 * (capped by newPerDay).
 */
export function buildQueue(
  cards: Flashcard[],
  opts: { newPerDay: number; maxReviews: number; todayKey: string },
): StudyQueue {
  const due = cards
    .filter((c) => c.status !== 'new' && isDue(c, opts.todayKey))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id));
  const fresh = cards
    .filter((c) => c.status === 'new')
    .sort((a, b) => a.id.localeCompare(b.id));
  const reviews = due.slice(0, Math.max(0, opts.maxReviews));
  const newCards = fresh.slice(0, Math.max(0, opts.newPerDay));
  return { reviews, newCards, queue: [...reviews, ...newCards] };
}

/** Counts for the deck list: new, due, mastered. */
export function deckCounts(cards: Flashcard[], todayKey: string): { new: number; due: number; mastered: number; total: number } {
  let n = 0;
  let d = 0;
  let m = 0;
  for (const c of cards) {
    if (c.status === 'new') n += 1;
    else if (isDue(c, todayKey)) d += 1;
    if (c.status === 'mastered') m += 1;
  }
  return { new: n, due: d, mastered: m, total: cards.length };
}
