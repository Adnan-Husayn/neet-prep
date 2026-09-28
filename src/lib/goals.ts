/**
 * Measurable goal progress (spec Section 25). Pure functions, unit tested.
 * Progress is counted from the goal's creation date — never invented.
 */
import type { Attempt, DailyStat, StudySession } from '@/types/activity';
import type { Question } from '@/types/content';
import type { MockTest } from '@/types/mocks';
import type { Goal } from '@/types/planner';
import { localDateKeyOf, toLocalDateKey } from './time';

export interface GoalProgressInput {
  stats: DailyStat[];
  attempts: Attempt[];
  questions: Question[];
  mocks: MockTest[];
  studySessions: StudySession[];
  now: Date;
}

function sinceKey(goal: Goal): string {
  return localDateKeyOf(goal.createdAt);
}

/**
 * Current value for a measurable goal. Manual goals track `current` by hand.
 */
export function computeGoalCurrent(goal: Goal, input: GoalProgressInput): number {
  if (goal.kind === 'manual' || !goal.metric) return goal.current;
  const from = sinceKey(goal);
  const qById = new Map(input.questions.map((q) => [q.id, q]));
  const matchesSubject = (subject: string | undefined) => !goal.subject || subject === goal.subject;
  const attemptInScope = (a: Attempt) =>
    a.timestamp >= goal.createdAt && matchesSubject(qById.get(a.questionId)?.subject);

  switch (goal.metric) {
    case 'questions': {
      if (goal.subject) return input.attempts.filter(attemptInScope).length;
      return input.stats
        .filter((s) => s.date >= from)
        .reduce((sum, s) => sum + s.questionsAttempted, 0);
    }
    case 'studyMin': {
      if (goal.subject) {
        const secs = input.studySessions
          .filter((s) => s.startedAt >= goal.createdAt && matchesSubject(s.subject))
          .reduce((sum, s) => sum + s.durationSec, 0);
        return Math.floor(secs / 60);
      }
      const secs = input.stats.filter((s) => s.date >= from).reduce((sum, s) => sum + s.studySec, 0);
      return Math.floor(secs / 60);
    }
    case 'pyqs': {
      const ids = new Set<string>();
      for (const a of input.attempts) {
        const q = qById.get(a.questionId);
        if (a.timestamp >= goal.createdAt && q?.isPYQ && matchesSubject(q.subject)) ids.add(a.questionId);
      }
      return ids.size;
    }
    case 'mocks': {
      return input.mocks.filter(
        (m) => m.status === 'completed' && m.createdAt >= goal.createdAt,
      ).length;
    }
    case 'revisions': {
      return input.stats.filter((s) => s.date >= from).reduce((sum, s) => sum + s.revisions, 0);
    }
    case 'flashcards': {
      return input.stats.filter((s) => s.date >= from).reduce((sum, s) => sum + s.flashcardsReviewed, 0);
    }
  }
}

/** Fraction 0–1, capped. Zero-target goals count as complete when any progress exists. */
export function goalProgress(goal: Goal, current: number): number {
  if (goal.target <= 0) return current > 0 || goal.done ? 1 : 0;
  return Math.min(1, current / goal.target);
}

/** True when the goal is met (or manually marked done). */
export function isGoalComplete(goal: Goal, current: number): boolean {
  return goal.done || goalProgress(goal, current) >= 1;
}

/** Days left until the deadline, null when no deadline. Negative = overdue. */
export function daysUntilDeadline(goal: Goal, now: Date = new Date()): number | null {
  if (!goal.deadline) return null;
  const today = toLocalDateKey(now);
  const a = new Date(`${today}T12:00:00`);
  const b = new Date(`${goal.deadline}T12:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
