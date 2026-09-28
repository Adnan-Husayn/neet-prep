/**
 * Analytics computation (spec Section 18). Pure functions, unit tested.
 * Every value derives from stored DailyStats, attempts, and mocks —
 * never invented.
 */
import type { Attempt, DailyStat, StreakState } from '@/types/activity';
import type { Difficulty, Subject } from '@/types/content';
import type { MockTest } from '@/types/mocks';
import { addDaysToKey, daysBetween, toLocalDateKey } from './time';

export type AnalyticsRange = '7d' | '30d' | '90d' | 'all';

export const ANALYTICS_RANGES: Array<{ id: AnalyticsRange; label: string }> = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: 'all', label: 'All time' },
];

const RANGE_DAYS: Record<Exclude<AnalyticsRange, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

/** First local YYYY-MM-DD included in the range, or null for all time. */
export function rangeStartKey(range: AnalyticsRange, today: Date = new Date()): string | null {
  if (range === 'all') return null;
  return addDaysToKey(toLocalDateKey(today), -(RANGE_DAYS[range] - 1));
}

function attemptDateKey(a: Attempt): string {
  return toLocalDateKey(new Date(a.timestamp));
}

function inRange(dateKey: string, start: string | null): boolean {
  return start === null || dateKey >= start;
}

/** Attempt joined with its question's metadata. */
export interface AttemptMeta extends Attempt {
  subject: Subject;
  chapter: string;
  topic: string;
  difficulty: Difficulty;
  isPYQ: boolean;
}

export interface AnalyticsMetrics {
  questionsSolved: number;
  /** 0–1, or null when nothing attempted in range. */
  accuracy: number | null;
  studyTimeSec: number;
  /** Distinct PYQs attempted in range. */
  pyqsCompleted: number;
  mocksTaken: number;
  avgMockScore: number | null;
  avgTimePerQuestionSec: number | null;
  currentStreak: number;
  longestStreak: number;
}

export function computeMetrics(input: {
  stats: DailyStat[];
  attempts: AttemptMeta[];
  mocks: MockTest[];
  streak: StreakState | null;
}): AnalyticsMetrics {
  const { stats, attempts, mocks, streak } = input;
  const questionsSolved = stats.reduce((a, s) => a + s.questionsAttempted, 0);
  const questionsCorrect = stats.reduce((a, s) => a + s.questionsCorrect, 0);
  const studyTimeSec = stats.reduce((a, s) => a + s.studySec, 0);
  const pyqsCompleted = new Set(attempts.filter((a) => a.isPYQ).map((a) => a.questionId)).size;
  const completedMocks = mocks.filter((m) => m.status === 'completed' && m.result);
  const timed = attempts.filter((a) => a.timeSpentSec > 0);

  return {
    questionsSolved,
    accuracy: questionsSolved > 0 ? questionsCorrect / questionsSolved : null,
    studyTimeSec,
    pyqsCompleted,
    mocksTaken: completedMocks.length,
    avgMockScore:
      completedMocks.length > 0
        ? completedMocks.reduce((a, m) => a + (m.result?.score ?? 0), 0) / completedMocks.length
        : null,
    avgTimePerQuestionSec:
      timed.length > 0 ? timed.reduce((a, x) => a + x.timeSpentSec, 0) / timed.length : null,
    currentStreak: streak?.current ?? 0,
    longestStreak: streak?.longest ?? 0,
  };
}

export interface DayPoint {
  date: string;
  questions: number;
  accuracy: number | null;
}

