/**
 * Tests for measurable goal progress (spec Section 25). Pure logic.
 */
import { describe, expect, it } from 'vitest';
import { computeGoalCurrent, daysUntilDeadline, goalProgress, isGoalComplete } from './goals';
import type { Attempt, DailyStat, StudySession } from '@/types/activity';
import type { Question } from '@/types/content';
import type { MockTest } from '@/types/mocks';
import type { Goal } from '@/types/planner';
import type { GoalProgressInput } from './goals';

function makeGoal(over: Partial<Goal> = {}): Goal {
  return {
    id: 'g1',
    title: 'Test goal',
    kind: 'measurable',
    metric: 'questions',
    target: 100,
    current: 0,
    done: false,
    createdAt: '2026-09-20T00:00:00.000Z',
    ...over,
  };
}

function stat(date: string, over: Partial<DailyStat> = {}): DailyStat {
  return {
    date,
    studySec: 0,
    questionsAttempted: 0,
    questionsCorrect: 0,
    mocksCompleted: 0,
    revisions: 0,
    flashcardsReviewed: 0,
    ...over,
  };
}

function input(over: Partial<GoalProgressInput> = {}): GoalProgressInput {
  return {
    stats: [],
    attempts: [],
    questions: [],
    mocks: [],
    studySessions: [],
    now: new Date('2026-09-28T12:00:00'),
    ...over,
  };
}

