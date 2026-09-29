/**
 * Notes, mistakes, bookmarks (spec Sections 15–17, 32).
 */

export type MistakeCategory =
  | 'conceptual'
  | 'calculation'
  | 'memory'
  | 'silly'
  | 'misread'
  | 'time-pressure';

export const MISTAKE_CATEGORIES: Array<{ value: MistakeCategory; label: string }> = [
  { value: 'conceptual', label: 'Conceptual' },
  { value: 'calculation', label: 'Calculation' },
  { value: 'memory', label: 'Memory' },
  { value: 'silly', label: 'Silly mistake' },
  { value: 'misread', label: 'Misread question' },
  { value: 'time-pressure', label: 'Time pressure' },
];

export interface Mistake {
  id: string;
  questionId: string;
  selectedAnswer: number | null;
  correctAnswer: number;
  category: MistakeCategory | null;
  /** "Why I got it wrong" — editable. */
  note: string;
  /** ISO timestamp. */
  timestamp: string;
  source: 'practice' | 'pyq' | 'mock';
  mockId?: string;
  resolved: boolean;
  resolvedAt: string | null;
  /** Consecutive correct answers on separate days (2 → resolved). */
  correctStreak: number;
  lastPracticedAt: string | null;
  /**
   * SM-2 spaced-repetition state (see `gradeMistake` in lib/srs.ts). Optional so
   * mistakes saved before scheduling existed still load; a missing `dueDate`
   * means "due now".
   */
  easeFactor?: number;
  intervalDays?: number;
  repetitions?: number;
  /** Local YYYY-MM-DD the mistake is next due for review. */
  dueDate?: string;
}

export interface Note {
  id: string;
  title: string;
  bodyMarkdown: string;
  tags: string[];
  subject?: string;
  chapter?: string;
  topic?: string;
  questionId?: string;
  mockId?: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BookmarkKind =
  | 'question'
  | 'pyq'
  | 'revision'
  | 'diagram'
  | 'flashcard'
  | 'mock-question';

export interface Bookmark {
  id: string;
  kind: BookmarkKind;
  /** id of the bookmarked entity. */
  refId: string;
  /** For mock-question bookmarks: the mock they came from. */
  mockId?: string;
  folder?: string;
  createdAt: string;
}
