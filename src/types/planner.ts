/**
 * Planner + goals (spec Section 25, 32).
 */

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'done' | 'carried';

export interface PlannerTask {
  id: string;
  title: string;
  subject?: string;
  chapter?: string;
  durationMin?: number;
  priority: TaskPriority;
  status: TaskStatus;
  /** Local YYYY-MM-DD the task belongs to. */
  date: string;
  /** Deep link into a feature, e.g. { kind: 'pyq', chapter: '...' }. */
  link?: { kind: 'practice' | 'pyq' | 'revision' | 'flashcards' | 'mock'; chapter?: string; subject?: string };
  source: 'manual' | 'recommendation';
  /** Position within the day's list; lower sorts first. */
  order: number;
  createdAt: string;
  completedAt: string | null;
}

export type GoalMetric = 'questions' | 'studyMin' | 'pyqs' | 'mocks' | 'revisions' | 'flashcards';

export interface Goal {
  id: string;
  title: string;
  kind: 'measurable' | 'manual';
  metric?: GoalMetric;
  subject?: string;
  target: number;
  current: number;
  /** Local YYYY-MM-DD deadline. */
  deadline?: string;
  done: boolean;
  createdAt: string;
}
