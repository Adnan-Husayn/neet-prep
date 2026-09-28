/**
 * Pure mock-test logic (spec Sections 10–11).
 *
 * Scoring: +4 correct, −1 incorrect, 0 unattempted (from the exam pattern
 * config, so it updates if NTA changes it). Question selection and
 * availability reporting live here too; persistence lives in the store.
 */

import type { Difficulty, Question, Subject } from '@/types/content';
import type { ExamPattern } from './examPattern';
import type { MockResult } from '@/types/mocks';

export type MockSpec =
  | { kind: 'full' }
  | { kind: 'subject'; subject: Subject; count: number }
  | { kind: 'chapter'; subject: Subject; chapter: string; count: number }
  | {
      kind: 'custom';
      subjects: Subject[];
      count: number;
      difficultyMix: Record<Difficulty, number>; // percentages, sum to 100
    };

export interface Availability {
  total: number;
  perSubject: Record<Subject, number>;
  perChapter: Record<string, number>;
}

export function getAvailability(questions: Question[]): Availability {
  const perSubject = { physics: 0, chemistry: 0, botany: 0, zoology: 0 } as Record<Subject, number>;
  const perChapter: Record<string, number> = {};
  for (const q of questions) {
    perSubject[q.subject] += 1;
    perChapter[q.chapter] = (perChapter[q.chapter] ?? 0) + 1;
  }
  return { total: questions.length, perSubject, perChapter };
}

/** Fisher–Yates shuffle; injectable rng for tests. */
export function shuffled<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

export type SelectionResult =
  | { ok: true; questionIds: string[] }
  | { ok: false; available: number; requested: number };

function pick<T>(pool: T[], n: number, rng: () => number): T[] {
  return shuffled(pool, rng).slice(0, Math.max(0, n));
}

/**
 * Select questions for a mock. Returns { ok: false } with exact available
 * counts when the bank is too small, so the UI can offer a smaller mock.
 */
export function selectMockQuestions(
  questions: Question[],
  spec: MockSpec,
  pattern: ExamPattern,
  rng: () => number = Math.random,
): SelectionResult {
  if (spec.kind === 'full') {
    const ids: string[] = [];
    const per = pattern.questionsPerSubject;
    const missing: string[] = [];
    for (const subject of Object.keys(per) as Subject[]) {
      const pool = questions.filter((q) => q.subject === subject);
      if (pool.length < per[subject]) missing.push(`${subject}: ${pool.length}/${per[subject]}`);
      ids.push(...pick(pool, per[subject], rng).map((q) => q.id));
    }
    if (missing.length > 0) {
      return { ok: false, available: questions.length, requested: pattern.totalQuestions };
    }
    return { ok: true, questionIds: ids };
  }

  if (spec.kind === 'subject') {
    const pool = questions.filter((q) => q.subject === spec.subject);
    const want = Math.max(1, Math.min(spec.count, 45));
    if (pool.length === 0) return { ok: false, available: 0, requested: want };
    return { ok: true, questionIds: pick(pool, Math.min(want, pool.length), rng).map((q) => q.id) };
  }

  if (spec.kind === 'chapter') {
    const pool = questions.filter((q) => q.subject === spec.subject && q.chapter === spec.chapter);
    const want = Math.max(1, Math.min(spec.count, 15));
    if (pool.length === 0) return { ok: false, available: 0, requested: want };
    return { ok: true, questionIds: pick(pool, Math.min(want, pool.length), rng).map((q) => q.id) };
  }

  // custom
  const pool = questions.filter((q) => spec.subjects.includes(q.subject));
  if (pool.length < spec.count) {
    return { ok: false, available: pool.length, requested: spec.count };
  }
  const ids: string[] = [];
  const used = new Set<string>();
  const diffs: Difficulty[] = ['easy', 'medium', 'hard'];
  for (const d of diffs) {
    const want = Math.round((spec.count * spec.difficultyMix[d]) / 100);
    const got = pick(
      pool.filter((q) => q.difficulty === d && !used.has(q.id)),
      want,
      rng,
    );
    for (const q of got) {
      used.add(q.id);
      ids.push(q.id);
    }
  }
  // Fill any rounding shortfall from the remaining pool.
  if (ids.length < spec.count) {
    for (const q of pick(
      pool.filter((q) => !used.has(q.id)),
      spec.count - ids.length,
      rng,
    )) {
      used.add(q.id);
      ids.push(q.id);
    }
  }
  return { ok: true, questionIds: shuffled(ids, rng) };
}

export interface RankInfo {
  /** 1-based rank among completed mocks by score (ties share rank). */
  rank: number;
  total: number;
  previousScores: number[];
}

/** Rank of `score` against the user's own previous mock scores. */
export function rankAgainstPrevious(previousScores: number[], score: number): RankInfo {
  const better = previousScores.filter((s) => s > score).length;
  return { rank: better + 1, total: previousScores.length + 1, previousScores };
}

/**
 * Score a submitted mock. Unattempted (null/undefined response) scores 0.
 * Correctness is never revealed by this function — it only computes numbers.
 */
