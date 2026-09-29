/**
 * Flashcard store (spec Section 13): decks, cards, SM-2 reviews.
 * Scheduling math is pure in src/lib/srs.ts; this store persists it.
 */
import { create } from 'zustand';
import { db } from '@/db/database';
import { buildQueue, deckCounts, isDue, type SrsRating, type StudyQueue } from '@/lib/srs';
import { gradeAnki, resolveOptions, type AnkiOptions } from '@/lib/ankiSched';
import { parseAnkiFile } from '@/lib/anki/importAnki';
import { openSqliteBrowser } from '@/lib/anki/sqliteBrowser';
import { recordFlashcardsAggregate } from '@/lib/aggregates';
import { markSearchIndexDirty } from '@/lib/searchIndex';
import { defaultSettings } from '@/lib/onboarding';
import { toLocalDateKey } from '@/lib/time';
import type { Deck, Flashcard, Subject } from '@/types/content';

export interface AnkiImportResult {
  decks: number;
  imported: number;
  duplicates: number;
  skippedEmpty: number;
  imageCards: number;
}

interface FlashcardsState {
  decks: Deck[];
  cards: Flashcard[];
  loaded: boolean;
  load: () => Promise<void>;
  /** Today's queue across all decks (or one deck), honouring daily limits. */
  queueFor: (deckId?: string) => Promise<StudyQueue>;
  /** Scheduler options (Anki-style), with defaults filled in. */
  ankiOptions: () => Promise<AnkiOptions>;
  importAnki: (file: File, opts: { keepProgress: boolean; deckName: string }) => Promise<AnkiImportResult>;
  countsFor: (deckId: string) => { new: number; due: number; mastered: number; total: number };
  review: (cardId: string, rating: SrsRating) => Promise<void>;
  createDeck: (input: { name: string; description?: string; subject?: Subject }) => Promise<string>;
  updateDeck: (id: string, patch: { name: string; description?: string }) => Promise<void>;
  deleteDeck: (id: string) => Promise<void>;
  createCard: (input: {
    deckId: string; front: string; back: string; subject?: Subject; chapter?: string; topic?: string;
  }) => Promise<string>;
  updateCard: (id: string, patch: { front: string; back: string }) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  moveCard: (cardId: string, deckId: string) => Promise<void>;
  createFromQuestion: (deckId: string, questionId: string) => Promise<string | null>;
  createFromMistake: (deckId: string, mistakeId: string) => Promise<string | null>;
}

async function refresh(set: (p: Partial<FlashcardsState>) => void) {
  const [decks, cards] = await Promise.all([db.decks.toArray(), db.flashcards.toArray()]);
  set({ decks, cards, loaded: true });
  markSearchIndexDirty();
}

