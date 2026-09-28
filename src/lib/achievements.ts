/**
 * Achievement evaluation (spec Section 21). Pure functions, unit tested.
 * Lightweight and secondary to real progress — the UI keeps the list
 * under Analytics and shows a subtle toast on unlock.
 */
import type { DailyStat } from '@/types/activity';
import { ACHIEVEMENT_DEFS } from '@/types/achievements';

/** Everything an achievement rule needs, computed from stored data. */
export interface AchievementProgress {
  /** All-time questions attempted. */
  questionsSolved: number;
  /** All-time distinct PYQs attempted. */
  pyqsSolved: number;
  /** All-time flashcards reviewed. */
  flashcardsReviewed: number;
  /** All-time completed mocks. */
  mocksCompleted: number;
  /** Longest streak ever. */
  longestStreak: number;
  /** True when any single day had 50+ questions at 90%+ accuracy. */
  highAccuracyDay: boolean;
}

export function buildAchievementProgress(input: {
  stats: DailyStat[];
  pyqsSolved: number;
  mocksCompleted: number;
  longestStreak: number;
}): AchievementProgress {
  const { stats, pyqsSolved, mocksCompleted, longestStreak } = input;
  return {
    questionsSolved: stats.reduce((a, s) => a + s.questionsAttempted, 0),
    pyqsSolved,
    flashcardsReviewed: stats.reduce((a, s) => a + s.flashcardsReviewed, 0),
    mocksCompleted,
    longestStreak,
    highAccuracyDay: stats.some(
      (s) => s.questionsAttempted >= 50 && s.questionsAttempted > 0 && s.questionsCorrect / s.questionsAttempted >= 0.9,
    ),
  };
}

type Rule = (p: AchievementProgress) => boolean;

const RULES: Record<string, Rule> = {
  'streak-7': (p) => p.longestStreak >= 7,
  'questions-100': (p) => p.questionsSolved >= 100,
  'pyq-100': (p) => p.pyqsSolved >= 100,
  'flashcards-500': (p) => p.flashcardsReviewed >= 500,
  'mock-1': (p) => p.mocksCompleted >= 1,
  'accuracy-90': (p) => p.highAccuracyDay,
  'questions-1000': (p) => p.questionsSolved >= 1000,
};

/**
 * Return the def ids newly unlocked (not in `alreadyUnlocked`) given
 * current progress. Def order is kept so toasts read sensibly.
 */
export function evaluateAchievements(progress: AchievementProgress, alreadyUnlocked: Set<string>): string[] {
  return ACHIEVEMENT_DEFS.filter((d) => !alreadyUnlocked.has(d.id) && (RULES[d.id]?.(progress) ?? false)).map(
    (d) => d.id,
  );
}
