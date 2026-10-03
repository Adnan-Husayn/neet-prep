/**
 * Anki's classic (v2 / v3-compatible) scheduler for flashcards.
 *
 * New cards walk through minute-level learning steps, graduate to review
 * with a day interval, and reviews grow by ease × interval with Anki's
 * Hard / Good / Easy modifiers, overdue bonus and fuzz. Forgetting a review
 * card is a lapse: ease drops, it goes through relearning steps, and cards
 * with too many lapses are flagged as leeches.
 *
 * Mistake Book scheduling stays on the simpler SM-2 in srs.ts.
 */
import type { Flashcard } from '@/types/content';
import { addDaysToKey, daysBetween, toLocalDateKey } from './time';
import { isHidden, isMastered, type SrsRating } from './srs';

export interface AnkiOptions {
  /** Learning steps for new cards, in minutes. */
  learnSteps: number[];
  /** Relearning steps after a lapse, in minutes (empty = none). */
  relearnSteps: number[];
  /** Interval in days when a card graduates with Good. */
  graduatingDays: number;
  /** Interval in days when a new card is answered Easy. */
  easyDays: number;
  /** Starting ease (2.5 = 250%). */
  startEase: number;
  /** Extra multiplier on Easy reviews. */
  easyBonus: number;
  /** Interval multiplier on Hard reviews. */
  hardMultiplier: number;
  /** Scales every review interval. */
  intervalModifier: number;
  /** After a lapse, the new interval as a fraction of the old one (0 = reset). */
  lapseMultiplier: number;
  minLapseDays: number;
  maxIntervalDays: number;
  /** Lapses that make a card a leech (0 = never). */
  leechThreshold: number;
  /** Learning cards due within this many minutes may be shown early. */
  learnAheadMinutes: number;
  /** After answering, hide the other cards of the same note until tomorrow. */
  buryNewSiblings: boolean;
  buryReviewSiblings: boolean;
  /** What happens when a card becomes a leech. */
  leechAction: 'tag' | 'suspend';
}

export const DEFAULT_ANKI_OPTIONS: AnkiOptions = {
  learnSteps: [1, 10],
  relearnSteps: [10],
  graduatingDays: 1,
  easyDays: 4,
  startEase: 2.5,
  easyBonus: 1.3,
  hardMultiplier: 1.2,
  intervalModifier: 1,
  lapseMultiplier: 0,
  minLapseDays: 1,
  maxIntervalDays: 36500,
  leechThreshold: 8,
  learnAheadMinutes: 20,
  buryNewSiblings: true,
  buryReviewSiblings: true,
  leechAction: 'tag',
};

export function resolveOptions(o?: Partial<AnkiOptions> | null): AnkiOptions {
  return { ...DEFAULT_ANKI_OPTIONS, ...(o ?? {}) };
}

export type CardKind = 'new' | 'learning' | 'relearning' | 'review';

export function cardKind(c: Pick<Flashcard, 'status' | 'dueAt' | 'relearning'>): CardKind {
  if (c.status === 'new') return 'new';
  if (c.status === 'learning' && c.dueAt !== undefined) return c.relearning ? 'relearning' : 'learning';
  return 'review';
}

export interface AnkiUpdate {
  status: Flashcard['status'];
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueDate: string;
  dueAt?: number;
  step?: number;
  relearning?: boolean;
  leech?: boolean;
}

const MIN_EASE = 1.3;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Anki's v2 fuzz range for a review interval in days. */
function fuzzRange(ivl: number): [number, number] {
  if (ivl < 2) return [1, 1];
  if (ivl === 2) return [2, 3];
  let fuzz: number;
  if (ivl < 7) fuzz = Math.floor(ivl * 0.25);
  else if (ivl < 30) fuzz = Math.max(2, Math.floor(ivl * 0.15));
  else fuzz = Math.max(4, Math.floor(ivl * 0.05));
  fuzz = Math.max(fuzz, 1);
  return [ivl - fuzz, ivl + fuzz];
}

interface Ctx {
  now: Date;
  todayKey: string;
  o: AnkiOptions;
  rng: () => number;
  fuzz: boolean;
}

