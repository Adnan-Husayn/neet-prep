/**
 * Dashboard view-model helpers (spec Section 4). Pure functions, unit tested.
 * Everything is derived from stored DailyStats — never invented.
 */
import type { DailyStat } from '@/types/activity';
import { dayAccuracy, indexByDate } from './aggregates';
import { addDaysToKey, toLocalDateKey } from './time';

export type HeatmapMetric = 'questions' | 'minutes' | 'tests';

export interface HeatmapDay {
  date: string;
  value: number;
}

export function metricValue(stat: DailyStat | undefined, metric: HeatmapMetric): number {
  if (!stat) return 0;
  switch (metric) {
    case 'questions':
      return stat.questionsAttempted;
    case 'minutes':
      return Math.round(stat.studySec / 60);
    case 'tests':
      return stat.mocksCompleted;
  }
}

/**
 * Last 12 months of days ending today, oldest first.
 * Returns a flat day list; the UI groups into week columns.
 */
export function buildHeatmapDays(
  stats: DailyStat[],
  metric: HeatmapMetric,
  today: Date = new Date(),
  months = 12,
): HeatmapDay[] {
  const byDate = indexByDate(stats);
  const end = toLocalDateKey(today);
  // Approximate 12 months as 365 days back from today.
  const totalDays = months === 12 ? 365 : Math.round((months / 12) * 365);
  const start = addDaysToKey(end, -(totalDays - 1));
  const days: HeatmapDay[] = [];
  let cursor = start;
  for (let i = 0; i < totalDays; i++) {
    days.push({ date: cursor, value: metricValue(byDate.get(cursor), metric) });
    cursor = addDaysToKey(cursor, 1);
  }
  return days;
}

/** Intensity bucket 0–4 for the GitHub-style cell colour. */
export function heatIntensity(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0 || max <= 0) return 0;
  const ratio = value / max;
  if (ratio < 0.25) return 1;
  if (ratio < 0.5) return 2;
  if (ratio < 0.75) return 3;
  return 4;
}

export interface TrendPoint {
  date: string;
  /** Daily accuracy 0–100, or null when no questions that day. */
  accuracy: number | null;
  /** 7-day rolling accuracy 0–100, or null when no data in window. */
  rolling7: number | null;
}

/** Last N days of accuracy with a 7-day rolling average (spec Section 18). */
export function accuracyTrend(stats: DailyStat[], days = 30, today: Date = new Date()): TrendPoint[] {
  const byDate = indexByDate(stats);
  const end = toLocalDateKey(today);
  const start = addDaysToKey(end, -(days - 1));
  const points: TrendPoint[] = [];
  let cursor = start;
  for (let i = 0; i < days; i++) {
    const stat = byDate.get(cursor);
    points.push({
      date: cursor,
      accuracy: stat && stat.questionsAttempted > 0 ? dayAccuracy(stat) : null,
      rolling7: null,
    });
    cursor = addDaysToKey(cursor, 1);
  }
  // 7-day rolling average over attempted/correct totals.
  return points.map((p, i) => {
    let correct = 0;
    let attempted = 0;
    for (let j = Math.max(0, i - 6); j <= i; j++) {
      const s = byDate.get(points[j]!.date);
      if (s) {
        correct += s.questionsCorrect;
        attempted += s.questionsAttempted;
      }
    }
    return { ...p, rolling7: attempted > 0 ? (correct / attempted) * 100 : null };
  });
}

/** Trend arrow comparing the last 7 days against the previous 7. */
export function sevenDayTrendArrow(stats: DailyStat[], today: Date = new Date()): 'up' | 'down' | 'flat' {
  const byDate = indexByDate(stats);
  const end = toLocalDateKey(today);
  const sum = (offsetStart: number, offsetEnd: number) => {
    let correct = 0;
    let attempted = 0;
    for (let d = offsetStart; d <= offsetEnd; d++) {
      const s = byDate.get(addDaysToKey(end, d));
      if (s) {
        correct += s.questionsCorrect;
        attempted += s.questionsAttempted;
      }
    }
    return attempted > 0 ? correct / attempted : null;
  };
  const recent = sum(-6, 0);
  const prev = sum(-13, -7);
  if (recent === null || prev === null) return 'flat';
  const diff = recent - prev;
  if (diff > 0.02) return 'up';
  if (diff < -0.02) return 'down';
  return 'flat';
}

/** Days studied this week (Mon–Sun, local) from daily stats. */
export function daysStudiedThisWeek(stats: DailyStat[], today: Date = new Date()): number {
  const byDate = indexByDate(stats);
  const day = today.getDay(); // 0 = Sunday
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = addDaysToKey(toLocalDateKey(today), mondayOffset);
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const s = byDate.get(addDaysToKey(monday, i));
    if (s && (s.questionsAttempted > 0 || s.studySec > 0 || s.revisions > 0 || s.flashcardsReviewed > 0 || s.mocksCompleted > 0))
      count++;
  }
  return count;
}

export interface AttemptMeta {
  correct: boolean;
  timestamp: string;
  chapter: string;
  subject: string;
}

/**
 * Per-chapter signals for the recommendation engine (spec Section 26):
 * raw attempt count (noise gate) + weighted accuracy where attempts from
 * the most recent 30 days count double — the same weighting as weak topics.
 */
export function chapterSignals(
  attempts: AttemptMeta[],
  lastRevisedByChapter: Map<string, string>,
  now: Date = new Date(),
): Array<{ chapter: string; subject: string; attempts: number; accuracy: number; lastRevisedAt: string | null }> {
  const cutoff = now.getTime() - 30 * 86_400_000;
  const byChapter = new Map<string, { correct: number; total: number; raw: number; subject: string }>();
  for (const a of attempts) {
    if (!a.chapter) continue;
    let e = byChapter.get(a.chapter);
    if (!e) {
      e = { correct: 0, total: 0, raw: 0, subject: a.subject };
      byChapter.set(a.chapter, e);
    }
    const weight = new Date(a.timestamp).getTime() >= cutoff ? 2 : 1;
    e.raw += 1;
    e.total += weight;
    if (a.correct) e.correct += weight;
  }
  return [...byChapter.entries()].map(([chapter, e]) => ({
    chapter,
    subject: e.subject,
    attempts: e.raw,
    accuracy: e.total > 0 ? e.correct / e.total : 0,
    lastRevisedAt: lastRevisedByChapter.get(chapter) ?? null,
  }));
}
