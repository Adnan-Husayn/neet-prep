/**
 * Practice session store (spec Section 7): session lifecycle, attempt
 * recording, and the persisting question actions — bookmark, note,
 * flashcard, mistake tag. Nothing here is a fake control: every action
 * writes to IndexedDB.
 */
import { create } from 'zustand';
import { db } from '@/db/database';
import {
  buildSessionConfig,
  gradeSession,
  type CustomFilters,
  type SessionConfig,
  type SessionGrade,
  type SessionMode,
} from '@/lib/questionEngine';
import { detectWeakTopics } from '@/lib/weakTopics';
import { toLocalDateKey } from '@/lib/time';
import type { AttemptMode } from '@/types/activity';
import type { MistakeCategory } from '@/types/notes';
import type { Question } from '@/types/content';

export type SessionPhase = 'idle' | 'playing' | 'results';

export interface SessionSummary {
  title: string;
  mode: AttemptMode;
  grade: SessionGrade;
  /** Per-question final answers in session order. */
  answers: Array<{ question: Question; selectedAnswer: number | null }>;
  durationSec: number;
}

interface PracticeState {
  phase: SessionPhase;
  config: SessionConfig | null;
  questions: Question[];
  index: number;
  /** Current per-question selection (exam mode navigates before submitting). */
  selected: Array<number | null>;
  /** Immediate-feedback modes: which questions have been revealed. */
  submitted: boolean[];
  /** Accumulated seconds spent per question. */
  timeSpent: number[];
  questionStartMs: number;
  /** Countdown for timed modes; null when untimed. */
  timeLeft: number | null;
  bookmarkedIds: Set<string>;
  summary: SessionSummary | null;
  sessionStartedMs: number;
  /** Human-readable reason when a mode has no questions to offer. */
  emptyReason: string | null;

  startMode: (mode: SessionMode) => Promise<{ ok: true } | { ok: false; reason: string }>;
  startCustom: (filters: CustomFilters) => Promise<{ ok: true } | { ok: false; reason: string }>;
  startSingle: (questionId: string) => Promise<{ ok: true } | { ok: false; reason: string }>;
  selectOption: (option: number) => void;
  submitCurrent: () => Promise<void>;
  goTo: (i: number) => void;
  next: () => void;
  prev: () => void;
  tick: () => void;
  finishSession: () => Promise<void>;
  reset: () => void;
  toggleBookmark: (questionId: string) => Promise<boolean>;
  refreshBookmarks: () => Promise<void>;
  saveNote: (questionId: string, title: string, body: string) => Promise<void>;
  createFlashcard: (questionId: string, deckId: string, front: string, back: string) => Promise<void>;
  tagMistake: (questionId: string, category: MistakeCategory | null, note: string) => Promise<void>;
}

const EMPTY_REASONS: Record<string, string> = {
  weak: 'No weak topics yet — answer at least 10 questions in a chapter and Weak Areas will appear here.',
  mistake: 'No unresolved mistakes. Wrong answers in practice land here automatically.',
  bookmarked: 'Nothing bookmarked yet. Tap the bookmark icon on any question to save it here.',
};

function freshSelection(n: number): Array<number | null> {
  return Array.from({ length: n }, () => null);
}

async function applyMistakeOutcome(
  questionId: string,
  correct: boolean,
  selectedAnswer: number | null,
  correctAnswer: number,
  source: 'practice' | 'pyq' | 'mock',
): Promise<void> {
  const nowIso = new Date().toISOString();
  const today = toLocalDateKey(new Date());
  const existing = await db.mistakes.filter((m) => m.questionId === questionId && !m.resolved).first();
  if (correct) {
    if (!existing) return;
    const lastDay = existing.lastPracticedAt ? toLocalDateKey(new Date(existing.lastPracticedAt)) : null;
    if (lastDay === today) return; // one counting answer per day
    const streak = existing.correctStreak + 1;
    if (streak >= 2) {
      await db.mistakes.update(existing.id, {
        correctStreak: streak, lastPracticedAt: nowIso, resolved: true, resolvedAt: nowIso,
      });
    } else {
      await db.mistakes.update(existing.id, { correctStreak: streak, lastPracticedAt: nowIso });
    }
  } else if (existing) {
    await db.mistakes.update(existing.id, {
      selectedAnswer, timestamp: nowIso, lastPracticedAt: nowIso, correctStreak: 0,
    });
  } else {
    await db.mistakes.add({
      id: crypto.randomUUID(), questionId, selectedAnswer, correctAnswer,
      category: null, note: '', timestamp: nowIso, source,
      resolved: false, resolvedAt: null, correctStreak: 0, lastPracticedAt: nowIso,
    });
  }
}

async function recordAttempt(
  question: Question,
  selectedAnswer: number | null,
  timeSpentSec: number,
  mode: AttemptMode,
): Promise<void> {
  const correct = selectedAnswer !== null && selectedAnswer === question.correctAnswer;
  await db.attempts.add({
    id: crypto.randomUUID(),
    questionId: question.id,
    selectedAnswer,
    correct,
    timeSpentSec: Math.max(0, Math.round(timeSpentSec)),
    mode,
    timestamp: new Date().toISOString(),
  });
  await applyMistakeOutcome(question.id, correct, selectedAnswer, question.correctAnswer, 'practice');
}

