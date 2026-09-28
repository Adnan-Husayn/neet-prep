import { create } from 'zustand';
import { db } from '@/db/database';
import { computeStreak } from '@/lib/streak';
import { detectWeakTopics, type WeakTopic } from '@/lib/weakTopics';
import { isChapterInSyllabus, isQuestionInSyllabus } from '@/lib/syllabusFilter';
import { useAnalytics } from '@/store/analytics';
import {
  buildRecommendations,
  recommendationsToTasks,
  type Recommendation,
} from '@/lib/recommendations';
import {
  accuracyTrend,
  chapterSignals,
  daysStudiedThisWeek,
  sevenDayTrendArrow,
  type HeatmapMetric,
  type TrendPoint,
} from '@/lib/dashboard';
import { indexByDate } from '@/lib/aggregates';
import { daysBetween, toLocalDateKey } from '@/lib/time';
import { emptyDailyStat, type DailyStat, type StreakState } from '@/types/activity';
import type { MockTest } from '@/types/mocks';
import type { PlannerTask } from '@/types/planner';

export interface TodayCards {
  studyMinToday: number;
  studyMinGoal: number;
  questionsToday: number;
  questionsGoal: number;
  revisionsToday: number;
  revisionsPlanned: number;
  mocksPlanned: number;
  mocksDone: number;
  accuracyToday: number | null;
  trendArrow: 'up' | 'down' | 'flat';
}

