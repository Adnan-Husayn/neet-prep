/**
 * Planner store (spec Section 25): daily tasks and goals.
 * Today's tasks feed the dashboard's "Today's Plan"; measurable goal
 * progress is computed from stored aggregates, never hand-entered.
 */
import { create } from 'zustand';
import { db } from '@/db/database';
import type { Goal, PlannerTask, TaskPriority } from '@/types/planner';
import { computeGoalCurrent, isGoalComplete } from '@/lib/goals';
import { toLocalDateKey } from '@/lib/time';

export interface GoalWithProgress extends Goal {
  current: number;
  progress: number;
  complete: boolean;
}

interface PlannerState {
  loaded: boolean;
  tasks: PlannerTask[];
  goals: GoalWithProgress[];
  load: () => Promise<void>;
  addTask: (input: {
    title: string;
    date: string;
    subject?: string;
    chapter?: string;
    durationMin?: number;
    priority?: TaskPriority;
    link?: PlannerTask['link'];
  }) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  carryTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addGoal: (input: {
    title: string;
    kind: 'measurable' | 'manual';
    metric?: Goal['metric'];
    subject?: string;
    target: number;
    deadline?: string;
  }) => Promise<void>;
  bumpManualGoal: (id: string, delta: number) => Promise<void>;
  toggleGoalDone: (id: string) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
}

function newId(): string {
  return crypto.randomUUID();
}

export const usePlanner = create<PlannerState>()((set, get) => ({
  loaded: false,
  tasks: [],
  goals: [],

  async load() {
    try {
      const [tasks, goals, stats, attempts, questions, mocks, studySessions] = await Promise.all([
        db.plannerTasks.toArray(),
        db.goals.toArray(),
        db.dailyStats.toArray(),
        db.attempts.toArray(),
        db.questions.toArray(),
        db.mocks.toArray(),
        db.studySessions.toArray(),
      ]);
      const now = new Date();
      const withProgress: GoalWithProgress[] = goals.map((g) => {
        const current = computeGoalCurrent(g, { stats, attempts, questions, mocks, studySessions, now });
        return {
          ...g,
          current,
          progress: g.target > 0 ? Math.min(1, current / g.target) : g.done ? 1 : 0,
          complete: isGoalComplete(g, current),
        };
      });
      // Auto-complete measurable goals that hit their target.
      for (const g of withProgress) {
        if (g.complete && !g.done) {
          await db.goals.update(g.id, { done: true, current: g.current });
        }
      }
      set({
        loaded: true,
        tasks: tasks.sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order),
        goals: withProgress
          .map((g) => ({ ...g, done: g.done || g.complete }))
          .sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt.localeCompare(a.createdAt)),
      });
    } catch {
      set({ loaded: true });
    }
  },

  async addTask(input) {
    const siblings = get().tasks.filter((t) => t.date === input.date);
    const maxOrder = siblings.reduce((m, t) => Math.max(m, t.order), -1);
    await db.plannerTasks.add({
      id: newId(),
      title: input.title.trim(),
      subject: input.subject,
      chapter: input.chapter,
      durationMin: input.durationMin,
      priority: input.priority ?? 'medium',
      status: 'todo',
      date: input.date,
      link: input.link,
      source: 'manual',
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
      completedAt: null,
    });
    await get().load();
  },

  async toggleTask(id) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const done = task.status !== 'done';
    await db.plannerTasks.update(id, {
      status: done ? 'done' : 'todo',
      completedAt: done ? new Date().toISOString() : null,
    });
    await get().load();
  },

  /** Move an unfinished task to tomorrow (spec Section 25: carry-over). */
  async carryTask(id) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const tomorrow = toLocalDateKey(new Date(Date.now() + 86400000));
    const siblings = get().tasks.filter((t) => t.date === tomorrow);
    const maxOrder = siblings.reduce((m, t) => Math.max(m, t.order), -1);
    await db.plannerTasks.update(id, { date: tomorrow, status: 'todo', order: maxOrder + 1 });
    await get().load();
  },

  async deleteTask(id) {
    await db.plannerTasks.delete(id);
    await get().load();
  },

  async addGoal(input) {
    await db.goals.add({
      id: newId(),
      title: input.title.trim(),
      kind: input.kind,
      metric: input.kind === 'measurable' ? input.metric : undefined,
      subject: input.subject,
      target: Math.max(1, Math.round(input.target)),
      current: 0,
      deadline: input.deadline,
      done: false,
      createdAt: new Date().toISOString(),
    });
    await get().load();
  },

  async bumpManualGoal(id, delta) {
    const goal = get().goals.find((g) => g.id === id);
    if (!goal || goal.kind !== 'manual') return;
    const current = Math.max(0, goal.current + delta);
    await db.goals.update(id, { current, done: current >= goal.target });
    await get().load();
  },

  async toggleGoalDone(id) {
    const goal = get().goals.find((g) => g.id === id);
    if (!goal) return;
    await db.goals.update(id, { done: !goal.done });
    await get().load();
  },

  async deleteGoal(id) {
    await db.goals.delete(id);
    await get().load();
  },
}));
