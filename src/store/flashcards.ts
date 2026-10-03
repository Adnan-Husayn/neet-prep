/**
 * Flashcard store (spec Section 13): decks, cards, SM-2 reviews.
 * Scheduling math is pure in src/lib/srs.ts; this store persists it.
 */
import { create } from 'zustand';
import { db } from '@/db/database';
import { buildQueue, deckCounts, isDue, isHidden, type SrsRating, type StudyQueue } from '@/lib/srs';
import { cardKind, gradeAnki, resolveOptions, type AnkiOptions } from '@/lib/ankiSched';
import { parseAnkiFile } from '@/lib/anki/importAnki';
import { openSqliteBrowser } from '@/lib/anki/sqliteBrowser';
import { clozeNumbers, renderCloze } from '@/lib/anki/text';
import { recordFlashcardsAggregate } from '@/lib/aggregates';
import { markSearchIndexDirty } from '@/lib/searchIndex';
import { defaultSettings } from '@/lib/onboarding';
import { addDaysToKey, toLocalDateKey } from '@/lib/time';
import { decksInScope, type StudyScope } from '@/lib/studyScope';
import type { Deck, DeckOptions, Flashcard, ReviewLogEntry, Subject } from '@/types/content';

export type NoteType = 'basic' | 'reversed' | 'cloze';

/** Trim, drop spaces inside tags and de-duplicate (case-insensitively). */
export function normaliseTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const t = raw.trim().replace(/\s+/g, '_');
    if (!t || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(t);
  }
  return out;
}

export interface AnkiImportResult {
  decks: number;
  imported: number;
  duplicates: number;
  skippedEmpty: number;
  imageCards: number;
}

/** Everything needed to take back one answer (the session keeps these for Undo). */
export interface UndoToken {
  before: Flashcard;
  logId: string;
  ts: number;
  /** Siblings that the answer buried, with their previous state. */
  buried: { id: string; prev: string | undefined }[];
}

interface FlashcardsState {
  decks: Deck[];
  cards: Flashcard[];
  loaded: boolean;
  load: () => Promise<void>;
  /** Today's queue across all decks (or one deck), honouring daily limits. */
  queueFor: (scope?: string | StudyScope) => Promise<StudyQueue>;
  /** Scheduler options (Anki-style), with defaults filled in. */
  ankiOptions: (deckId?: string) => Promise<AnkiOptions>;
  /** Set (or with null clear) a deck's own limits and scheduler options. */
  setDeckOptions: (deckId: string, options: DeckOptions | null) => Promise<void>;
  importAnki: (file: File, opts: { keepProgress: boolean; deckName: string }) => Promise<AnkiImportResult>;
  countsFor: (deckId: string) => { new: number; due: number; mastered: number; total: number };
  /** How many new cards were introduced and reviews answered today (for the daily limits). */
  todayCounts: (deckId?: string) => Promise<{ newDone: number; reviewsDone: number }>;
  review: (cardId: string, rating: SrsRating, durationMs?: number) => Promise<UndoToken | null>;
  undo: (token: UndoToken) => Promise<Flashcard | null>;
  setSuspended: (ids: string[], on: boolean) => Promise<void>;
  /** Hide cards until tomorrow; with `siblings` also the other cards of the same note. */
  bury: (ids: string[], siblings?: boolean) => Promise<void>;
  setFlag: (ids: string[], flag: 0 | 1 | 2 | 3 | 4) => Promise<void>;
  setMarked: (ids: string[], marked: boolean) => Promise<void>;
  createDeck: (input: { name: string; description?: string; subject?: Subject }) => Promise<string>;
  updateDeck: (id: string, patch: { name: string; description?: string }) => Promise<void>;
  deleteDeck: (id: string) => Promise<void>;
  createCard: (input: {
    deckId: string; front: string; back: string; subject?: Subject; chapter?: string; topic?: string;
    tags?: string[];
  }) => Promise<string>;
  updateCard: (id: string, patch: { front: string; back: string; tags?: string[] }) => Promise<void>;
  /** Add a note: one card (basic), two (reversed) or one per cloze deletion. Returns the new card ids. */
  createNote: (input: {
    deckId: string; type: NoteType; front: string; back: string; tags?: string[];
  }) => Promise<string[]>;
  setTags: (ids: string[], change: { add?: string[]; remove?: string[] }) => Promise<void>;
  moveCards: (ids: string[], deckId: string) => Promise<void>;
  deleteCards: (ids: string[]) => Promise<void>;
  /** "Forget": turn cards back into new cards, clearing their history on the card. */
  resetProgress: (ids: string[]) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  moveCard: (cardId: string, deckId: string) => Promise<void>;
  createFromQuestion: (deckId: string, questionId: string) => Promise<string | null>;
  createFromMistake: (deckId: string, mistakeId: string) => Promise<string | null>;
}

