/**
 * PYQ Vault analytics (spec Section 9): solved count, overall accuracy,
 * accuracy by year, and chapter frequency across imported years.
 * Pure functions over vault questions + recorded attempts.
 */
import type { Question } from '@/types/content';
import type { Attempt } from '@/types/activity';

export interface PyqYearAccuracy {
  year: number;
  attempted: number;
  correct: number;
  accuracy: number;
}

export interface PyqChapterFrequency {
  chapter: string;
  count: number;
  years: number[];
}

export interface PyqStats {
  /** Unique PYQ questions with at least one attempt. */
  solved: number;
  totalAttempts: number;
  correctAttempts: number;
  overallAccuracy: number;
  byYear: PyqYearAccuracy[];
  chapterFrequency: PyqChapterFrequency[];
  /** Latest-attempt verdict per question id: true=correct, false=incorrect. */
  latestVerdict: Map<string, boolean>;
  attemptedIds: Set<string>;
}

export function computePyqStats(questions: Question[], attempts: Attempt[]): PyqStats {
  const qById = new Map(questions.map((q) => [q.id, q]));
  const attemptedIds = new Set<string>();
  const latestVerdict = new Map<string, boolean>();
  const byYear = new Map<number, { attempted: number; correct: number }>();
  let totalAttempts = 0;
  let correctAttempts = 0;

  for (const a of attempts) {
    const q = qById.get(a.questionId);
    if (!q || !q.isPYQ) continue;
    totalAttempts += 1;
    attemptedIds.add(a.questionId);
    latestVerdict.set(a.questionId, a.correct);
    if (a.correct) correctAttempts += 1;
    const y = q.year;
    if (y !== undefined) {
      const agg = byYear.get(y) ?? { attempted: 0, correct: 0 };
      agg.attempted += 1;
      if (a.correct) agg.correct += 1;
      byYear.set(y, agg);
    }
  }

  const byYearArr: PyqYearAccuracy[] = [...byYear.entries()]
    .map(([year, agg]) => ({
      year,
      attempted: agg.attempted,
      correct: agg.correct,
      accuracy: agg.attempted === 0 ? 0 : agg.correct / agg.attempted,
    }))
    .sort((a, b) => b.year - a.year);

  const chapterMap = new Map<string, { count: number; years: Set<number> }>();
  for (const q of questions) {
    const entry = chapterMap.get(q.chapter) ?? { count: 0, years: new Set<number>() };
    entry.count += 1;
    if (q.year !== undefined) entry.years.add(q.year);
    chapterMap.set(q.chapter, entry);
  }
  const chapterFrequency: PyqChapterFrequency[] = [...chapterMap.entries()]
    .map(([chapter, e]) => ({ chapter, count: e.count, years: [...e.years].sort((a, b) => a - b) }))
    .sort((a, b) => b.count - a.count);

  return {
    solved: attemptedIds.size,
    totalAttempts,
    correctAttempts,
    overallAccuracy: totalAttempts === 0 ? 0 : correctAttempts / totalAttempts,
    byYear: byYearArr,
    chapterFrequency,
    latestVerdict,
    attemptedIds,
  };
}
