/**
 * Tests for the calendar helpers (spec Section 23). Pure logic.
 */
import { describe, expect, it } from 'vitest';
import { buildDayDetail, buildMonthGrid } from './calendar';
import type { DailyStat } from '@/types/activity';
import type { PlannerTask } from '@/types/planner';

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

function task(id: string, date: string, status: PlannerTask['status'] = 'todo'): PlannerTask {
  return {
    id,
    title: `Task ${id}`,
    priority: 'medium',
    status,
    date,
    source: 'manual',
    order: 0,
    createdAt: '2026-09-01T00:00:00Z',
    completedAt: null,
  };
}

describe('buildMonthGrid', () => {
  it('builds Monday-first full weeks with inMonth flags', () => {
    // September 2026: the 1st is a Tuesday → 1 leading day (Aug 31, Monday).
    const weeks = buildMonthGrid(2026, 8, [], [], 'questions');
    expect(weeks[0]!.map((c) => c.date)).toEqual([
      '2026-08-31',
      '2026-09-01',
      '2026-09-02',
      '2026-09-03',
      '2026-09-04',
      '2026-09-05',
      '2026-09-06',
    ]);
    expect(weeks[0]![0]!.inMonth).toBe(false);
    expect(weeks[0]![1]!.inMonth).toBe(true);
    for (const week of weeks) expect(week).toHaveLength(7);
    const last = weeks[weeks.length - 1]!;
    expect(last[last.length - 1]!.date).toBe('2026-10-04');
    expect(last[last.length - 1]!.inMonth).toBe(false);
  });

  it('scales intensity like the heatmap and flags task days', () => {
    const weeks = buildMonthGrid(
      2026,
      8,
      [stat('2026-09-02', { questionsAttempted: 100 }), stat('2026-09-03', { questionsAttempted: 10 })],
      [task('t1', '2026-09-02', 'done'), task('t2', '2026-09-02')],
      'questions',
    );
    const byDate = new Map(weeks.flat().map((c) => [c.date, c]));
    const busy = byDate.get('2026-09-02')!;
    expect(busy.intensity).toBe(4);
    expect(busy.hasTasks).toBe(true);
    expect(busy.tasksDone).toBe(1);
    expect(busy.tasksTotal).toBe(2);
    const light = byDate.get('2026-09-03')!;
    expect(light.intensity).toBeGreaterThanOrEqual(1);
    expect(light.intensity).toBeLessThan(4);
    expect(byDate.get('2026-09-04')!.intensity).toBe(0);
  });
});

describe('buildDayDetail', () => {
  it('combines study time, questions, accuracy, topics, tests and tasks', () => {
    const detail = buildDayDetail('2026-09-28', {
      stats: [stat('2026-09-28', { studySec: 5400, questionsAttempted: 40, questionsCorrect: 30 })],
      attempts: [
        { timestamp: '2026-09-28T10:00:00Z', correct: true, chapter: 'Laws of Motion' },
        { timestamp: '2026-09-28T11:00:00Z', correct: false, chapter: 'Thermodynamics' },
        { timestamp: '2026-09-27T11:00:00Z', correct: true, chapter: 'Other' }, // different day
      ],
      revisionLogs: [
        { id: 'r1', subject: 'physics', chapter: 'Waves', mode: '5min', timestamp: '2026-09-28T12:00:00Z', durationSec: 600 },
      ],
      mocks: [
        { id: 'm1', name: 'Mock', status: 'completed', createdAt: '2026-09-28T09:00:00Z' },
      ] as never,
      tasks: [task('t1', '2026-09-28', 'done'), task('t2', '2026-09-28')],
    });
    expect(detail.studyTimeSec).toBe(5400);
    expect(detail.questions).toBe(40);
    expect(detail.accuracy).toBe(0.5);
    expect(detail.topicsStudied).toEqual(['Laws of Motion', 'Thermodynamics', 'Waves']);
    expect(detail.testsTaken).toBe(1);
    expect(detail.tasksCompleted).toBe(1);
    expect(detail.tasksTotal).toBe(2);
  });

  it('returns null accuracy with no attempts', () => {
    const detail = buildDayDetail('2026-09-28', {
      stats: [],
      attempts: [],
      revisionLogs: [],
      mocks: [],
      tasks: [],
    });
    expect(detail.accuracy).toBeNull();
    expect(detail.questions).toBe(0);
    expect(detail.topicsStudied).toEqual([]);
  });
});
