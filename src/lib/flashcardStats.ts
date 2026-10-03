/** Pure statistics for the flashcard Stats page, built from the cards and the review log. */
import type { Flashcard, ReviewLogEntry } from '@/types/content';
import { cardKind } from './ankiSched';
import { addDaysToKey, daysBetween } from './time';

export interface CardCounts {
  new: number;
  learning: number;
  /** Review cards with an interval under 21 days. */
  young: number;
  /** Review cards with an interval of 21 days or more. */
  mature: number;
  suspended: number;
  buried: number;
  total: number;
}

export function cardCounts(cards: Flashcard[], todayKey: string): CardCounts {
  const out: CardCounts = { new: 0, learning: 0, young: 0, mature: 0, suspended: 0, buried: 0, total: cards.length };
  for (const c of cards) {
    if (c.suspended) { out.suspended += 1; continue; }
    if (c.buriedUntil && c.buriedUntil > todayKey) { out.buried += 1; continue; }
    const k = cardKind(c);
    if (k === 'new') out.new += 1;
    else if (k === 'learning' || k === 'relearning') out.learning += 1;
    else if (c.intervalDays >= 21) out.mature += 1;
    else out.young += 1;
  }
  return out;
}

export interface DayReviews {
  day: string;
  new: number;
  learning: number;
  review: number;
  total: number;
  minutes: number;
}

/** Answers per day for the last `days` days (oldest first), split by what the card was. */
export function reviewsByDay(log: ReviewLogEntry[], todayKey: string, days: number): DayReviews[] {
  const rows = new Map<string, DayReviews>();
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = addDaysToKey(todayKey, -i);
    rows.set(day, { day, new: 0, learning: 0, review: 0, total: 0, minutes: 0 });
  }
  for (const e of log) {
    const r = rows.get(e.day);
    if (!r) continue;
    if (e.kind === 'new') r.new += 1;
    else if (e.kind === 'review') r.review += 1;
    else r.learning += 1;
    r.total += 1;
    r.minutes += e.durationMs / 60_000;
  }
  return [...rows.values()].map((r) => ({ ...r, minutes: Math.round(r.minutes * 10) / 10 }));
}

export interface DayCount { day: string; count: number }

/** Review cards due on each of the next `days` days (overdue cards count as today). */
export function forecast(cards: Flashcard[], todayKey: string, days: number): DayCount[] {
  const out: DayCount[] = [];
  for (let i = 0; i < days; i += 1) out.push({ day: addDaysToKey(todayKey, i), count: 0 });
  for (const c of cards) {
    if (c.suspended) continue;
    const k = cardKind(c);
    if (k === 'new') continue;
    const offset = Math.max(0, daysBetween(todayKey, c.dueDate));
    const slot = out[offset];
    if (slot) slot.count += 1;
  }
  return out;
}

export interface Bucket { label: string; count: number }

function bucketise(values: number[], edges: { label: string; max: number }[]): Bucket[] {
  const out = edges.map((e) => ({ label: e.label, count: 0 }));
  for (const v of values) {
    const i = edges.findIndex((e) => v <= e.max);
    out[i === -1 ? out.length - 1 : i]!.count += 1;
  }
  return out;
}

export function intervalBuckets(cards: Flashcard[]): Bucket[] {
  const values = cards.filter((c) => cardKind(c) === 'review').map((c) => c.intervalDays);
  return bucketise(values, [
    { label: '1d', max: 1 }, { label: '2–3d', max: 3 }, { label: '4–7d', max: 7 }, { label: '8–14d', max: 14 },
    { label: '15–30d', max: 30 }, { label: '1–2mo', max: 60 }, { label: '2–4mo', max: 120 }, { label: '4mo+', max: Infinity },
  ]);
}

export function easeBuckets(cards: Flashcard[]): Bucket[] {
  const values = cards.filter((c) => c.status !== 'new').map((c) => Math.round(c.easeFactor * 100));
  return bucketise(values, [
    { label: '<150%', max: 149 }, { label: '150–199%', max: 199 }, { label: '200–249%', max: 249 },
    { label: '250–299%', max: 299 }, { label: '300%+', max: Infinity },
  ]);
}

export interface Retention {
  total: number;
  correct: number;
  /** 0–100, or null when there were no reviews. */
  percent: number | null;
}

const retention = (total: number, correct: number): Retention => ({
  total, correct, percent: total === 0 ? null : Math.round((correct / total) * 1000) / 10,
});

/** True retention: of the review-state answers in the last `days` days, how many were not "Again". */
export function trueRetention(log: ReviewLogEntry[], todayKey: string, days: number): { young: Retention; mature: Retention; all: Retention } {
  const since = addDaysToKey(todayKey, -(days - 1));
  let yT = 0, yC = 0, mT = 0, mC = 0;
  for (const e of log) {
    if (e.kind !== 'review' || e.day < since || e.day > todayKey) continue;
    const ok = e.rating !== 'again';
    if (e.intervalBefore >= 21) { mT += 1; if (ok) mC += 1; } else { yT += 1; if (ok) yC += 1; }
  }
  return { young: retention(yT, yC), mature: retention(mT, mC), all: retention(yT + mT, yC + mC) };
}

export interface TodaySummary { answered: number; again: number; minutes: number; correctPercent: number | null }

export function todaySummary(log: ReviewLogEntry[], todayKey: string): TodaySummary {
  const today = log.filter((e) => e.day === todayKey);
  const again = today.filter((e) => e.rating === 'again').length;
  return {
    answered: today.length,
    again,
    minutes: Math.round(today.reduce((n, e) => n + e.durationMs, 0) / 6000) / 10,
    correctPercent: today.length === 0 ? null : Math.round(((today.length - again) / today.length) * 1000) / 10,
  };
}

/** Current streak of days with at least one answer, counting back from today (or yesterday). */
export function studyStreakDays(log: ReviewLogEntry[], todayKey: string): number {
  const days = new Set(log.map((e) => e.day));
  let d = days.has(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  let n = 0;
  while (days.has(d)) { n += 1; d = addDaysToKey(d, -1); }
  return n;
}
