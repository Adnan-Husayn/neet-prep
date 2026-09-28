/**
 * Calendar helpers (spec Section 23). Pure functions, unit tested.
 * The month view shares the heatmap intensity scale (spec Section 4).
 */
import type { DailyStat, RevisionLog } from '@/types/activity';
import type { MockTest } from '@/types/mocks';
import type { PlannerTask } from '@/types/planner';
import { heatIntensity, metricValue, type HeatmapMetric } from './dashboard';
import { addDaysToKey, toLocalDateKey } from './time';

export interface CalendarCell {
  date: string;
  inMonth: boolean;
  value: number;
  intensity: 0 | 1 | 2 | 3 | 4;
  hasTasks: boolean;
  tasksDone: number;
  tasksTotal: number;
}

/**
 * Month grid as weeks (Monday-first columns, like the heatmap), including
 * leading/trailing days from adjacent months so every week is full.
 */
export function buildMonthGrid(
  year: number,
  month: number,
  stats: DailyStat[],
  tasks: PlannerTask[],
  metric: HeatmapMetric = 'questions',
): CalendarCell[][] {
  const byDate = new Map(stats.map((s) => [s.date, s]));
  const tasksByDate = new Map<string, PlannerTask[]>();
  for (const t of tasks) {
    const list = tasksByDate.get(t.date) ?? [];
    list.push(t);
    tasksByDate.set(t.date, list);
  }

  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const total = lead + daysInMonth;
  const weeks: CalendarCell[][] = [];

  const allValues: number[] = [];
  const raw: Array<{ date: string; inMonth: boolean }> = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(year, month, 1 - lead + i);
    const key = toLocalDateKey(d);
    const inMonth = d.getMonth() === month;
    raw.push({ date: key, inMonth });
    allValues.push(metricValue(byDate.get(key), metric));
  }
  const max = Math.max(0, ...allValues);

  let week: CalendarCell[] = [];
  raw.forEach(({ date, inMonth }, i) => {
    const dayTasks = tasksByDate.get(date) ?? [];
    week.push({
      date,
      inMonth,
      value: allValues[i]!,
      intensity: heatIntensity(allValues[i]!, max),
      hasTasks: dayTasks.length > 0,
      tasksDone: dayTasks.filter((t) => t.status === 'done').length,
      tasksTotal: dayTasks.length,
    });
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  });
  if (week.length > 0) {
    // Pad the final week with trailing days.
    let cursor = addDaysToKey(raw[raw.length - 1]!.date, 1);
    while (week.length < 7) {
      week.push({ date: cursor, inMonth: false, value: 0, intensity: 0, hasTasks: false, tasksDone: 0, tasksTotal: 0 });
      cursor = addDaysToKey(cursor, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

export interface AttemptMeta {
  timestamp: string;
  correct: boolean;
  chapter: string;
}

export interface DayDetail {
  date: string;
  studyTimeSec: number;
  questions: number;
  /** 0–1, null when nothing attempted. */
  accuracy: number | null;
  /** Chapters touched via attempts or revision, sorted. */
  topicsStudied: string[];
  testsTaken: number;
  tasksCompleted: number;
  tasksTotal: number;
}

/** Everything the day-detail panel shows (spec Section 23). */
export function buildDayDetail(
  dateKey: string,
  input: {
    stats: DailyStat[];
    attempts: AttemptMeta[];
    revisionLogs: RevisionLog[];
    mocks: MockTest[];
    tasks: PlannerTask[];
  },
): DayDetail {
  const stat = input.stats.find((s) => s.date === dateKey);
  const dayAttempts = input.attempts.filter((a) => toLocalDateKey(new Date(a.timestamp)) === dateKey);
  const topics = new Set<string>();
  for (const a of dayAttempts) topics.add(a.chapter);
  for (const r of input.revisionLogs) {
    if (toLocalDateKey(new Date(r.timestamp)) === dateKey) topics.add(r.chapter);
  }
  const dayTasks = input.tasks.filter((t) => t.date === dateKey);
  const correct = dayAttempts.filter((a) => a.correct).length;

  return {
    date: dateKey,
    studyTimeSec: stat?.studySec ?? 0,
    questions: stat?.questionsAttempted ?? dayAttempts.length,
    accuracy: dayAttempts.length > 0 ? correct / dayAttempts.length : null,
    topicsStudied: [...topics].sort(),
    testsTaken: input.mocks.filter(
      (m) => m.status === 'completed' && toLocalDateKey(new Date(m.createdAt)) === dateKey,
    ).length,
    tasksCompleted: dayTasks.filter((t) => t.status === 'done').length,
    tasksTotal: dayTasks.length,
  };
}