export function scoreMock(
  questions: Question[],
  responses: Record<string, number | null | undefined>,
  pattern: ExamPattern,
  submittedAt: string,
  timeUsedSec: number,
): MockResult {
  let correct = 0;
  let incorrect = 0;
  const subjectBreakdown = {} as MockResult['subjectBreakdown'];
  const difficultyBreakdown = {} as MockResult['difficultyBreakdown'];
  for (const s of ['physics', 'chemistry', 'botany', 'zoology'] as Subject[]) {
    subjectBreakdown[s] = { correct: 0, incorrect: 0, unattempted: 0, score: 0 };
  }
  for (const d of ['easy', 'medium', 'hard'] as Difficulty[]) {
    difficultyBreakdown[d] = { attempted: 0, correct: 0, accuracy: 0 };
  }

  for (const q of questions) {
    const sel = responses[q.id];
    const sb = subjectBreakdown[q.subject];
    const db = difficultyBreakdown[q.difficulty];
    if (sel === null || sel === undefined) {
      sb.unattempted += 1;
      continue;
    }
    db.attempted += 1;
    if (sel === q.correctAnswer) {
      correct += 1;
      sb.correct += 1;
      db.correct += 1;
    } else {
      incorrect += 1;
      sb.incorrect += 1;
    }
  }

  const unattempted = questions.length - correct - incorrect;
  const score = correct * pattern.marksCorrect + incorrect * pattern.marksIncorrect;
  for (const s of Object.keys(subjectBreakdown) as Subject[]) {
    const sb = subjectBreakdown[s];
    sb.score = sb.correct * pattern.marksCorrect + sb.incorrect * pattern.marksIncorrect;
  }
  for (const d of Object.keys(difficultyBreakdown) as Difficulty[]) {
    const db = difficultyBreakdown[d];
    db.accuracy = db.attempted > 0 ? db.correct / db.attempted : 0;
  }
  const attempted = correct + incorrect;

  return {
    score,
    maxScore: questions.length * pattern.marksCorrect,
    correct,
    incorrect,
    unattempted,
    accuracy: attempted > 0 ? correct / attempted : 0,
    timeUsedSec: Math.max(0, Math.round(timeUsedSec)),
    subjectBreakdown,
    difficultyBreakdown,
    submittedAt,
  };
}

export interface ChapterStat {
  chapter: string;
  subject: Subject;
  attempted: number;
  correct: number;
  accuracy: number;
}

/** Per-chapter accuracy from one mock's questions and responses. */
export function chapterBreakdown(
  questions: Question[],
  responses: Record<string, number | null | undefined>,
): ChapterStat[] {
  const map = new Map<string, { subject: Subject; attempted: number; correct: number }>();
  for (const q of questions) {
    const sel = responses[q.id];
    if (sel === null || sel === undefined) continue;
    const e = map.get(q.chapter) ?? { subject: q.subject, attempted: 0, correct: 0 };
    e.attempted += 1;
    if (sel === q.correctAnswer) e.correct += 1;
    map.set(q.chapter, e);
  }
  return [...map.entries()]
    .map(([chapter, e]) => ({
      chapter,
      subject: e.subject,
      attempted: e.attempted,
      correct: e.correct,
      accuracy: e.attempted > 0 ? e.correct / e.attempted : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted);
}

export interface TimeAnalysis {
  perSubjectAvgSec: Record<Subject, number>;
  overallAvgSec: number;
  /** Questions where the student spent more than twice the subject average. */
  slowQuestions: { questionId: string; subject: Subject; seconds: number }[];
}

/** Average time per question per subject + slow-question flags. */
export function timeAnalysis(
  questions: Question[],
  timeByQuestionSec: Record<string, number>,
): TimeAnalysis {
  const perSubjectAvgSec = { physics: 0, chemistry: 0, botany: 0, zoology: 0 } as Record<Subject, number>;
  const counts = { physics: 0, chemistry: 0, botany: 0, zoology: 0 } as Record<Subject, number>;
  let total = 0;
  let totalCount = 0;
  for (const q of questions) {
    const t = timeByQuestionSec[q.id] ?? 0;
    perSubjectAvgSec[q.subject] += t;
    counts[q.subject] += 1;
    total += t;
    totalCount += 1;
  }
  for (const s of Object.keys(perSubjectAvgSec) as Subject[]) {
    perSubjectAvgSec[s] = counts[s] > 0 ? perSubjectAvgSec[s] / counts[s] : 0;
  }
  const slowQuestions = questions
    .filter((q) => {
      const t = timeByQuestionSec[q.id] ?? 0;
      const avg = perSubjectAvgSec[q.subject];
      return avg > 5 && t > avg * 2;
    })
    .map((q) => ({ questionId: q.id, subject: q.subject, seconds: Math.round(timeByQuestionSec[q.id] ?? 0) }))
    .sort((a, b) => b.seconds - a.seconds);
  return { perSubjectAvgSec, overallAvgSec: totalCount > 0 ? total / totalCount : 0, slowQuestions };
}
