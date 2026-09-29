/** User settings collected during first-time setup (spec Section 3) and editable in Settings (spec Section 30). */

export type PrepLevel = 'beginner' | 'intermediate' | 'advanced';

export type StudyTimePreference = 'morning' | 'afternoon' | 'evening' | 'night';

/** Self-rated confidence per subject, 1–5 (spec Section 3 lists Physics, Chemistry, Biology). */
export interface SubjectConfidence {
  physics: 1 | 2 | 3 | 4 | 5;
  chemistry: 1 | 2 | 3 | 4 | 5;
  biology: 1 | 2 | 3 | 4 | 5;
}

export interface AppSettings {
  id: 'settings';
  /** True once the first-time setup wizard has been completed. */
  setupCompleted: boolean;
  targetYear: number;
  /** Target score out of 720. */
  targetScore: number;
  prepLevel: PrepLevel;
  studyTimePreference: StudyTimePreference;
  dailyStudyMinutes: number;
  dailyQuestionTarget: number;
  subjectConfidence: SubjectConfidence;
  /** After how many days a revised topic becomes due again. */
  revisionDueDays: number;
  flashcardsNewPerDay: number;
  flashcardsMaxReviews: number;
  /** Anki-style scheduler options for flashcards; defaults apply when missing. */
  ankiOptions?: import('@/lib/ankiSched').AnkiOptions;
  /** Weekly study-day goal for the streak card (spec Section 4). */
  weeklyStudyDays: number;
  /**
   * Include chapters/topics removed from the current NMC NEET-UG syllabus in
   * practice, mocks, weak-topic detection, recommendations and syllabus
   * progress. Default false — out-of-syllabus content stays visible in the
   * syllabus with a badge but out of study pools.
   */
  includeOutOfSyllabus: boolean;
  updatedAt: string;
  /**
   * Content seed version applied (spec Section 33). Optional so existing
   * Phase 2 settings rows stay valid; the seeder fills it in.
   */
  seedVersion?: number;
}