interface DashboardState {
  loaded: boolean;
  todayKey: string;
  hasAnyData: boolean;
  todayStat: DailyStat;
  cards: TodayCards;
  streak: StreakState | null;
  daysThisWeek: number;
  heatmapMetric: HeatmapMetric;
  /** All stored daily stats (drives the heatmap). */
  stats: DailyStat[];
  trend: TrendPoint[];
  weakTopics: WeakTopic[];
  lastMocks: MockTest[];
  recommendations: Recommendation[];
  tasks: PlannerTask[];
  load: () => Promise<void>;
  setHeatmapMetric: (m: HeatmapMetric) => void;
  addTask: (input: {
    title: string;
    subject?: string;
    chapter?: string;
    durationMin?: number;
    priority?: PlannerTask['priority'];
    link?: PlannerTask['link'];
  }) => Promise<void>;
  updateTask: (id: string, patch: Partial<Omit<PlannerTask, 'id' | 'date' | 'createdAt'>>) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  moveTask: (id: string, dir: -1 | 1) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  /** Move incomplete tasks from earlier days onto today. Returns the count moved. */
  carryOver: () => Promise<number>;
  /** Replace today's recommendation tasks with a fresh set. */
  regeneratePlan: () => Promise<void>;
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `task-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const useDashboard = create<DashboardState>()((set, get) => ({
  loaded: false,
  todayKey: toLocalDateKey(new Date()),
  hasAnyData: false,
  todayStat: emptyDailyStat(toLocalDateKey(new Date())),
  cards: {
    studyMinToday: 0, studyMinGoal: 0, questionsToday: 0, questionsGoal: 0,
    revisionsToday: 0, revisionsPlanned: 0, mocksPlanned: 0, mocksDone: 0,
    accuracyToday: null, trendArrow: 'flat',
  },
  streak: null,
  daysThisWeek: 0,
  heatmapMetric: 'questions',
  stats: [],
  trend: [],
  weakTopics: [],
  lastMocks: [],
  recommendations: [],
  tasks: [],

  load: async () => {
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    try {
      const [stats, attempts, questions, revisionLogs, mocks] = await Promise.all([
        db.dailyStats.toArray(),
        db.attempts.toArray(),
        db.questions.toArray(),
        db.revisionLogs.toArray(),
        db.mocks.toArray(),
      ]);
      const settings = await db.settings.get('settings');

      const statsByDate = indexByDate(stats);
      const todayStat = statsByDate.get(todayKey) ?? emptyDailyStat(todayKey);
      const hasAnyData =
        stats.some(
          (s) =>
            s.questionsAttempted > 0 || s.studySec > 0 || s.revisions > 0 ||
            s.flashcardsReviewed > 0 || s.mocksCompleted > 0,
        ) || attempts.length > 0;

      // Streak: recompute deterministically from daily stats, persist if changed.
      const stored = await db.streak.get('streak');
      const streak = computeStreak({ state: stored ?? null, statsByDate, today: now });
      if (JSON.stringify(stored) !== JSON.stringify(streak)) {
        await db.streak.put(streak);
      }

      // Join attempts with question metadata for topic/chapter/subject.
      // Out-of-syllabus content (e.g. Potentiometer attempts under Current
      // Electricity) is excluded here so it never feeds weak topics or
      // recommendations unless the user opted in via Settings.
      const includeOut = settings?.includeOutOfSyllabus ?? false;
      const qById = new Map(questions.map((q) => [q.id, q]));
      const joined = attempts
        .map((a) => {
          const q = qById.get(a.questionId);
          if (!q) return null;
          if (!includeOut && !isQuestionInSyllabus(q)) return null;
          return { ...a, topic: q.topic, chapter: q.chapter, subject: q.subject };
        })
        .filter((a): a is NonNullable<typeof a> => a !== null);

      // PYQ frequency per chapter for weak-topic ranking.
      const pyqFreq = new Map<string, number>();
      for (const q of questions) {
        if (q.isPYQ && (includeOut || isQuestionInSyllabus(q)))
          pyqFreq.set(q.chapter, (pyqFreq.get(q.chapter) ?? 0) + 1);
      }
      const weakTopics = detectWeakTopics(joined, pyqFreq, now, {
        includeOutOfSyllabus: includeOut,
      }).slice(0, 5);

      // Revision recency per chapter.
      const lastRevisedByChapter = new Map<string, string>();
      for (const r of revisionLogs) {
        const prev = lastRevisedByChapter.get(r.chapter);
        if (!prev || r.timestamp > prev) lastRevisedByChapter.set(r.chapter, r.timestamp);
      }

      // Flashcards due today (not mastered).
      const flashcardsDue = await db.flashcards
        .filter((c) => c.status !== 'mastered' && c.dueDate <= todayKey)
        .count();

      // Unresolved mistakes.
      const unresolvedMistakes = await db.mistakes.filter((m) => !m.resolved).count();

      // Last mock recency.
      const completedMocks = mocks
        .filter((m) => m.status === 'completed')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const daysSinceLastMock =
        completedMocks.length > 0
          ? daysBetween(toLocalDateKey(new Date(completedMocks[0]!.createdAt)), todayKey)
          : null;

      const signals = chapterSignals(
        joined.map((a) => ({ correct: a.correct, timestamp: a.timestamp, chapter: a.chapter, subject: a.subject })),
        lastRevisedByChapter,
        now,
      ).filter((s) => (settings?.includeOutOfSyllabus ?? false) || isChapterInSyllabus(s.chapter));
      const recommendations = buildRecommendations({
        chapters: signals,
        flashcardsDue,
        daysSinceLastMock,
        unresolvedMistakes,
        revisionDueDays: settings?.revisionDueDays ?? 14,
        mockStaleDays: 14,
        now,
      });

      // Today's plan: load, or generate from the recommendation engine on first view.
      let tasks = (await db.plannerTasks.where('date').equals(todayKey).toArray()).sort(
        (a, b) => a.order - b.order,
      );
      if (tasks.length === 0) {
        const generated = recommendationsToTasks(recommendations, todayKey).map((t) => ({
          ...t,
          id: newId(),
          createdAt: now.toISOString(),
        }));
        if (generated.length > 0) {
          await db.plannerTasks.bulkAdd(generated);
          tasks = [...generated].sort((a, b) => a.order - b.order);
        }
      }

      const inProgressMocks = mocks.filter((m) => m.status === 'in-progress').length;
      const mockTasksToday = tasks.filter((t) => t.link?.kind === 'mock' && t.status === 'todo').length;
      const revisionTasksToday = tasks.filter((t) => t.link?.kind === 'revision' && t.status === 'todo').length;

      set({
        loaded: true,
        todayKey,
        hasAnyData,
        todayStat,
        cards: {
          studyMinToday: Math.round(todayStat.studySec / 60),
          studyMinGoal: settings?.dailyStudyMinutes ?? 0,
          questionsToday: todayStat.questionsAttempted,
          questionsGoal: settings?.dailyQuestionTarget ?? 0,
          revisionsToday: todayStat.revisions,
          revisionsPlanned: revisionTasksToday,
          mocksPlanned: inProgressMocks + mockTasksToday,
          mocksDone: completedMocks.length,
          accuracyToday:
            todayStat.questionsAttempted > 0
              ? Math.round((todayStat.questionsCorrect / todayStat.questionsAttempted) * 1000) / 10
              : null,
          trendArrow: sevenDayTrendArrow(stats, now),
        },
        streak,
        daysThisWeek: daysStudiedThisWeek(stats, now),
        stats,
        trend: accuracyTrend(stats, 30, now),
        weakTopics,
        lastMocks: completedMocks.slice(0, 3),
        recommendations,
        tasks,
      });
      // Achievement unlocks surface as subtle toasts wherever the user is.
      void useAnalytics.getState().syncAchievements();
    } catch {
      // IndexedDB unavailable: show the empty state rather than crashing.
      set({ loaded: true });
    }
  },

  setHeatmapMetric: (m) => set({ heatmapMetric: m }),

  addTask: async (input) => {
    const { todayKey, tasks } = get();
    const task: PlannerTask = {
      id: newId(),
      title: input.title.trim(),
      subject: input.subject,
      chapter: input.chapter,
      durationMin: input.durationMin,
      priority: input.priority ?? 'medium',
      status: 'todo',
      date: todayKey,
      link: input.link,
      source: 'manual',
      order: tasks.length > 0 ? Math.max(...tasks.map((t) => t.order)) + 1 : 0,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    if (!task.title) return;
    await db.plannerTasks.add(task);
    set({ tasks: [...get().tasks, task].sort((a, b) => a.order - b.order) });
  },

  updateTask: async (id, patch) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const next = { ...task, ...patch };
    await db.plannerTasks.put(next);
    set({ tasks: get().tasks.map((t) => (t.id === id ? next : t)) });
  },

  removeTask: async (id) => {
    await db.plannerTasks.delete(id);
    set({ tasks: get().tasks.filter((t) => t.id !== id) });
  },

  moveTask: async (id, dir) => {
    const tasks = [...get().tasks].sort((a, b) => a.order - b.order);
    const i = tasks.findIndex((t) => t.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= tasks.length) return;
    const a = tasks[i]!;
    const b = tasks[j]!;
    const nextA = { ...a, order: b.order };
    const nextB = { ...b, order: a.order };
    await db.plannerTasks.bulkPut([nextA, nextB]);
    set({
      tasks: get()
        .tasks.map((t) => (t.id === a.id ? nextA : t.id === b.id ? nextB : t))
        .sort((x, y) => x.order - y.order),
    });
  },

  toggleTask: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const done = task.status !== 'done';
    const next: PlannerTask = {
      ...task,
      status: done ? 'done' : 'todo',
      completedAt: done ? new Date().toISOString() : null,
    };
    await db.plannerTasks.put(next);
    set({ tasks: get().tasks.map((t) => (t.id === id ? next : t)) });
  },

  carryOver: async () => {
    const { todayKey, tasks } = get();
    const overdue = await db.plannerTasks
      .where('date')
      .below(todayKey)
      .filter((t) => t.status !== 'done')
      .toArray();
    if (overdue.length === 0) return 0;
    const base = tasks.length > 0 ? Math.max(...tasks.map((t) => t.order)) + 1 : 0;
    const moved = overdue.map((t, i) => ({ ...t, date: todayKey, order: base + i }));
    await db.plannerTasks.bulkPut(moved);
    set({ tasks: [...get().tasks, ...moved].sort((a, b) => a.order - b.order) });
    return moved.length;
  },

  regeneratePlan: async () => {
    const { todayKey, recommendations } = get();
    const ids = get().tasks.filter((t) => t.source === 'recommendation').map((t) => t.id);
    await db.plannerTasks.bulkDelete(ids);
    const remaining = get().tasks.filter((t) => t.source !== 'recommendation');
    const base = remaining.length > 0 ? Math.max(...remaining.map((t) => t.order)) + 1 : 0;
    const now = new Date().toISOString();
    const fresh = recommendationsToTasks(recommendations, todayKey).map((t, i) => ({
      ...t,
      id: newId(),
      order: base + i,
      createdAt: now,
    }));
    if (fresh.length > 0) await db.plannerTasks.bulkAdd(fresh);
    set({ tasks: [...remaining, ...fresh].sort((a, b) => a.order - b.order) });
  },
}));
