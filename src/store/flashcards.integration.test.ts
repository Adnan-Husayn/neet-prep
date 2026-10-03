/**
 * Integration tests for the flashcard store: Anki-style answers, the review
 * log, daily limits, undo, suspend / bury, sibling burying and leeches.
 * Runs against fake IndexedDB.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { defaultSettings } from '@/lib/onboarding';
import { addDaysToKey, toLocalDateKey } from '@/lib/time';
import type { Deck, Flashcard } from '@/types/content';
import { useFlashcards } from './flashcards';

const TODAY = toLocalDateKey(new Date());

function card(id: string, o: Partial<Flashcard> = {}): Flashcard {
  return {
    id, deckId: 'd1', front: `front ${id}`, back: `back ${id}`, easeFactor: 2.5, intervalDays: 0,
    repetitions: 0, dueDate: TODAY, status: 'new', lastReviewedAt: null, ...o,
  };
}
const deck: Deck = { id: 'd1', name: 'Deck', description: '', cardIds: [], isDefault: false, createdAt: new Date().toISOString() };
const store = () => useFlashcards.getState();

async function seed(cards: Flashcard[], settings: Partial<ReturnType<typeof defaultSettings>> = {}) {
  await Promise.all([db.flashcards.clear(), db.reviewLog.clear(), db.decks.clear(), db.settings.clear(), db.dailyStats.clear()]);
  await db.decks.put(deck);
  await db.flashcards.bulkPut(cards);
  await db.settings.put({ ...defaultSettings(), ...settings });
  await store().load();
}

beforeEach(() => seed([]));

describe('answering cards', () => {
  it('writes the answer to the review log and the daily stats, and moves a new card into learning', async () => {
    await seed([card('a')]);
    const token = await store().review('a', 'good', 4200);
    expect(token).not.toBeNull();
    const after = await db.flashcards.get('a');
    expect(after).toMatchObject({ status: 'learning', step: 1 });
    expect(after!.dueAt).toBeGreaterThan(Date.now());
    const log = await db.reviewLog.toArray();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ cardId: 'a', rating: 'good', kind: 'new', day: TODAY, durationMs: 4200 });
    expect((await db.dailyStats.get(TODAY))?.flashcardsReviewed).toBe(1);
    // The in-memory list is patched without a full reload.
    expect(store().cards.find((c) => c.id === 'a')?.status).toBe('learning');
  });

  it('caps the recorded duration at 60 seconds', async () => {
    await seed([card('a')]);
    await store().review('a', 'again', 5 * 60_000);
    expect((await db.reviewLog.toArray())[0]!.durationMs).toBe(60_000);
  });

  it('graduating clears the minute-level fields from the stored card', async () => {
    await seed([card('a', { status: 'learning', step: 1, dueAt: Date.now() - 1000 })]);
    await store().review('a', 'good');
    const after = (await db.flashcards.get('a'))!;
    expect(after.status).toBe('review');
    expect('dueAt' in after).toBe(false);
    expect('step' in after).toBe(false);
  });
});

describe('daily limits', () => {
  it('count what was already done today, so a new session cannot exceed them', async () => {
    await seed([card('a'), card('b'), card('c'), card('d')], { flashcardsNewPerDay: 2 });
    expect((await store().queueFor()).newCards).toHaveLength(2);
    await store().review('a', 'good');
    await store().review('b', 'good');
    expect((await store().todayCounts()).newDone).toBe(2);
    expect((await store().queueFor()).newCards).toHaveLength(0);
    // Answering the same new card again (learning step) does not use up more of the limit.
    await store().review('a', 'good');
    expect((await store().todayCounts()).newDone).toBe(2);
  });

  it('limit reviews per day too, counting only review-state answers', async () => {
    const due = (id: string) => card(id, { status: 'review', intervalDays: 5, repetitions: 3, dueDate: addDaysToKey(TODAY, -1) });
    await seed([due('r1'), due('r2'), due('r3')], { flashcardsMaxReviews: 2 });
    expect((await store().queueFor()).reviews).toHaveLength(2);
    await store().review('r1', 'good');
    expect((await store().queueFor()).reviews).toHaveLength(1);
    await store().review('r2', 'good');
    expect((await store().queueFor()).reviews).toHaveLength(0);
  });
});

describe('undo', () => {
  it('restores the card, removes the log entry and takes back the stats', async () => {
    await seed([card('a')]);
    const before = (await db.flashcards.get('a'))!;
    const token = (await store().review('a', 'easy'))!;
    expect((await db.flashcards.get('a'))!.status).toBe('review');
    const restored = await store().undo(token);
    expect(restored).toEqual(before);
    expect(await db.flashcards.get('a')).toEqual(before);
    expect(await db.reviewLog.count()).toBe(0);
    expect((await db.dailyStats.get(TODAY))?.flashcardsReviewed).toBe(0);
    expect((await store().todayCounts()).newDone).toBe(0);
    expect(store().cards.find((c) => c.id === 'a')).toEqual(before);
  });

  it('also un-buries siblings that the answer buried', async () => {
    await seed([card('a', { noteId: 'n1' }), card('b', { noteId: 'n1' })]);
    const token = (await store().review('a', 'good'))!;
    expect((await db.flashcards.get('b'))!.buriedUntil).toBe(addDaysToKey(TODAY, 1));
    await store().undo(token);
    expect('buriedUntil' in (await db.flashcards.get('b'))!).toBe(false);
  });
});

describe('suspend, bury, flag and mark', () => {
  it('suspended and buried cards leave the queue; unsuspending brings them back', async () => {
    await seed([card('a'), card('b'), card('c')]);
    await store().setSuspended(['a'], true);
    await store().bury(['b']);
    expect((await store().queueFor()).newCards.map((c) => c.id)).toEqual(['c']);
    await store().setSuspended(['a'], false);
    expect((await store().queueFor()).newCards.map((c) => c.id)).toEqual(['a', 'c']);
    expect('suspended' in (await db.flashcards.get('a'))!).toBe(false);
    expect((await db.flashcards.get('b'))!.buriedUntil).toBe(addDaysToKey(TODAY, 1));
  });

  it('a card buried until a past date is back again', async () => {
    await seed([card('a', { buriedUntil: addDaysToKey(TODAY, -1) })]);
    expect((await store().queueFor()).newCards).toHaveLength(1);
  });

  it('burying a note buries all its cards', async () => {
    await seed([card('a', { noteId: 'n1' }), card('b', { noteId: 'n1' }), card('c', { noteId: 'n2' })]);
    await store().bury(['a'], true);
    expect((await store().queueFor()).newCards.map((c) => c.id)).toEqual(['c']);
  });

  it('flags and marks persist and clear', async () => {
    await seed([card('a')]);
    await store().setFlag(['a'], 3);
    await store().setMarked(['a'], true);
    expect(await db.flashcards.get('a')).toMatchObject({ flag: 3, marked: true });
    await store().setFlag(['a'], 0);
    await store().setMarked(['a'], false);
    const c = (await db.flashcards.get('a'))!;
    expect('flag' in c).toBe(false);
    expect('marked' in c).toBe(false);
  });
});

describe('siblings and leeches', () => {
  it('answering a card buries new and review siblings, but not learning ones', async () => {
    await seed([
      card('a', { noteId: 'n' }),
      card('new-sib', { noteId: 'n' }),
      card('rev-sib', { noteId: 'n', status: 'review', intervalDays: 4, repetitions: 2, dueDate: TODAY }),
      card('learn-sib', { noteId: 'n', status: 'learning', step: 0, dueAt: Date.now() + 60_000 }),
      card('other', { noteId: 'x' }),
    ]);
    await store().review('a', 'good');
    const tomorrow = addDaysToKey(TODAY, 1);
    expect((await db.flashcards.get('new-sib'))!.buriedUntil).toBe(tomorrow);
    expect((await db.flashcards.get('rev-sib'))!.buriedUntil).toBe(tomorrow);
    expect((await db.flashcards.get('learn-sib'))!.buriedUntil).toBeUndefined();
    expect((await db.flashcards.get('other'))!.buriedUntil).toBeUndefined();
  });

  it('respects the bury options', async () => {
    await seed([card('a', { noteId: 'n' }), card('b', { noteId: 'n' })]);
    await db.settings.update('settings', { ankiOptions: { ...(await store().ankiOptions()), buryNewSiblings: false } });
    await store().review('a', 'good');
    expect((await db.flashcards.get('b'))!.buriedUntil).toBeUndefined();
  });

  it('flags the 8th lapse as a leech and suspends it only when asked to', async () => {
    const lapsing = (id: string) => card(id, { status: 'review', intervalDays: 10, repetitions: 5, lapses: 7, dueDate: TODAY });
    await seed([lapsing('l1'), lapsing('l2')]);
    await store().review('l1', 'again');
    expect(await db.flashcards.get('l1')).toMatchObject({ leech: true, lapses: 8 });
    expect((await db.flashcards.get('l1'))!.suspended).toBeUndefined();

    await db.settings.update('settings', { ankiOptions: { ...(await store().ankiOptions()), leechAction: 'suspend' } });
    await store().review('l2', 'again');
    expect(await db.flashcards.get('l2')).toMatchObject({ leech: true, suspended: true });
  });
});
