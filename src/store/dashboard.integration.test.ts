/**
 * Integration tests for the dashboard store: data loading, recommendation-driven
 * plan generation, and the editable Today's Plan actions. Runs against fake IndexedDB.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { useDashboard } from './dashboard';
import { toLocalDateKey } from '@/lib/time';
import type { Attempt } from '@/types/activity';

const TODAY = toLocalDateKey(new Date());

async function resetDashboardState() {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
  useDashboard.setState({
    loaded: false,
    tasks: [],
    recommendations: [],
    heatmapMetric: 'questions',
    stats: [],
    trend: [],
    weakTopics: [],
    lastMocks: [],
    streak: null,
  });
}

/** Seed one weak chapter: 12 attempts, ~40% accuracy, never revised. */
async function seedWeakChapter() {
  await db.questions.add({
    id: 'q-1',
    subject: 'physics',
    chapter: 'Laws of Motion',
    topic: 'Friction',
    difficulty: 'medium',
    question: 'Seed question',
    options: ['a', 'b', 'c', 'd'],
    correctAnswer: 0,
    explanation: 'e',
    concept: 'c',
    source: 'Practice Question',
    isPYQ: false,
    createdAt: new Date().toISOString(),
  } as never);
  const attempts: Attempt[] = Array.from({ length: 12 }, (_, i) => ({
    id: `a-${i}`,
    questionId: 'q-1',
    selectedAnswer: 0,
    correct: i < 5, // 5/12 ≈ 42% → weak
    timeSpentSec: 60,
    mode: 'practice',
    timestamp: new Date().toISOString(),
  }));
  await db.attempts.bulkAdd(attempts as never[]);
}

beforeEach(resetDashboardState);

describe('dashboard load', () => {
  it('loads an empty dashboard honestly — no fabricated data', async () => {
    await useDashboard.getState().load();
    const s = useDashboard.getState();
    expect(s.loaded).toBe(true);
    expect(s.hasAnyData).toBe(false);
    expect(s.tasks).toHaveLength(0);
    expect(s.recommendations).toHaveLength(0);
    expect(s.cards.accuracyToday).toBeNull();
    expect(s.streak?.current ?? 0).toBe(0);
  });

  it('detects a weak chapter and auto-generates today\'s plan from recommendations', async () => {
    await seedWeakChapter();
    await useDashboard.getState().load();
    const s = useDashboard.getState();
    expect(s.hasAnyData).toBe(true);
    expect(s.weakTopics.length).toBeGreaterThan(0);
    expect(s.weakTopics[0]?.chapter).toBe('Laws of Motion');
    // Plan generated from recommendations: rebuild + revision-due + mock.
    expect(s.tasks.length).toBeGreaterThanOrEqual(3);
    expect(s.tasks.every((t) => t.date === TODAY)).toBe(true);
    expect(s.tasks.every((t) => t.source === 'recommendation')).toBe(true);
    expect(s.recommendations[0]?.priority).toBe('high');
  });

  it('does not regenerate the plan when today already has tasks', async () => {
    await seedWeakChapter();
    await useDashboard.getState().addTask({ title: 'My custom task' });
    const before = useDashboard.getState().tasks.length;
    await useDashboard.getState().load();
    expect(useDashboard.getState().tasks).toHaveLength(before);
  });
});

describe("today's plan actions", () => {
  it('adds, toggles, reorders and removes tasks with persisted order', async () => {
    const d = useDashboard.getState();
    await d.addTask({ title: 'First' });
    await d.addTask({ title: 'Second' });
    await d.addTask({ title: 'Third' });
    let tasks = useDashboard.getState().tasks;
    expect(tasks.map((t) => t.title)).toEqual(['First', 'Second', 'Third']);

    // Move Third up twice → first.
    await useDashboard.getState().moveTask(tasks[2]!.id, -1);
    await useDashboard.getState().moveTask(tasks[2]!.id, -1);
    tasks = useDashboard.getState().tasks;
    expect(tasks[0]?.title).toBe('Third');

    // Toggle complete.
    await useDashboard.getState().toggleTask(tasks[0]!.id);
    expect(useDashboard.getState().tasks[0]?.status).toBe('done');
    await useDashboard.getState().toggleTask(tasks[0]!.id);
    expect(useDashboard.getState().tasks[0]?.status).toBe('todo');

    // Edit + remove.
    await useDashboard.getState().updateTask(tasks[1]!.id, { title: 'Second (edited)', durationMin: 45 });
    expect(useDashboard.getState().tasks.find((t) => t.id === tasks[1]!.id)?.durationMin).toBe(45);
    await useDashboard.getState().removeTask(tasks[1]!.id);
    expect(useDashboard.getState().tasks).toHaveLength(2);

    // Verify persistence in Dexie.
    const stored = await db.plannerTasks.where('date').equals(TODAY).toArray();
    expect(stored).toHaveLength(2);
  });

  it('carries yesterday\'s unfinished tasks over to today', async () => {
    const yesterday = toLocalDateKey(new Date(Date.now() - 86_400_000));
    await db.plannerTasks.add({
      id: 'old-1',
      title: 'Unfinished yesterday',
      priority: 'medium',
      status: 'todo',
      date: yesterday,
      source: 'manual',
      order: 0,
      createdAt: new Date().toISOString(),
      completedAt: null,
    });
    await db.plannerTasks.add({
      id: 'old-2',
      title: 'Done yesterday',
      priority: 'low',
      status: 'done',
      date: yesterday,
      source: 'manual',
      order: 1,
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    });
    const moved = await useDashboard.getState().carryOver();
    expect(moved).toBe(1);
    const tasks = useDashboard.getState().tasks;
    expect(tasks.some((t) => t.title === 'Unfinished yesterday' && t.date === TODAY)).toBe(true);
    expect(tasks.some((t) => t.title === 'Done yesterday')).toBe(false);
  });

  it('regeneratePlan replaces suggested tasks but keeps manual ones', async () => {
    await seedWeakChapter();
    await useDashboard.getState().load();
    const before = useDashboard.getState().tasks.length;
    await useDashboard.getState().addTask({ title: 'Manual keeper' });
    await useDashboard.getState().regeneratePlan();
    const tasks = useDashboard.getState().tasks;
    expect(tasks.some((t) => t.title === 'Manual keeper')).toBe(true);
    expect(tasks.filter((t) => t.source === 'recommendation')).toHaveLength(before);
  });
});

describe('streak persistence', () => {
  it('computes and persists the streak from daily stats', async () => {
    const yesterday = toLocalDateKey(new Date(Date.now() - 86_400_000));
    await db.dailyStats.bulkAdd([
      { date: yesterday, questionsAttempted: 20, questionsCorrect: 15, studySec: 1800, revisions: 0, flashcardsReviewed: 0, mocksCompleted: 0, updatedAt: new Date().toISOString() },
      { date: TODAY, questionsAttempted: 12, questionsCorrect: 9, studySec: 900, revisions: 0, flashcardsReviewed: 0, mocksCompleted: 0, updatedAt: new Date().toISOString() },
    ] as never[]);
    await useDashboard.getState().load();
    const s = useDashboard.getState();
    expect(s.streak?.current).toBe(2);
    const stored = await db.streak.get('streak');
    expect(stored?.current).toBe(2);
    expect(s.cards.questionsToday).toBe(12);
  });
});
