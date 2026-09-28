/**
 * Analytics lib tests (spec Section 18). Fixed "today" for determinism.
 */
import { describe, expect, it } from 'vitest';
import type { DailyStat } from '@/types/activity';
import type { MockTest } from '@/types/mocks';
import {
  attemptsInRange,
  chapterPerformance,
  computeMetrics,
  difficultyPerformance,
  mockScoreTrend,
  questionsPerDay,
  rangeStartKey,
  statsInRange,
  subjectPerformance,
  type AttemptMeta,
} from '@/lib/analytics';

const TODAY = new Date('2026-09-28T12:00:00+05:30');

function stat(date: string, attempted: number, correct: number, extra: Partial<DailyStat> = {}): DailyStat {
  return {
    date,
    questionsAttempted: attempted,
    questionsCorrect: correct,
    studySec: 0,
    revisions: 0,
    flashcardsReviewed: 0,
    mocksCompleted: 0,
    ...extra,
  };
}

function attempt(id: string, timestamp: string, correct: boolean, extra: Partial<AttemptMeta> = {}): AttemptMeta {
  return {
    id,
    questionId: id,
    selectedAnswer: 0,
    correct,
    timeSpentSec: 60,
    mode: 'practice',
    timestamp,
    subject: 'physics',
    chapter: 'Laws of Motion',
    topic: 'Friction',
    difficulty: 'medium',
    isPYQ: false,
    ...extra,
  };
}

function mock(id: string, createdAt: string, score: number, maxScore = 720): MockTest {
  return {
    id,
    config: { type: 'full', name: `Mock ${id}`, questionIds: [], durationSec: 10800, marksCorrect: 4, marksIncorrect: 1, subjects: ['physics', 'chemistry', 'botany', 'zoology'] },
    responses: {},
    markedForReview: [],
    visited: [],
    startedAt: createdAt,
    endsAt: 0,
    status: 'completed',
    createdAt,
    result: {
      score,
      maxScore,
      correct: 0,
      incorrect: 0,
      unattempted: 0,
      accuracy: 0,
      timeUsedSec: 0,
      subjectBreakdown: { physics: { correct: 0, incorrect: 0, unattempted: 0, score: 0 }, chemistry: { correct: 0, incorrect: 0, unattempted: 0, score: 0 }, botany: { correct: 0, incorrect: 0, unattempted: 0, score: 0 }, zoology: { correct: 0, incorrect: 0, unattempted: 0, score: 0 } },
      difficultyBreakdown: { easy: { attempted: 0, correct: 0, accuracy: 0 }, medium: { attempted: 0, correct: 0, accuracy: 0 }, hard: { attempted: 0, correct: 0, accuracy: 0 } },
      submittedAt: createdAt,
    },
  };
}

describe('rangeStartKey', () => {
  it('returns the local start date for fixed ranges and null for all time', () => {
    expect(rangeStartKey('7d', TODAY)).toBe('2026-09-22');
    expect(rangeStartKey('30d', TODAY)).toBe('2026-08-30');
    expect(rangeStartKey('90d', TODAY)).toBe('2026-07-01');
    expect(rangeStartKey('all', TODAY)).toBeNull();
  });
});

describe('statsInRange / attemptsInRange', () => {
  it('keeps only rows on or after the range start', () => {
    const stats = [stat('2026-09-20', 5, 4), stat('2026-09-25', 5, 5)];
    expect(statsInRange(stats, '7d', TODAY).map((s) => s.date)).toEqual(['2026-09-25']);
    expect(statsInRange(stats, 'all', TODAY)).toHaveLength(2);
    const attempts = [
      attempt('a', '2026-09-20T10:00:00+05:30', true),
      attempt('b', '2026-09-25T10:00:00+05:30', true),
    ];
    expect(attemptsInRange(attempts, '7d', TODAY).map((a) => a.id)).toEqual(['b']);
  });
});