/** Replace changed cards in memory without re-reading the whole table (big imported decks). */
function patchLocal(
  get: () => FlashcardsState,
  set: (p: Partial<FlashcardsState>) => void,
  changed: Flashcard[],
) {
  const byId = new Map(changed.map((c) => [c.id, c]));
  set({ cards: get().cards.map((c) => byId.get(c.id) ?? c) });
  markSearchIndexDirty();
}

/**
 * Change cards read fresh from the database inside one transaction, so quick
 * successive actions (mark, then flag) never overwrite each other with stale copies.
 */
async function mutate(
  get: () => FlashcardsState,
  set: (p: Partial<FlashcardsState>) => void,
  ids: string[],
  change: (c: Flashcard) => Flashcard,
): Promise<void> {
  const changed = await db.transaction('rw', db.flashcards, async () => {
    const rows = (await db.flashcards.bulkGet(ids)).filter((c): c is Flashcard => !!c);
    const next = rows.map((c) => pruned(change(c)));
    await db.flashcards.bulkPut(next);
    return next;
  });
  patchLocal(get, set, changed);
}

/** Drop keys that a scheduling update cleared, so IndexedDB doesn't keep stale fields. */
function pruned(card: Flashcard): Flashcard {
  const out = { ...card };
  for (const k of ['dueAt', 'step', 'relearning', 'leech', 'suspended', 'buriedUntil', 'flag', 'marked', 'tags'] as const) {
    if (out[k] === undefined || out[k] === false) delete out[k];
  }
  if (out.tags && out.tags.length === 0) delete out.tags;
  return out;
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

  async queueFor(scopeArg) {
    const scope: StudyScope = typeof scopeArg === 'string' ? { deckId: scopeArg } : scopeArg ?? {};
    const settings = (await db.settings.get('settings')) ?? defaultSettings();
    const { decks, cards: all } = get();
    const inScope = new Set(decksInScope(decks, scope).map((d) => d.id));
    const cards = all.filter((c) => (scope.deckId || scope.group ? inScope.has(c.deckId) : true));
    const todayKey = toLocalDateKey(new Date());

    // "Review forgotten cards": cards answered Again as reviews in the last N days.
    if (scope.forgottenDays) {
      const since = toLocalDateKey(new Date(Date.now() - scope.forgottenDays * 86_400_000));
      const lapsed = new Set(
        (await db.reviewLog.where('day').aboveOrEqual(since).toArray())
          .filter((e) => e.kind === 'review' && e.rating === 'again')
          .map((e) => e.cardId),
      );
      const reviews = cards.filter((c) => lapsed.has(c.id) && !isHidden(c, todayKey));
      return { reviews, newCards: [], queue: reviews };
    }

    // A single deck can have its own limits; otherwise the global ones apply to everything studied.
    const own = scope.deckId ? decks.find((d) => d.id === scope.deckId)?.options : undefined;
    const done = await get().todayCounts(own ? scope.deckId : undefined);
    return buildQueue(cards, {
      newPerDay: Math.max(0, (own?.newPerDay ?? settings.flashcardsNewPerDay) - done.newDone + (scope.extraNew ?? 0)),
      maxReviews: Math.max(0, (own?.maxReviews ?? settings.flashcardsMaxReviews) - done.reviewsDone + (scope.extraReviews ?? 0)),
      todayKey,
      aheadDays: scope.aheadDays,
    });
  },

  async todayCounts(deckId) {
    const entries = (await db.reviewLog.where('day').equals(toLocalDateKey(new Date())).toArray())
      .filter((e) => !deckId || e.deckId === deckId);
    return {
      newDone: new Set(entries.filter((e) => e.kind === 'new').map((e) => e.cardId)).size,
      reviewsDone: entries.filter((e) => e.kind === 'review').length,
    };
  },

  countsFor(deckId) {
    return deckCounts(
      get().cards.filter((c) => c.deckId === deckId),
      toLocalDateKey(new Date()),
    );
  },

  async ankiOptions(deckId) {
    const settings = await db.settings.get('settings');
    const deck = deckId ? get().decks.find((d) => d.id === deckId) ?? (await db.decks.get(deckId)) : undefined;
    return resolveOptions(deck?.options?.anki ?? settings?.ankiOptions);
  },

  async setDeckOptions(deckId, options) {
    const deck = await db.decks.get(deckId);
    if (!deck) return;
    const next: Deck = { ...deck };
    if (options) next.options = options;
    else delete next.options;
    await db.decks.put(next);
    set({ decks: get().decks.map((d) => (d.id === deckId ? next : d)) });
  },

  async review(cardId, rating, durationMs = 0) {
    const card = get().cards.find((c) => c.id === cardId);
    if (!card) return null;
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const opts = await get().ankiOptions(card.deckId);
    const kind = cardKind(card);
    const update = gradeAnki(card, rating, now, opts);
    let next: Flashcard = { ...card, ...update, lastReviewedAt: now.toISOString() };
    if (update.leech && !card.leech && opts.leechAction === 'suspend') next.suspended = true;
    next = pruned(next);

    // Answering a card hides its siblings (other cards of the same note) until tomorrow.
    const tomorrow = addDaysToKey(todayKey, 1);
    const buried: UndoToken['buried'] = [];
    const siblings: Flashcard[] = [];
    if (card.noteId) {
      for (const sib of get().cards) {
        if (sib.id === card.id || sib.noteId !== card.noteId || isHidden(sib, todayKey)) continue;
        const k = cardKind(sib);
        if ((k === 'new' && opts.buryNewSiblings) || (k === 'review' && opts.buryReviewSiblings)) {
          buried.push({ id: sib.id, prev: sib.buriedUntil });
          siblings.push({ ...sib, buriedUntil: tomorrow });
        }
      }
    }

    const log: ReviewLogEntry = {
      id: crypto.randomUUID(),
      cardId,
      deckId: card.deckId,
      ts: now.getTime(),
      day: todayKey,
      rating,
      kind,
      intervalBefore: card.intervalDays,
      intervalAfter: next.intervalDays,
      easeAfter: next.easeFactor,
      durationMs: Math.min(Math.max(0, Math.round(durationMs)), 60_000),
    };
    await db.transaction('rw', [db.flashcards, db.reviewLog], async () => {
      await db.flashcards.put(next);
      if (siblings.length > 0) await db.flashcards.bulkPut(siblings);
      await db.reviewLog.add(log);
    });
    await recordFlashcardsAggregate(1, now.toISOString());
    patchLocal(get, set, [next, ...siblings]);
    return { before: card, logId: log.id, ts: log.ts, buried };
  },

  async undo(token) {
    await db.transaction('rw', [db.flashcards, db.reviewLog], async () => {
      await db.flashcards.put(token.before);
      for (const b of token.buried) {
        const sib = await db.flashcards.get(b.id);
        if (!sib) continue;
        const restored = { ...sib };
        if (b.prev === undefined) delete restored.buriedUntil;
        else restored.buriedUntil = b.prev;
        await db.flashcards.put(restored);
      }
      await db.reviewLog.delete(token.logId);
    });
    await recordFlashcardsAggregate(-1, new Date(token.ts).toISOString());
    const restoredSiblings = await db.flashcards.bulkGet(token.buried.map((b) => b.id));
    patchLocal(get, set, [token.before, ...restoredSiblings.filter((c): c is Flashcard => !!c)]);
    return token.before;
  },

  async setSuspended(ids, on) {
    await mutate(get, set, ids, (c) => ({ ...c, suspended: on ? true : undefined }));
  },

  async bury(ids, siblings = false) {
    const tomorrow = addDaysToKey(toLocalDateKey(new Date()), 1);
    const noteIds = new Set(
      siblings ? get().cards.filter((c) => ids.includes(c.id) && c.noteId).map((c) => c.noteId) : [],
    );
    const all = get().cards
      .filter((c) => ids.includes(c.id) || (c.noteId !== undefined && noteIds.has(c.noteId)))
      .map((c) => c.id);
    await mutate(get, set, all, (c) => ({ ...c, buriedUntil: tomorrow }));
  },

  async setFlag(ids, flag) {
    await mutate(get, set, ids, (c) => ({ ...c, flag: flag === 0 ? undefined : flag }));
  },

  async setMarked(ids, marked) {
    await mutate(get, set, ids, (c) => ({ ...c, marked: marked ? true : undefined }));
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
      ...(input.tags && normaliseTags(input.tags).length > 0 ? { tags: normaliseTags(input.tags) } : {}),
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
    await mutate(get, set, [id], (c) => ({
      ...c,
      front: patch.front.trim(),
      back: patch.back.trim(),
      ...(patch.tags !== undefined ? { tags: normaliseTags(patch.tags) } : {}),
    }));
  },

  async createNote(input) {
    const front = input.front.trim();
    const back = input.back.trim();
    const tags = normaliseTags(input.tags ?? []);
    const pairs: { front: string; back: string }[] = [];
    if (input.type === 'cloze') {
      for (const n of clozeNumbers(front)) {
        const answer = renderCloze(front, n, true);
        pairs.push({ front: renderCloze(front, n, false), back: back ? `${answer}\n\n${back}` : answer });
      }
    } else if (front && back) {
      pairs.push({ front, back });
      if (input.type === 'reversed') pairs.push({ front: back, back: front });
    }
    if (pairs.length === 0) return [];
    const noteId = crypto.randomUUID();
    const today = toLocalDateKey(new Date());
    const base = Math.max(0, ...get().cards.map((c) => c.position ?? 0)) + 1;
    const created: Flashcard[] = pairs.map((p, i) => ({
      id: crypto.randomUUID(),
      noteId,
      deckId: input.deckId,
      front: p.front,
      back: p.back,
      ...(tags.length > 0 ? { tags } : {}),
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueDate: today,
      status: 'new' as const,
      lastReviewedAt: null,
      position: base + i,
    }));
    await db.transaction('rw', [db.flashcards, db.decks], async () => {
      await db.flashcards.bulkAdd(created);
      const deck = await db.decks.get(input.deckId);
      if (deck) await db.decks.update(deck.id, { cardIds: [...deck.cardIds, ...created.map((c) => c.id)] });
    });
    await refresh(set);
    return created.map((c) => c.id);
  },

  async setTags(ids, change) {
    const remove = new Set((change.remove ?? []).map((t) => t.toLowerCase()));
    await mutate(get, set, ids, (c) => {
      const kept = (c.tags ?? []).filter((t) => !remove.has(t.toLowerCase()));
      const tags = normaliseTags([...kept, ...(change.add ?? [])]);
      return { ...c, tags: tags.length > 0 ? tags : undefined };
    });
  },

  async moveCards(ids, deckId) {
    await db.transaction('rw', [db.flashcards, db.decks], async () => {
      const rows = (await db.flashcards.bulkGet(ids)).filter((c): c is Flashcard => !!c && c.deckId !== deckId);
      if (rows.length === 0) return;
      await db.flashcards.bulkPut(rows.map((c) => ({ ...c, deckId })));
      const moved = new Set(rows.map((c) => c.id));
      for (const deck of await db.decks.toArray()) {
        const without = deck.cardIds.filter((x) => !moved.has(x));
        const next = deck.id === deckId ? [...without, ...rows.map((c) => c.id)] : without;
        if (next.length !== deck.cardIds.length || deck.id === deckId) await db.decks.update(deck.id, { cardIds: next });
      }
    });
    await refresh(set);
  },

  async deleteCards(ids) {
    const gone = new Set(ids);
    await db.transaction('rw', [db.flashcards, db.decks], async () => {
      await db.flashcards.bulkDelete(ids);
      for (const deck of await db.decks.toArray()) {
        if (deck.cardIds.some((x) => gone.has(x))) {
          await db.decks.update(deck.id, { cardIds: deck.cardIds.filter((x) => !gone.has(x)) });
        }
      }
    });
    await refresh(set);
  },

  async resetProgress(ids) {
    const position = Math.max(0, ...get().cards.map((c) => c.position ?? 0)) + 1;
    const today = toLocalDateKey(new Date());
    await mutate(get, set, ids, (c) => {
      const next: Flashcard = {
        ...c, status: 'new', easeFactor: 2.5, intervalDays: 0, repetitions: 0, dueDate: today,
        lastReviewedAt: null, lapses: undefined, position,
      };
      delete next.lapses;
      delete next.leech;
      return next;
    });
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
  return cards.filter((c) => c.status !== 'new' && !isHidden(c, key) && isDue(c, key)).length;
}