describe('computeGoalCurrent', () => {
  it('counts questions from daily stats since creation', () => {
    const goal = makeGoal({ metric: 'questions' });
    const got = computeGoalCurrent(
      goal,
      input({
        stats: [
          stat('2026-09-19', { questionsAttempted: 50 }), // before creation — ignored
          stat('2026-09-21', { questionsAttempted: 30 }),
          stat('2026-09-28', { questionsAttempted: 20 }),
        ],
      }),
    );
    expect(got).toBe(50);
  });

  it('counts subject-scoped questions from attempts', () => {
    const questions: Question[] = [
      { id: 'q1', subject: 'physics', chapter: 'c', unit: 'u', topic: 't', question: 'q', options: ['a', 'b', 'c', 'd'], correctAnswer: 0, explanation: 'e', concept: 'c', difficulty: 'easy', source: 'Practice Question', isPYQ: false },
      { id: 'q2', subject: 'chemistry', chapter: 'c', unit: 'u', topic: 't', question: 'q', options: ['a', 'b', 'c', 'd'], correctAnswer: 0, explanation: 'e', concept: 'c', difficulty: 'easy', source: 'Practice Question', isPYQ: false },
    ];
    const attempts: Attempt[] = [
      { id: 'a1', questionId: 'q1', selectedAnswer: 0, correct: true, timeSpentSec: 30, mode: 'practice', timestamp: '2026-09-21T10:00:00Z' },
      { id: 'a2', questionId: 'q1', selectedAnswer: 0, correct: true, timeSpentSec: 30, mode: 'practice', timestamp: '2026-09-22T10:00:00Z' },
      { id: 'a3', questionId: 'q2', selectedAnswer: 0, correct: true, timeSpentSec: 30, mode: 'practice', timestamp: '2026-09-22T10:00:00Z' },
      { id: 'a4', questionId: 'q1', selectedAnswer: 0, correct: true, timeSpentSec: 30, mode: 'practice', timestamp: '2026-09-19T10:00:00Z' }, // before creation
    ];
    const goal = makeGoal({ metric: 'questions', subject: 'physics' });
    expect(computeGoalCurrent(goal, input({ attempts, questions }))).toBe(2);
  });

  it('converts study seconds to whole minutes', () => {
    const goal = makeGoal({ metric: 'studyMin' });
    const got = computeGoalCurrent(
      goal,
      input({ stats: [stat('2026-09-21', { studySec: 3600 + 90 })] }),
    );
    expect(got).toBe(61); // floor
  });

  it('counts distinct PYQs completed', () => {
    const questions: Question[] = [
      { id: 'q1', subject: 'physics', chapter: 'c', unit: 'u', topic: 't', question: 'q', options: ['a', 'b', 'c', 'd'], correctAnswer: 0, explanation: 'e', concept: 'c', difficulty: 'easy', source: 'Previous Year', isPYQ: true },
      { id: 'q2', subject: 'physics', chapter: 'c', unit: 'u', topic: 't', question: 'q', options: ['a', 'b', 'c', 'd'], correctAnswer: 0, explanation: 'e', concept: 'c', difficulty: 'easy', source: 'Practice Question', isPYQ: false },
    ];
    const attempts: Attempt[] = [
      { id: 'a1', questionId: 'q1', selectedAnswer: 0, correct: true, timeSpentSec: 30, mode: 'pyq', timestamp: '2026-09-21T10:00:00Z' },
      { id: 'a2', questionId: 'q1', selectedAnswer: 0, correct: false, timeSpentSec: 30, mode: 'pyq', timestamp: '2026-09-22T10:00:00Z' }, // repeat — still one
      { id: 'a3', questionId: 'q2', selectedAnswer: 0, correct: true, timeSpentSec: 30, mode: 'practice', timestamp: '2026-09-22T10:00:00Z' },
    ];
    const goal = makeGoal({ metric: 'pyqs' });
    expect(computeGoalCurrent(goal, input({ attempts, questions }))).toBe(1);
  });

  it('counts completed mocks since creation', () => {
    const mock = (id: string, status: 'completed' | 'abandoned', createdAt: string): MockTest => ({
      id,
      config: { type: 'full', name: id, questionIds: [], durationSec: 10800, marksCorrect: 4, marksIncorrect: -1, subjects: [] },
      responses: {},
      markedForReview: [],
      visited: [],
      startedAt: createdAt,
      endsAt: 0,
      status,
      result: null,
      createdAt,
    });
    const mocks = [
      mock('m1', 'completed', '2026-09-21T10:00:00Z'),
      mock('m2', 'abandoned', '2026-09-22T10:00:00Z'),
      mock('m3', 'completed', '2026-09-19T10:00:00Z'),
    ];
    const goal = makeGoal({ metric: 'mocks' });
    expect(computeGoalCurrent(goal, input({ mocks }))).toBe(1);
  });

  it('counts revisions and flashcards from stats', () => {
    const goal = makeGoal({ metric: 'revisions' });
    const got = computeGoalCurrent(
      goal,
      input({ stats: [stat('2026-09-21', { revisions: 2, flashcardsReviewed: 40 })] }),
    );
    expect(got).toBe(2);
    expect(computeGoalCurrent(makeGoal({ metric: 'flashcards' }), input({ stats: [stat('2026-09-21', { revisions: 2, flashcardsReviewed: 40 })] }))).toBe(40);
  });

  it('manual goals report the stored current value', () => {
    const goal = makeGoal({ kind: 'manual', metric: undefined, current: 7 });
    expect(computeGoalCurrent(goal, input({ stats: [stat('2026-09-21', { questionsAttempted: 999 })] }))).toBe(7);
  });

  it('counts subject-scoped study minutes from sessions', () => {
    const sessions: StudySession[] = [
      { id: 's1', subject: 'physics', durationSec: 1800, source: 'focus', startedAt: '2026-09-21T10:00:00Z', endedAt: '2026-09-21T10:30:00Z' },
      { id: 's2', subject: 'chemistry', durationSec: 3600, source: 'focus', startedAt: '2026-09-21T10:00:00Z', endedAt: '2026-09-21T11:00:00Z' },
    ];
    const goal = makeGoal({ metric: 'studyMin', subject: 'physics' });
    expect(computeGoalCurrent(goal, input({ studySessions: sessions }))).toBe(30);
  });
});

describe('goalProgress / isGoalComplete', () => {
  it('caps at 1 and marks complete at target', () => {
    const goal = makeGoal({ target: 10 });
    expect(goalProgress(goal, 15)).toBe(1);
    expect(isGoalComplete(goal, 10)).toBe(true);
    expect(isGoalComplete(goal, 9)).toBe(false);
  });

  it('respects manual done', () => {
    const goal = makeGoal({ kind: 'manual', done: true });
    expect(isGoalComplete(goal, 0)).toBe(true);
  });
});

describe('daysUntilDeadline', () => {
  it('returns null without a deadline', () => {
    expect(daysUntilDeadline(makeGoal(), new Date('2026-09-28T12:00:00'))).toBeNull();
  });

  it('counts days to a future deadline and flags overdue', () => {
    const now = new Date('2026-09-28T12:00:00');
    expect(daysUntilDeadline(makeGoal({ deadline: '2026-10-05' }), now)).toBe(7);
    expect(daysUntilDeadline(makeGoal({ deadline: '2026-09-25' }), now)).toBe(-3);
    expect(daysUntilDeadline(makeGoal({ deadline: '2026-09-28' }), now)).toBe(0);
  });
});