/** One point per day in the range (zeros included so bars/lines stay continuous). */
export function questionsPerDay(
  stats: DailyStat[],
  range: AnalyticsRange,
  today: Date = new Date(),
): DayPoint[] {
  const byDate = new Map(stats.map((s) => [s.date, s]));
  const end = toLocalDateKey(today);
  const knownDates = [...byDate.keys()].filter((d) => d <= end).sort();
  let first: string;
  let days: number;
  if (range === 'all') {
    first = knownDates[0] ?? end;
    days = knownDates.length > 0 ? daysBetween(first, end) + 1 : 1;
  } else {
    first = rangeStartKey(range, today) ?? end;
    days = RANGE_DAYS[range];
  }
  const points: DayPoint[] = [];
  let cursor = first;
  for (let i = 0; i < days; i++) {
    const s = byDate.get(cursor);
    const q = s?.questionsAttempted ?? 0;
    points.push({
      date: cursor,
      questions: q,
      accuracy: q > 0 ? (s?.questionsCorrect ?? 0) / q : null,
    });
    cursor = addDaysToKey(cursor, 1);
  }
  return points;
}

export interface SubjectPoint {
  subject: Subject;
  /** 0–100 for the radar (null accuracy shown as 0 with a questions label). */
  accuracy: number;
  questions: number;
}

const SUBJECT_ORDER: Subject[] = ['physics', 'chemistry', 'botany', 'zoology'];

export function subjectPerformance(attempts: AttemptMeta[]): SubjectPoint[] {
  return SUBJECT_ORDER.map((subject) => {
    const list = attempts.filter((a) => a.subject === subject);
    const correct = list.filter((a) => a.correct).length;
    return {
      subject,
      accuracy: list.length > 0 ? Math.round((correct / list.length) * 100) : 0,
      questions: list.length,
    };
  });
}

export interface ChapterPoint {
  chapter: string;
  subject: Subject;
  /** 0–100, or null when no attempts. */
  accuracy: number | null;
  questions: number;
}

/** Per-chapter accuracy over the range (unsorted; the UI sorts). */
export function chapterPerformance(attempts: AttemptMeta[]): ChapterPoint[] {
  const byChapter = new Map<string, { subject: Subject; correct: number; total: number }>();
  for (const a of attempts) {
    const e = byChapter.get(a.chapter) ?? { subject: a.subject, correct: 0, total: 0 };
    e.total += 1;
    if (a.correct) e.correct += 1;
    byChapter.set(a.chapter, e);
  }
  return [...byChapter.entries()].map(([chapter, e]) => ({
    chapter,
    subject: e.subject,
    accuracy: e.total > 0 ? Math.round((e.correct / e.total) * 100) : null,
    questions: e.total,
  }));
}

export interface DifficultyPoint {
  difficulty: Difficulty;
  accuracy: number | null;
  questions: number;
}

const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

export function difficultyPerformance(attempts: AttemptMeta[]): DifficultyPoint[] {
  return DIFFICULTY_ORDER.map((difficulty) => {
    const list = attempts.filter((a) => a.difficulty === difficulty);
    const correct = list.filter((a) => a.correct).length;
    return {
      difficulty,
      accuracy: list.length > 0 ? Math.round((correct / list.length) * 100) : null,
      questions: list.length,
    };
  });
}

export interface MockPoint {
  name: string;
  date: string;
  score: number;
  maxScore: number;
}

/** Completed mocks in the range, oldest first. */
export function mockScoreTrend(mocks: MockTest[], range: AnalyticsRange, today: Date = new Date()): MockPoint[] {
  const start = rangeStartKey(range, today);
  return mocks
    .filter((m) => m.status === 'completed' && m.result && inRange(toLocalDateKey(new Date(m.createdAt)), start))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((m) => ({
      name: m.config.name,
      date: toLocalDateKey(new Date(m.createdAt)),
      score: m.result!.score,
      maxScore: m.result!.maxScore,
    }));
}

/** Range-filter DailyStats (local date keys). */
export function statsInRange(stats: DailyStat[], range: AnalyticsRange, today: Date = new Date()): DailyStat[] {
  const start = rangeStartKey(range, today);
  return stats.filter((s) => inRange(s.date, start));
}

/** Range-filter attempts by their local date. */
export function attemptsInRange(attempts: AttemptMeta[], range: AnalyticsRange, today: Date = new Date()): AttemptMeta[] {
  const start = rangeStartKey(range, today);
  return attempts.filter((a) => inRange(attemptDateKey(a), start));
}