export const usePractice = create<PracticeState>()((set, get) => {
  /** Seconds spent on the current question since questionStartMs. */
  function currentSpentSec(): number {
    return (Date.now() - get().questionStartMs) / 1000;
  }

  function bankTimeThenGo(i: number): void {
    const s = get();
    if (s.phase !== 'playing' || i < 0 || i >= s.questions.length) return;
    const timeSpent = [...s.timeSpent];
    timeSpent[s.index] = (timeSpent[s.index] ?? 0) + currentSpentSec();
    const cfg = s.config;
    set({
      index: i,
      timeSpent,
      questionStartMs: Date.now(),
      timeLeft: cfg?.perQuestionSec ?? null,
    });
  }

  async function begin(config: SessionConfig): Promise<{ ok: true } | { ok: false; reason: string }> {
    if (config.questionIds.length === 0) {
      const reason = EMPTY_REASONS[config.mode] ?? 'No questions match. Try different filters.';
      set({ emptyReason: reason, phase: 'idle' });
      return { ok: false, reason };
    }
    const questions = await db.questions.bulkGet(config.questionIds);
    const ordered = config.questionIds
      .map((id) => questions.find((q) => q?.id === id))
      .filter((q): q is Question => !!q);
    const bookmarked = await db.bookmarks.where('[kind+refId]').between(['question', ''], ['question', '\uffff']).toArray();
    set({
      phase: 'playing',
      config,
      questions: ordered,
      index: 0,
      selected: freshSelection(ordered.length),
      submitted: Array.from({ length: ordered.length }, () => false),
      timeSpent: Array.from({ length: ordered.length }, () => 0),
      questionStartMs: Date.now(),
      timeLeft: config.perQuestionSec,
      bookmarkedIds: new Set(bookmarked.map((b) => b.refId)),
      summary: null,
      sessionStartedMs: Date.now(),
      emptyReason: null,
    });
    return { ok: true };
  }

  return {
    phase: 'idle',
    config: null,
    questions: [],
    index: 0,
    selected: [],
    submitted: [],
    timeSpent: [],
    questionStartMs: Date.now(),
    timeLeft: null,
    bookmarkedIds: new Set(),
    summary: null,
    sessionStartedMs: 0,
    emptyReason: null,

    startMode: async (mode) => {
      const pool = await db.questions.filter((q) => !q.isPYQ).toArray();
      let weakChapters: string[] | undefined;
      let mistakeQuestionIds: string[] | undefined;
      let bookmarkedQuestionIds: string[] | undefined;

      if (mode === 'weak') {
        const attempts = await db.attempts.toArray();
        const qById = new Map(pool.map((q) => [q.id, q]));
        const withMeta = attempts
          .map((a) => {
            const q = qById.get(a.questionId);
            return q ? { ...a, topic: q.topic, chapter: q.chapter, subject: q.subject } : null;
          })
          .filter((a): a is NonNullable<typeof a> => a !== null);
        const pyqFreq = new Map<string, number>();
        weakChapters = [...new Set(detectWeakTopics(withMeta, pyqFreq).map((w) => w.chapter))];
      } else if (mode === 'mistake') {
        mistakeQuestionIds = (await db.mistakes.filter((m) => !m.resolved).toArray()).map((m) => m.questionId);
      } else if (mode === 'bookmarked') {
        bookmarkedQuestionIds = (
          await db.bookmarks.where('[kind+refId]').between(['question', ''], ['question', '\uffff']).toArray()
        ).map((b) => b.refId);
      }

      return begin(buildSessionConfig({ mode, pool, weakChapters, mistakeQuestionIds, bookmarkedQuestionIds }));
    },

    startCustom: async (filters) => {
      const pool = await db.questions.filter((q) => !q.isPYQ).toArray();
      return begin(buildSessionConfig({ mode: 'custom', pool, custom: filters }));
    },

    startSingle: async (questionId) => {
      const q = await db.questions.get(questionId);
      if (!q) return { ok: false, reason: 'Question not found.' };
      return begin({
        mode: 'practice', title: 'Practice', questionIds: [questionId],
        immediateFeedback: true, perQuestionSec: null, autoAdvance: false,
      });
    },

    selectOption: (option) => {
      const s = get();
      if (s.phase !== 'playing') return;
      if (s.config?.immediateFeedback && s.submitted[s.index]) return;
      const selected = [...s.selected];
      selected[s.index] = option;
      set({ selected });
    },

    submitCurrent: async () => {
      const s = get();
      if (s.phase !== 'playing' || !s.config || !s.config.immediateFeedback) return;
      if (s.submitted[s.index]) return;
      const q = s.questions[s.index];
      if (!q) return;
      const sel = s.selected[s.index] ?? null;
      const spent = (s.timeSpent[s.index] ?? 0) + currentSpentSec();
      await recordAttempt(q, sel, spent, s.config.mode);
      const submitted = [...s.submitted];
      submitted[s.index] = true;
      const timeSpent = [...s.timeSpent];
      timeSpent[s.index] = spent;
      set({ submitted, timeSpent });
    },

    goTo: (i) => bankTimeThenGo(i),
    next: () => bankTimeThenGo(get().index + 1),
    prev: () => bankTimeThenGo(get().index - 1),

    tick: () => {
      const s = get();
      if (s.phase !== 'playing' || s.timeLeft === null) return;
      if (s.config?.immediateFeedback && s.submitted[s.index]) return;
      const left = s.timeLeft - 1;
      if (left <= 0) {
        // Time up: submit whatever is selected (possibly nothing) and move on.
        set({ timeLeft: 0 });
        void (async () => {
          const cur = get();
          if (cur.phase !== 'playing') return;
          if (cur.config?.immediateFeedback && !cur.submitted[cur.index]) {
            await cur.submitCurrent();
            if (cur.config.autoAdvance) cur.next();
          } else if (!cur.config?.immediateFeedback) {
            cur.next();
          }
        })();
      } else {
        set({ timeLeft: left });
      }
    },

    finishSession: async () => {
      const s = get();
      if (s.phase !== 'playing' || !s.config) return;
      // Bank any unbanked time on the current question.
      const timeSpent = [...s.timeSpent];
      timeSpent[s.index] = (timeSpent[s.index] ?? 0) + currentSpentSec();

      const answers = s.questions.map((question, i) => ({
        question,
        selectedAnswer: s.selected[i] ?? null,
      }));

      if (!s.config.immediateFeedback) {
        // Exam mode: persist one attempt per question now.
        for (let i = 0; i < s.questions.length; i++) {
          const qq = s.questions[i];
          if (!qq) continue;
          // eslint-disable-next-line no-await-in-loop
          await recordAttempt(qq, s.selected[i] ?? null, timeSpent[i] ?? 0, s.config.mode);
        }
      }

      set({
        phase: 'results',
        summary: {
          title: s.config.title,
          mode: s.config.mode,
          grade: gradeSession(answers),
          answers,
          durationSec: Math.round((Date.now() - s.sessionStartedMs) / 1000),
        },
        timeLeft: null,
      });
    },

    reset: () =>
      set({
        phase: 'idle', config: null, questions: [], index: 0, selected: [],
        submitted: [], timeSpent: [], timeLeft: null, summary: null, emptyReason: null,
      }),

    toggleBookmark: async (questionId) => {
      const existing = await db.bookmarks.where('[kind+refId]').equals(['question', questionId]).first();
      if (existing) {
        await db.bookmarks.delete(existing.id);
        const next = new Set(get().bookmarkedIds);
        next.delete(questionId);
        set({ bookmarkedIds: next });
        return false;
      }
      await db.bookmarks.add({
        id: crypto.randomUUID(), kind: 'question', refId: questionId, createdAt: new Date().toISOString(),
      });
      const next = new Set(get().bookmarkedIds);
      next.add(questionId);
      set({ bookmarkedIds: next });
      return true;
    },

    refreshBookmarks: async () => {
      const bookmarked = await db.bookmarks.where('[kind+refId]').between(['question', ''], ['question', '\uffff']).toArray();
      set({ bookmarkedIds: new Set(bookmarked.map((b) => b.refId)) });
    },

    saveNote: async (questionId, title, body) => {
      const q = await db.questions.get(questionId);
      const now = new Date().toISOString();
      await db.notes.add({
        id: crypto.randomUUID(), title, bodyMarkdown: body,
        tags: q ? [q.chapter] : [], subject: q?.subject, chapter: q?.chapter, topic: q?.topic,
        questionId, pinned: false, createdAt: now, updatedAt: now,
      });
    },

    createFlashcard: async (questionId, deckId, front, back) => {
      const q = await db.questions.get(questionId);
      const cardId = crypto.randomUUID();
      await db.flashcards.add({
        id: cardId, deckId, front, back,
        subject: q?.subject, chapter: q?.chapter, topic: q?.topic,
        easeFactor: 2.5, intervalDays: 0, repetitions: 0,
        dueDate: toLocalDateKey(new Date()), status: 'new', lastReviewedAt: null,
      });
      const deck = await db.decks.get(deckId);
      if (deck && !deck.cardIds.includes(cardId)) {
        await db.decks.update(deckId, { cardIds: [...deck.cardIds, cardId] });
      }
    },

    tagMistake: async (questionId, category, note) => {
      const existing = await db.mistakes.filter((m) => m.questionId === questionId && !m.resolved).first();
      if (existing) {
        await db.mistakes.update(existing.id, { category, note });
      } else {
        const q = await db.questions.get(questionId);
        const now = new Date().toISOString();
        await db.mistakes.add({
          id: crypto.randomUUID(), questionId, selectedAnswer: null,
          correctAnswer: q?.correctAnswer ?? 0, category, note,
          timestamp: now, source: 'practice',
          resolved: false, resolvedAt: null, correctStreak: 0, lastPracticedAt: null,
        });
      }
    },
  };
});
