/**
 * Question engine (spec Section 7): session configuration, question-set
 * building and grading. Pure functions, unit tested.
 *
 * Modes: practice (immediate feedback), exam (deferred feedback), timed
 * (per-question clock), weak (weak-topic questions), mistake (unresolved
 * mistakes), bookmarked, rapid (short clock, auto-advance), custom.
 */
import type { AttemptMode } from '@/types/activity';
import type { Difficulty, Question, Subject } from '@/types/content';

export type SessionMode = Exclude<AttemptMode, 'mock' | 'pyq'>;

export interface SessionConfig {
  mode: SessionMode;
  title: string;
  questionIds: string[];
  /** True: reveal answer/explanation right after submitting each question. */
  immediateFeedback: boolean;
  /** Per-question time limit in seconds, or null for untimed. */
  perQuestionSec: number | null;
  /** Rapid mode auto-advances after submit. */
  autoAdvance: boolean;
}

export interface ModeMeta {
  mode: SessionMode;
  label: string;
  description: string;
  immediateFeedback: boolean;
  perQuestionSec: number | null;
  autoAdvance: boolean;
  defaultCount: number;
}

export const MODE_META: Record<SessionMode, ModeMeta> = {
  practice: {
    mode: 'practice', label: 'Practice', description: 'Learn as you go — answer and explanation after every question.',
    immediateFeedback: true, perQuestionSec: null, autoAdvance: false, defaultCount: 20,
  },
  exam: {
    mode: 'exam', label: 'Exam', description: 'Exam conditions — no feedback until you finish the set.',
    immediateFeedback: false, perQuestionSec: null, autoAdvance: false, defaultCount: 20,
  },
  timed: {
    mode: 'timed', label: 'Timed', description: '60 seconds per question. Builds exam pace.',
    immediateFeedback: true, perQuestionSec: 60, autoAdvance: false, defaultCount: 20,
  },
  weak: {
    mode: 'weak', label: 'Weak Areas', description: 'Questions from the chapters and topics where your accuracy is lowest.',
    immediateFeedback: true, perQuestionSec: null, autoAdvance: false, defaultCount: 20,
  },
  mistake: {
    mode: 'mistake', label: 'Mistakes', description: 'Retry questions you got wrong before. Two correct days in a row clears one.',
    immediateFeedback: true, perQuestionSec: null, autoAdvance: false, defaultCount: 20,
  },
  bookmarked: {
    mode: 'bookmarked', label: 'Bookmarked', description: 'Your saved questions, in one focused session.',
    immediateFeedback: true, perQuestionSec: null, autoAdvance: false, defaultCount: 20,
  },
  rapid: {
    mode: 'rapid', label: 'Rapid Fire', description: '30 seconds per question, auto-advance. Pure recall speed.',
    immediateFeedback: true, perQuestionSec: 30, autoAdvance: true, defaultCount: 20,
  },
  custom: {
    mode: 'custom', label: 'Custom', description: 'Pick subject, chapter, difficulty and count. Your rules.',
    immediateFeedback: true, perQuestionSec: null, autoAdvance: false, defaultCount: 20,
  },
};

export interface CustomFilters {
  subject?: Subject;
  chapter?: string;
  difficulty?: Difficulty;
  count: number;
  immediateFeedback: boolean;
  perQuestionSec: number | null;
}

export interface SessionBuildInput {
  mode: SessionMode;
  /** Candidate questions (PYQs already excluded by the caller). */
  pool: Question[];
  weakChapters?: string[];
  mistakeQuestionIds?: string[];
  bookmarkedQuestionIds?: string[];
  custom?: CustomFilters;
  count?: number;
}

/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp: T = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

export function buildSessionConfig(input: SessionBuildInput, rand: () => number = Math.random): SessionConfig {
  const { mode } = input;
  const meta = MODE_META[mode];
  let pool = input.pool;
  let title = meta.label;
  let immediateFeedback = meta.immediateFeedback;
  let perQuestionSec = meta.perQuestionSec;
  let autoAdvance = meta.autoAdvance;
  let count = input.count ?? meta.defaultCount;

  switch (mode) {
    case 'weak': {
      const chapters = new Set(input.weakChapters ?? []);
      pool = pool.filter((q) => chapters.has(q.chapter));
      title = 'Weak Areas';
      break;
    }
    case 'mistake': {
      const ids = new Set(input.mistakeQuestionIds ?? []);
      pool = pool.filter((q) => ids.has(q.id));
      title = 'Mistake Review';
      break;
    }
    case 'bookmarked': {
      const ids = new Set(input.bookmarkedQuestionIds ?? []);
      pool = pool.filter((q) => ids.has(q.id));
      title = 'Bookmarked Questions';
      break;
    }
    case 'custom': {
      const f = input.custom;
      if (f) {
        if (f.subject) pool = pool.filter((q) => q.subject === f.subject);
        if (f.chapter) pool = pool.filter((q) => q.chapter === f.chapter);
        if (f.difficulty) pool = pool.filter((q) => q.difficulty === f.difficulty);
        count = Math.min(Math.max(f.count, 1), 100);
        immediateFeedback = f.immediateFeedback;
        perQuestionSec = f.perQuestionSec;
        title = 'Custom Session';
      }
      break;
    }
    default:
      break;
  }

  const questionIds = shuffle(pool, rand).slice(0, count).map((q) => q.id);
  return { mode, title, questionIds, immediateFeedback, perQuestionSec, autoAdvance };
}

export interface GradedAnswer {
  question: Question;
  selectedAnswer: number | null;
}

export interface SessionGrade {
  total: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  /** 0–1 over attempted questions. */
  accuracy: number;
}

export function gradeSession(answers: GradedAnswer[]): SessionGrade {
  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;
  for (const a of answers) {
    if (a.selectedAnswer === null) unattempted++;
    else if (a.selectedAnswer === a.question.correctAnswer) correct++;
    else incorrect++;
  }
  const attempted = correct + incorrect;
  return {
    total: answers.length,
    correct,
    incorrect,
    unattempted,
    accuracy: attempted > 0 ? correct / attempted : 0,
  };
}
