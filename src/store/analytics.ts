/**
 * Analytics store (spec Sections 18–21): metrics, chart series, weak topics,
 * streak, and achievements. Reads the same stored tables the dashboard uses;
 * all math stays in src/lib.
 */
import { create } from 'zustand';
import { db } from '@/db/database';
import type { Achievement } from '@/types/achievements';
import { ACHIEVEMENT_DEFS } from '@/types/achievements';
import type { DailyStat, StreakState } from '@/types/activity';
import type { MockTest } from '@/types/mocks';
import {
  accuracyTrend,
  type TrendPoint,
} from '@/lib/dashboard';
import {
  attemptsInRange,
  chapterPerformance,
  computeMetrics,
  difficultyPerformance,
  mockScoreTrend,
  questionsPerDay,
  statsInRange,
  subjectPerformance,
  type AnalyticsMetrics,
  type AnalyticsRange,
  type AttemptMeta,
  type ChapterPoint,
  type DayPoint,
  type DifficultyPoint,
  type MockPoint,
  type SubjectPoint,
} from '@/lib/analytics';
import { buildAchievementProgress, evaluateAchievements } from '@/lib/achievements';
import { detectWeakTopics, type WeakTopic } from '@/lib/weakTopics';
import { isQuestionInSyllabus } from '@/lib/syllabusFilter';
import { refreshStreak } from '@/lib/aggregates';
import { daysBetween, toLocalDateKey } from '@/lib/time';

interface AnalyticsState {
  loaded: boolean;
  range: AnalyticsRange;
  metrics: AnalyticsMetrics | null;
  accuracySeries: TrendPoint[];
  questionsSeries: DayPoint[];
  subjects: SubjectPoint[];
  chapters: ChapterPoint[];
  difficulties: DifficultyPoint[];
  mocks: MockPoint[];
  weakTopics: WeakTopic[];
  streak: StreakState | null;
  heatmapStats: DailyStat[];
  achievements: Achievement[];
  /** Newly unlocked achievements awaiting the toast. */
  recentUnlocks: Achievement[];
  load: (range?: AnalyticsRange) => Promise<void>;
  setRange: (range: AnalyticsRange) => Promise<void>;
  /** Check achievements from stored data (also run after dashboard refresh). */
  syncAchievements: () => Promise<void>;
  dismissUnlock: (id: string) => void;
}

async function joinAttempts(): Promise<AttemptMeta[]> {
  const settings = await db.settings.get('settings');
  const includeOut = settings?.includeOutOfSyllabus ?? false;
  const [attempts, questions] = await Promise.all([db.attempts.toArray(), db.questions.toArray()]);
  const qById = new Map(questions.map((q) => [q.id, q]));
  const joined: AttemptMeta[] = [];
  for (const a of attempts) {
    const q = qById.get(a.questionId);
    if (!q) continue;
    if (!includeOut && !isQuestionInSyllabus(q)) continue;
    joined.push({
      ...a,
      subject: q.subject,
      chapter: q.chapter,
      topic: q.topic,
      difficulty: q.difficulty,
      isPYQ: q.isPYQ,
    });
  }
  return joined;
}

export const useAnalytics = create<AnalyticsState>()((set, get) => ({
  loaded: false,
  range: '30d',
  metrics: null,
  accuracySeries: [],
  questionsSeries: [],
  subjects: [],
  chapters: [],
  difficulties: [],
  mocks: [],
  weakTopics: [],
  streak: null,
  heatmapStats: [],
  achievements: [],
  recentUnlocks: [],

  async load(range) {
    const nextRange = range ?? get().range;
    try {
      const [stats, joined, mocks] = await Promise.all([
        db.dailyStats.toArray(),
        joinAttempts(),
        db.mocks.toArray(),
      ]);
      // The streak is re-derived here (not just read) so it is never stale
      // when the user opens Analytics before the dashboard.
      const streak = await refreshStreak();
      const statsR = statsInRange(stats, nextRange);
      const attemptsR = attemptsInRange(joined, nextRange);
      const mocksList = mocks as MockTest[];

      // Weak topics use the same rules as the dashboard (spec Section 19).
      const pyqFreq = new Map<string, number>();
      for (const a of joined) {
        if (a.isPYQ) pyqFreq.set(a.chapter, (pyqFreq.get(a.chapter) ?? 0) + 1);
      }

      const trendDays =
        nextRange === 'all'
          ? statsR.length > 0
            ? daysBetween(
                [...statsR.map((s) => s.date)].sort()[0]!,
                toLocalDateKey(new Date()),
              ) + 1
            : 1
          : nextRange === '7d'
            ? 7
            : nextRange === '30d'
              ? 30
              : 90;

      set({
        loaded: true,
        range: nextRange,
        metrics: computeMetrics({ stats: statsR, attempts: attemptsR, mocks: mocksList, streak: streak ?? null }),
        accuracySeries: accuracyTrend(statsR, trendDays),
        questionsSeries: questionsPerDay(statsR, nextRange),
        subjects: subjectPerformance(attemptsR),
        chapters: chapterPerformance(attemptsR),
        difficulties: difficultyPerformance(attemptsR),
        mocks: mockScoreTrend(mocksList, nextRange),
        weakTopics: detectWeakTopics(joined, pyqFreq, new Date()).slice(0, 5),
        streak: streak ?? null,
        heatmapStats: stats,
        achievements: await ensureSeeded(),
      });
      await get().syncAchievements();
    } catch {
      set({ loaded: true });
    }
  },

  async setRange(range) {
    await get().load(range);
  },

  async syncAchievements() {
    try {
      const achievements = await ensureSeeded();
      const already = new Set(achievements.filter((a) => a.unlockedAt).map((a) => a.id));
      const [stats, attempts, questions, mocks, streak] = await Promise.all([
        db.dailyStats.toArray(),
        db.attempts.toArray(),
        db.questions.toArray(),
        db.mocks.toArray(),
        db.streak.get('streak'),
      ]);
      const qById = new Map(questions.map((q) => [q.id, q]));
      const pyqsSolved = new Set(
        attempts.filter((a) => qById.get(a.questionId)?.isPYQ).map((a) => a.questionId),
      ).size;
      const mocksCompleted = mocks.filter((m) => m.status === 'completed').length;
      const progress = buildAchievementProgress({
        stats,
        pyqsSolved,
        mocksCompleted,
        longestStreak: streak?.longest ?? 0,
      });
      const newly = evaluateAchievements(progress, already);
      if (newly.length > 0) {
        const now = new Date().toISOString();
        await Promise.all(newly.map((id) => db.achievements.update(id, { unlockedAt: now })));
      }
      const fresh = await db.achievements.toArray();
      const unlockedNow = fresh.filter((a) => newly.includes(a.id));
      set((s) => ({
        achievements: fresh,
        recentUnlocks: [...s.recentUnlocks, ...unlockedNow.filter((u) => !s.recentUnlocks.some((r) => r.id === u.id))],
      }));
    } catch {
      /* IndexedDB unavailable — achievements stay as they are. */
    }
  },

  dismissUnlock(id) {
    set((s) => ({ recentUnlocks: s.recentUnlocks.filter((u) => u.id !== id) }));
  },
}));

/** Seed the achievements table with the defs on first run. */
async function ensureSeeded(): Promise<Achievement[]> {
  let rows = await db.achievements.toArray();
  if (rows.length === 0) {
    await db.achievements.bulkAdd(ACHIEVEMENT_DEFS.map((d) => ({ ...d, unlockedAt: null })));
    rows = await db.achievements.toArray();
  }
  return rows;
}