describe('computeMetrics', () => {
  it('aggregates questions, accuracy, study time, PYQs, mocks, and timing', () => {
    const stats = [stat('2026-09-27', 10, 7, { studySec: 1800 }), stat('2026-09-28', 20, 18, { studySec: 3600 })];
    const attempts = [
      attempt('q1', '2026-09-28T10:00:00+05:30', true, { isPYQ: true, timeSpentSec: 90 }),
      attempt('q2', '2026-09-28T10:05:00+05:30', false, { isPYQ: true, timeSpentSec: 30 }),
      attempt('q1', '2026-09-28T11:00:00+05:30', true, { isPYQ: true, timeSpentSec: 0 }),
    ];
    const mocks = [mock('m1', '2026-09-28T09:00:00+05:30', 500), mock('m2', '2026-09-27T09:00:00+05:30', 600)];
    const m = computeMetrics({ stats, attempts, mocks, streak: { id: 'streak', current: 4, longest: 9, lastCountedDate: '2026-09-28', freezesAvailable: 1, freezeWeekId: '2026-W39' } });
    expect(m.questionsSolved).toBe(30);
    expect(m.accuracy).toBeCloseTo(25 / 30);
    expect(m.studyTimeSec).toBe(5400);
    expect(m.pyqsCompleted).toBe(2); // distinct question ids
    expect(m.mocksTaken).toBe(2);
    expect(m.avgMockScore).toBe(550);
    expect(m.avgTimePerQuestionSec).toBe(60); // only timed attempts count
    expect(m.currentStreak).toBe(4);
    expect(m.longestStreak).toBe(9);
  });

  it('returns nulls (never invented values) when there is no data', () => {
    const m = computeMetrics({ stats: [], attempts: [], mocks: [], streak: null });
    expect(m.questionsSolved).toBe(0);
    expect(m.accuracy).toBeNull();
    expect(m.avgMockScore).toBeNull();
    expect(m.avgTimePerQuestionSec).toBeNull();
    expect(m.currentStreak).toBe(0);
  });
});

describe('questionsPerDay', () => {
  it('emits one point per day including zeros', () => {
    const stats = [stat('2026-09-28', 4, 3)];
    const pts = questionsPerDay(stats, '7d', TODAY);
    expect(pts).toHaveLength(7);
    expect(pts[6]).toEqual({ date: '2026-09-28', questions: 4, accuracy: 0.75 });
    expect(pts[0]).toEqual({ date: '2026-09-22', questions: 0, accuracy: null });
  });
});

describe('subjectPerformance / chapterPerformance / difficultyPerformance', () => {
  const attempts = [
    attempt('a', '2026-09-28T10:00:00+05:30', true, { subject: 'physics', difficulty: 'easy', chapter: 'Kinematics' }),
    attempt('b', '2026-09-28T10:05:00+05:30', false, { subject: 'physics', difficulty: 'easy', chapter: 'Kinematics' }),
    attempt('c', '2026-09-28T10:10:00+05:30', true, { subject: 'chemistry', difficulty: 'hard', chapter: 'Mole Concept' }),
  ];

  it('computes per-subject accuracy in 0–100', () => {
    const s = subjectPerformance(attempts);
    expect(s.find((x) => x.subject === 'physics')).toMatchObject({ accuracy: 50, questions: 2 });
    expect(s.find((x) => x.subject === 'chemistry')).toMatchObject({ accuracy: 100, questions: 1 });
    expect(s.find((x) => x.subject === 'botany')).toMatchObject({ accuracy: 0, questions: 0 });
  });

  it('computes per-chapter accuracy', () => {
    const c = chapterPerformance(attempts);
    expect(c.find((x) => x.chapter === 'Kinematics')).toMatchObject({ accuracy: 50, questions: 2 });
  });

  it('computes per-difficulty accuracy with nulls when empty', () => {
    const d = difficultyPerformance(attempts);
    expect(d.find((x) => x.difficulty === 'easy')).toMatchObject({ accuracy: 50, questions: 2 });
    expect(d.find((x) => x.difficulty === 'medium')).toMatchObject({ accuracy: null, questions: 0 });
    expect(d.find((x) => x.difficulty === 'hard')).toMatchObject({ accuracy: 100, questions: 1 });
  });
});

describe('mockScoreTrend', () => {
  it('returns completed mocks oldest first within the range', () => {
    const mocks = [
      mock('m2', '2026-09-28T09:00:00+05:30', 600),
      mock('m1', '2026-09-25T09:00:00+05:30', 500),
      mock('m0', '2026-08-01T09:00:00+05:30', 400),
    ];
    const t = mockScoreTrend(mocks, '30d', TODAY);
    expect(t.map((p) => p.score)).toEqual([500, 600]);
  });
});