/** Anki's _constrainedIvl: modifier, fuzz, at least prev+1, capped at the max. */
function constrain(ivl: number, prev: number, c: Ctx): number {
  let v = Math.floor(ivl * c.o.intervalModifier);
  if (c.fuzz) {
    const [lo, hi] = fuzzRange(v);
    v = lo + Math.floor(c.rng() * (hi - lo + 1));
  }
  v = Math.max(v, prev + 1, 1);
  return Math.min(v, c.o.maxIntervalDays);
}

function inMinutes(minutes: number, base: Partial<AnkiUpdate>, c: Ctx): AnkiUpdate {
  const dueAt = c.now.getTime() + Math.round(minutes * 60_000);
  return {
    status: 'learning',
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    ...base,
    dueAt,
    dueDate: toLocalDateKey(new Date(dueAt)),
  };
}

function inDays(days: number, base: Partial<AnkiUpdate>, c: Ctx): AnkiUpdate {
  const intervalDays = Math.min(Math.max(1, days), c.o.maxIntervalDays);
  return {
    status: isMastered(intervalDays) ? 'mastered' : 'review',
    easeFactor: 2.5,
    repetitions: 0,
    lapses: 0,
    ...base,
    intervalDays,
    dueDate: addDaysToKey(c.todayKey, intervalDays),
    dueAt: undefined,
    step: undefined,
    relearning: undefined,
  };
}

function gradeLearning(card: Flashcard, rating: SrsRating, kind: CardKind, c: Ctx): AnkiUpdate {
  const relearn = kind === 'relearning';
  const steps = relearn ? c.o.relearnSteps : c.o.learnSteps;
  const idx = kind === 'new' ? 0 : Math.min(card.step ?? 0, Math.max(steps.length - 1, 0));
  const base: Partial<AnkiUpdate> = {
    easeFactor: kind === 'new' ? c.o.startEase : card.easeFactor,
    intervalDays: card.intervalDays,
    repetitions: card.repetitions + 1,
    lapses: card.lapses ?? 0,
    leech: card.leech,
  };
  const graduate = (easy: boolean): AnkiUpdate => {
    const days = relearn
      ? easy ? card.intervalDays + 1 : card.intervalDays
      : easy ? c.o.easyDays : c.o.graduatingDays;
    return inDays(days, base, c);
  };

  if (steps.length === 0) return graduate(rating === 'easy');
  if (rating === 'easy') return graduate(true);
  if (rating === 'again') return inMinutes(steps[0] ?? 1, { ...base, step: 0, relearning: relearn || undefined }, c);
  if (rating === 'hard') {
    let delay = steps[idx] ?? 1;
    if (idx === 0) delay = steps.length === 1 ? Math.min(delay * 1.5, 1440) : ((steps[0] ?? 1) + (steps[1] ?? 1)) / 2;
    return inMinutes(delay, { ...base, step: idx, relearning: relearn || undefined }, c);
  }
  // good
  const next = idx + 1;
  if (next >= steps.length) return graduate(false);
  return inMinutes(steps[next] ?? 1, { ...base, step: next, relearning: relearn || undefined }, c);
}

function gradeReview(card: Flashcard, rating: SrsRating, c: Ctx): AnkiUpdate {
  const ivl = Math.max(card.intervalDays, 1);
  const late = Math.max(0, daysBetween(card.dueDate, c.todayKey));
  const ease = card.easeFactor;
  const reps = card.repetitions + 1;
  const lapses = card.lapses ?? 0;

  if (rating === 'again') {
    const nextLapses = lapses + 1;
    const newIvl = Math.min(
      Math.max(c.o.minLapseDays, Math.floor(ivl * c.o.lapseMultiplier), 1),
      c.o.maxIntervalDays,
    );
    const th = c.o.leechThreshold;
    const leech = card.leech || (th > 0 && nextLapses >= th && (nextLapses - th) % Math.max(Math.floor(th / 2), 1) === 0);
    const base: Partial<AnkiUpdate> = {
      easeFactor: round2(Math.max(MIN_EASE, ease - 0.2)),
      intervalDays: newIvl,
      repetitions: reps,
      lapses: nextLapses,
      leech: leech || undefined,
    };
    if (c.o.relearnSteps.length > 0) {
      return inMinutes(c.o.relearnSteps[0] ?? 10, { ...base, step: 0, relearning: true }, c);
    }
    return inDays(newIvl, base, c);
  }

  // Intervals use the ease from before this answer, like Anki.
  const hardIvl = constrain((ivl + Math.floor(late / 4)) * c.o.hardMultiplier, ivl, c);
  const goodIvl = constrain((ivl + Math.floor(late / 2)) * ease, hardIvl, c);
  const easyIvl = constrain((ivl + late) * ease * c.o.easyBonus, goodIvl, c);
  const delta = rating === 'hard' ? -0.15 : rating === 'easy' ? 0.15 : 0;
  const days = rating === 'hard' ? hardIvl : rating === 'good' ? goodIvl : easyIvl;
  return inDays(days, {
    easeFactor: round2(Math.max(MIN_EASE, ease + delta)),
    repetitions: reps,
    lapses,
    leech: card.leech,
  }, c);
}