export const useFlashcards = create<FlashcardsState>()((set, get) => ({
  decks: [],
  cards: [],
  loaded: false,

  async load() {
    await refresh(set);
  },

  async queueFor(deckId) {
    const settings = (await db.settings.get('settings')) ?? defaultSettings();
    const cards = get().cards.filter((c) => !deckId || c.deckId === deckId);
    return buildQueue(cards, {
      newPerDay: settings.flashcardsNewPerDay,
      maxReviews: settings.flashcardsMaxReviews,
      todayKey: toLocalDateKey(new Date()),
    });
  },

  countsFor(deckId) {
    return deckCounts(
      get().cards.filter((c) => c.deckId === deckId),
      toLocalDateKey(new Date()),
    );
  },

  async ankiOptions() {
    const settings = await db.settings.get('settings');
    return resolveOptions(settings?.ankiOptions);
  },

  async review(cardId, rating) {
    const card = get().cards.find((c) => c.id === cardId);
    if (!card) return;
    const now = new Date();
    const update = gradeAnki(card, rating, now, await get().ankiOptions());
    const next: Flashcard = { ...card, ...update, lastReviewedAt: now.toISOString() };
    // Graduating drops the minute-level fields; don't leave stale keys behind.
    for (const k of ['dueAt', 'step', 'relearning', 'leech'] as const) {
      if (next[k] === undefined) delete next[k];
    }
    await db.flashcards.put(next);
    await recordFlashcardsAggregate(1, now.toISOString());
    await refresh(set);
  },

  async importAnki(file, opts) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const parsed = await parseAnkiFile(file.name, bytes, {
      keepProgress: opts.keepProgress,
      deckName: opts.deckName.trim() || file.name.replace(/\.[^.]+$/, '') || 'Imported from Anki',
    }, openSqliteBrowser);

    const existing = new Set((await db.flashcards.toArray()).map((c) => c.id));
    const fresh = parsed.cards.filter((c) => !existing.has(c.id));
    const freshByDeck = new Map<string, string[]>();
    for (const c of fresh) freshByDeck.set(c.deckId, [...(freshByDeck.get(c.deckId) ?? []), c.id]);

    await db.transaction('rw', [db.decks, db.flashcards], async () => {
      for (const deck of parsed.decks) {
        const ids = freshByDeck.get(deck.id) ?? [];
        const have = await db.decks.get(deck.id);
        if (have) await db.decks.update(deck.id, { cardIds: [...have.cardIds, ...ids] });
        else if (ids.length > 0) await db.decks.add({ ...deck, cardIds: ids });
      }
      await db.flashcards.bulkAdd(fresh);
    });
    await refresh(set);
    return {
      decks: parsed.decks.filter((d) => freshByDeck.has(d.id)).length,
      imported: fresh.length,
      duplicates: parsed.cards.length - fresh.length,
      skippedEmpty: parsed.skippedEmpty,
      imageCards: parsed.imageCards,
    };
  },

  async createDeck(input) {
    const id = crypto.randomUUID();
    await db.decks.add({
      id,
      name: input.name.trim(),
      description: input.description?.trim() ?? '',
      subject: input.subject,
      cardIds: [],
      isDefault: false,
      createdAt: new Date().toISOString(),
    });
    await refresh(set);
    return id;
  },

  async updateDeck(id, patch) {
    await db.decks.update(id, { name: patch.name.trim(), description: patch.description?.trim() ?? '' });
    await refresh(set);
  },

  async deleteDeck(id) {
    const deck = get().decks.find((d) => d.id === id);
    if (!deck || deck.isDefault) return;
    const cardIds = get().cards.filter((c) => c.deckId === id).map((c) => c.id);
    await db.transaction('rw', [db.decks, db.flashcards], async () => {
      await db.flashcards.bulkDelete(cardIds);
      await db.decks.delete(id);
    });
    await refresh(set);
  },

  async createCard(input) {
    const front = input.front.trim();
    const back = input.back.trim();
    if (!front || !back) return '';
    const id = crypto.randomUUID();
    await db.flashcards.add({
      id,
      deckId: input.deckId,
      front,
      back,
      subject: input.subject,
      chapter: input.chapter,
      topic: input.topic,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueDate: toLocalDateKey(new Date()),
      status: 'new',
      lastReviewedAt: null,
    });
    const deck = await db.decks.get(input.deckId);
    if (deck && !deck.cardIds.includes(id)) {
      await db.decks.update(input.deckId, { cardIds: [...deck.cardIds, id] });
    }
    await refresh(set);
    return id;
  },

  async updateCard(id, patch) {
    await db.flashcards.update(id, { front: patch.front.trim(), back: patch.back.trim() });
    await refresh(set);
  },

  async deleteCard(id) {
    const card = get().cards.find((c) => c.id === id);
    await db.flashcards.delete(id);
    if (card) {
      const deck = await db.decks.get(card.deckId);
      if (deck) await db.decks.update(deck.id, { cardIds: deck.cardIds.filter((x) => x !== id) });
    }
    await refresh(set);
  },

  async moveCard(cardId, deckId) {
    const card = get().cards.find((c) => c.id === cardId);
    if (!card || card.deckId === deckId) return;
    const [from, to] = await Promise.all([db.decks.get(card.deckId), db.decks.get(deckId)]);
    await db.transaction('rw', [db.decks, db.flashcards], async () => {
      await db.flashcards.update(cardId, { deckId });
      if (from) await db.decks.update(from.id, { cardIds: from.cardIds.filter((x) => x !== cardId) });
      if (to && !to.cardIds.includes(cardId)) await db.decks.update(to.id, { cardIds: [...to.cardIds, cardId] });
    });
    await refresh(set);
  },

  async createFromQuestion(deckId, questionId) {
    const q = await db.questions.get(questionId);
    if (!q) return null;
    const letters = ['A', 'B', 'C', 'D'];
    const front = q.question;
    const back = `Answer: ${letters[q.correctAnswer]} — ${q.options[q.correctAnswer]}\n\n${q.explanation}`;
    const id = await get().createCard({
      deckId, front, back, subject: q.subject, chapter: q.chapter, topic: q.topic,
    });
    return id || null;
  },

  async createFromMistake(deckId, mistakeId) {
    const m = await db.mistakes.get(mistakeId);
    if (!m) return null;
    return get().createFromQuestion(deckId, m.questionId);
  },
}));

/** Cards in a deck that are due today (for the dashboard / planner). */
export function dueCountToday(cards: Flashcard[]): number {
  const key = toLocalDateKey(new Date());
  return cards.filter((c) => c.status !== 'new' && isDue(c, key)).length;
}
