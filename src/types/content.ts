/**
 * Core content types (spec Section 32).
 * Content lives in data files under src/data/ — never inside components.
 */

export type Subject = 'physics' | 'chemistry' | 'botany' | 'zoology';
export type Difficulty = 'easy' | 'medium' | 'hard';

export const SUBJECTS: Subject[] = ['physics', 'chemistry', 'botany', 'zoology'];

export const SUBJECT_LABELS: Record<Subject, string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  botany: 'Botany',
  zoology: 'Zoology',
};

export interface Question {
  id: string;
  subject: Subject;
  unit: string;
  chapter: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctAnswer: 0 | 1 | 2 | 3;
  explanation: string;
  concept?: string;
  difficulty: Difficulty;
  /** e.g. "Practice Question" or "NEET 2024" */
  source: string;
  isPYQ: boolean;
  /** required when isPYQ is true */
  year?: number;
  imageUrl?: string;
}

/** Syllabus hierarchy: Subject → Unit → Chapter → Topics (spec Section 6). */
export interface SyllabusTopic {
  name: string;
  /**
   * False when the topic was removed from the current official NMC NEET-UG
   * syllabus (reduced syllabus in effect from NEET 2024 onward). Out-of-syllabus
   * topics are excluded from practice/mock pools, weak-topic detection,
   * recommendations and syllabus progress by default (see `includeOutOfSyllabus`
   * in settings). Set true with a `// verify` comment when unsure about NMC
   * inclusion rather than guessing silently.
   */
  inCurrentSyllabus: boolean;
}

export interface SyllabusChapter {
  id: string;
  name: string;
  topics: SyllabusTopic[];
  /**
   * False when the whole chapter was removed from the current official NMC
   * NEET-UG syllabus. See `SyllabusTopic.inCurrentSyllabus` for the default
   * exclusion behaviour.
   */
  inCurrentSyllabus: boolean;
  /** Set true with a `// verify` comment when unsure about NMC inclusion. */
  verify?: boolean;
}

export interface SyllabusUnit {
  name: string;
  chapters: SyllabusChapter[];
}

export interface SyllabusSubject {
  subject: Subject;
  units: SyllabusUnit[];
}

export type ChapterStatus = 'not-started' | 'learning' | 'revising' | 'strong' | 'mastered';

/** Manual override of the computed chapter status (spec Section 6). */
export interface ChapterStatusOverride {
  chapterId: string;
  status: ChapterStatus;
  updatedAt: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  subject?: Subject;
  chapter?: string;
  topic?: string;
  /** SM-2 state (spec Section 13). */
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  /** ISO date (YYYY-MM-DD) when the card is next due. */
  dueDate: string;
  status: 'new' | 'learning' | 'review' | 'mastered';
  lastReviewedAt: string | null;
  /**
   * Anki-style scheduling extras. All optional so older cards stay valid: a
   * `learning` card without `dueAt` is a legacy day-based card and is treated
   * as a review card.
   */
  /** Epoch ms when a (re)learning card is next due (minute-level steps). */
  dueAt?: number;
  /** Index into the learning / relearning steps. */
  step?: number;
  /** True while a lapsed review card is going through relearning steps. */
  relearning?: boolean;
  /** Times a review card was forgotten. */
  lapses?: number;
  /** Flagged after too many lapses (Anki "leech"). */
  leech?: boolean;
  /** Order among new cards (imported from Anki); lower first. */
  position?: number;
  /** Cards from one note (a reversed pair, cloze deletions) share a noteId; see "bury siblings". */
  noteId?: string;
  /** Suspended cards are never shown until unsuspended. */
  suspended?: boolean;
  /** Hidden until this local date (YYYY-MM-DD); "bury until tomorrow". */
  buriedUntil?: string;
  /** Colour flag: 1 red, 2 orange, 3 green, 4 blue. */
  flag?: 1 | 2 | 3 | 4;
  /** Starred for later, like Anki's "marked" tag. */
  marked?: boolean;
  tags?: string[];
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

/** One answered card: drives daily limits, statistics and (in the session) undo. */
export interface ReviewLogEntry {
  id: string;
  cardId: string;
  deckId: string;
  /** Epoch ms. */
  ts: number;
  /** Local date key of `ts`. */
  day: string;
  rating: ReviewRating;
  /** State the card was in when answered. */
  kind: 'new' | 'learning' | 'relearning' | 'review';
  intervalBefore: number;
  intervalAfter: number;
  easeAfter: number;
  /** How long the answer took, capped at 60 s like Anki. */
  durationMs: number;
}

/** Optional per-deck settings; anything unset falls back to the global flashcard settings. */
export interface DeckOptions {
  newPerDay?: number;
  maxReviews?: number;
  /** A complete set of Anki scheduler options for this deck. */
  anki?: import('@/lib/ankiSched').AnkiOptions;
}

export interface Deck {
  id: string;
  name: string;
  description: string;
  subject?: Subject;
  chapter?: string;
  /** Flashcard ids in this deck (denormalised for quick counts). */
  cardIds: string[];
  isDefault: boolean;
  createdAt: string;
  options?: DeckOptions;
}

export interface RevisionSection {
  heading: string;
  /** Which revision mode shows this section (spec Section 14). */
  kind: 'formulas' | 'traps' | 'facts' | 'concepts';
  bullets: string[];
}

export interface RevisionSheet {
  id: string;
  subject: Subject;
  chapter: string;
  title: string;
  sections: RevisionSection[];
  /** Ids of linked diagrams shown with the sheet. */
  diagramIds: string[];
}

export interface DiagramLabel {
  id: string;
  /** Hotspot position as % of the SVG canvas (0–100). */
  x: number;
  y: number;
  text: string;
}

export interface Diagram {
  id: string;
  title: string;
  category: 'biology' | 'physics' | 'chemistry';
  subCategory?: string;
  /** Simple schematic SVG markup (spec Section 14: schematic, not realistic). */
  svg: string;
  /**
   * Data URL of a user-imported image (camera/file). When set, the viewer
   * renders the image instead of `svg`.
   */
  imageDataUrl?: string;
  labels: DiagramLabel[];
  explanation: string;
  facts: string[];
  linkedQuestionIds: string[];
  isUserImport: boolean;
}

/** Row shape for the PYQ JSON import (spec Section 9). */
export interface PyqImportRow {
  id: string;
  /** Exam label shown prominently in the vault, e.g. "NEET-UG". */
  exam: string;
  year: number;
  subject: Subject;
  unit: string;
  chapter: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctAnswer: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: Difficulty;
  concept?: string;
  /** Entries with sample: true are excluded from the app by default. */
  sample?: boolean;
}
