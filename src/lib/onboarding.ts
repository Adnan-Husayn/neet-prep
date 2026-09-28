/**
 * First-time setup defaults and derived initial targets (spec Section 3).
 * Pure functions — unit tested.
 */
import type { AppSettings, SubjectConfidence } from '@/types/settings';

export const DEFAULT_TARGET_SCORE = 650;
export const DEFAULT_DAILY_STUDY_MINUTES = 240;
export const DEFAULT_DAILY_QUESTION_TARGET = 100;
export const DEFAULT_REVISION_DUE_DAYS = 14;
export const DEFAULT_FLASHCARDS_NEW_PER_DAY = 20;
export const DEFAULT_FLASHCARDS_MAX_REVIEWS = 100;
export const DEFAULT_DISPLAY_NAME = 'Abdul';

/**
 * NEET-UG is typically held in May. Default to the next upcoming exam year:
 * the current year if we're before May, otherwise next year.
 */
export function defaultTargetYear(now: Date = new Date()): number {
  const month = now.getMonth(); // 0-indexed; May === 4
  return now.getFullYear() + (month >= 4 ? 1 : 0);
}

export function defaultSubjectConfidence(): SubjectConfidence {
  return { physics: 3, chemistry: 3, biology: 3 };
}

/** Sensible defaults for every skippable setup field. */
export function defaultSettings(now: Date = new Date()): AppSettings {
  return {
    id: 'settings',
    setupCompleted: false,
    targetYear: defaultTargetYear(now),
    targetScore: DEFAULT_TARGET_SCORE,
    prepLevel: 'intermediate',
    studyTimePreference: 'evening',
    dailyStudyMinutes: DEFAULT_DAILY_STUDY_MINUTES,
    dailyQuestionTarget: DEFAULT_DAILY_QUESTION_TARGET,
    subjectConfidence: defaultSubjectConfidence(),
    revisionDueDays: DEFAULT_REVISION_DUE_DAYS,
    flashcardsNewPerDay: DEFAULT_FLASHCARDS_NEW_PER_DAY,
    flashcardsMaxReviews: DEFAULT_FLASHCARDS_MAX_REVIEWS,
    weeklyStudyDays: 5,
    includeOutOfSyllabus: false,
    updatedAt: now.toISOString(),
  };
}

/**
 * Initial dashboard targets derived from the setup answers.
 * Consumed by the Dashboard (Phase 4) and Planner (Phase 13).
 */
export function initialDailyTargets(settings: AppSettings): {
  studyMinutes: number;
  questions: number;
} {
  return {
    studyMinutes: settings.dailyStudyMinutes,
    questions: settings.dailyQuestionTarget,
  };
}

/**
 * Relative plan weight per subject for the first "Today's Plan".
 * Lower confidence gets more weight: weight is proportional to (6 - confidence).
 * Consumed by the Planner (Phase 13).
 */
export function subjectPlanWeights(
  confidence: SubjectConfidence,
): Record<keyof SubjectConfidence, number> {
  const keys = Object.keys(confidence) as (keyof SubjectConfidence)[];
  const raw = keys.map((k) => ({ k, w: 6 - confidence[k] }));
  const total = raw.reduce((sum, r) => sum + r.w, 0);
  return Object.fromEntries(raw.map((r) => [r.k, r.w / total])) as Record<
    keyof SubjectConfidence,
    number
  >;
}