/**
 * Grade a card the Anki way. `today`, `rng` and `fuzz` are injectable so
 * tests are deterministic; previews pass fuzz=false.
 */
export function gradeAnki(
  card: Flashcard,
  rating: SrsRating,
  now: Date = new Date(),
  options?: Partial<AnkiOptions> | null,
  opts: { rng?: () => number; fuzz?: boolean } = {},
): AnkiUpdate {
  const c: Ctx = {
    now,
    todayKey: toLocalDateKey(now),
    o: resolveOptions(options),
    rng: opts.rng ?? Math.random,
    fuzz: opts.fuzz ?? true,
  };
  const kind = cardKind(card);
  return kind === 'review' ? gradeReview(card, rating, c) : gradeLearning(card, rating, kind, c);
}

/** "<1m", "10m", "2h", "4d", "1.5mo", "1.2y" — the label under each answer button. */
export function formatWait(ms: number): string {
  const min = ms / 60_000;
  if (min < 1) return '<1m';
  if (min < 60) return `${Math.round(min)}m`;
  const hours = min / 60;
  if (hours < 24) return `${Math.round(hours)}h`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${Math.round((days / 30) * 10) / 10}mo`;
  return `${Math.round((days / 365) * 10) / 10}y`;
}

/** Interval each button would give, un-fuzzed, for the buttons' captions. */
export function previewIntervals(
  card: Flashcard,
  now: Date = new Date(),
  options?: Partial<AnkiOptions> | null,
): Record<SrsRating, string> {
  const out = {} as Record<SrsRating, string>;
  for (const r of ['again', 'hard', 'good', 'easy'] as const) {
    const u = gradeAnki(card, r, now, options, { fuzz: false });
    out[r] = u.dueAt !== undefined
      ? formatWait(u.dueAt - now.getTime())
      : formatWait(u.intervalDays * 86_400_000);
  }
  return out;
}

/** A learning card is due when its minute-level time has come. */
export function learningDue(c: Flashcard, nowMs: number, aheadMinutes = 0): boolean {
  const k = cardKind(c);
  return (
    (k === 'learning' || k === 'relearning') &&
    !isHidden(c, toLocalDateKey(new Date(nowMs))) &&
    (c.dueAt ?? 0) <= nowMs + aheadMinutes * 60_000
  );
}

/**
 * Next card in a session: learning cards that are due, then the pending
 * reviews / new cards (ids), then learning cards inside the learn-ahead window.
 */
export function nextCard(
  cards: Flashcard[],
  pending: string[],
  now: Date,
  options?: Partial<AnkiOptions> | null,
): { card: Flashcard; from: 'learning' | 'pending' | 'ahead' } | null {
  const o = resolveOptions(options);
  const nowMs = now.getTime();
  const byId = new Map(cards.map((c) => [c.id, c]));
  const due = cards.filter((c) => learningDue(c, nowMs)).sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
  const first = due[0];
  if (first) return { card: first, from: 'learning' };
  const todayKey = toLocalDateKey(now);
  for (const id of pending) {
    const c = byId.get(id);
    // Suspended or buried while the session ran (e.g. sibling burying): skip.
    if (c && !isHidden(c, todayKey)) return { card: c, from: 'pending' };
  }
  const ahead = cards
    .filter((c) => learningDue(c, nowMs, o.learnAheadMinutes))
    .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0))[0];
  return ahead ? { card: ahead, from: 'ahead' } : null;
}
