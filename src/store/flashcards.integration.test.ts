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

describe('notes, tags and bulk actions', () => {
  it('a basic note is one card; a reversed note two that share a noteId and tags', async () => {
    await seed([]);
    const one = await store().createNote({ deckId: 'd1', type: 'basic', front: 'Q', back: 'A', tags: ['x', 'X', ' y z '] });
    expect(one).toHaveLength(1);
    expect((await db.flashcards.get(one[0]!))!.tags).toEqual(['x', 'y_z']);

    const two = await store().createNote({ deckId: 'd1', type: 'reversed', front: 'Front', back: 'Back' });
    expect(two).toHaveLength(2);
    const [a, b] = (await db.flashcards.bulkGet(two)) as Flashcard[];
    expect(a!.noteId).toBe(b!.noteId);
    expect([a!.front, b!.front].sort()).toEqual(['Back', 'Front']);
    expect(a!.tags).toBeUndefined();
    expect((await db.decks.get('d1'))!.cardIds).toEqual(expect.arrayContaining([...one, ...two]));
  });

  it('a cloze note makes one card per deletion, hiding only that one, and shares the extra text', async () => {
    await seed([]);
    const ids = await store().createNote({
      deckId: 'd1', type: 'cloze', front: 'The {{c1::heart}} pumps {{c2::blood}} through {{c1::vessels}}.', back: 'Circulation',
    });
    expect(ids).toHaveLength(2);
    const cards = (await db.flashcards.bulkGet(ids)) as Flashcard[];
    const c1 = cards.find((c) => c.front === 'The [...] pumps blood through [...].')!;
    const c2 = cards.find((c) => c.front === 'The heart pumps [...] through vessels.')!;
    expect(c1.back).toBe('The heart pumps blood through vessels.\n\nCirculation');
    expect(c2.back).toContain('blood');
    expect(c1.noteId).toBe(c2.noteId);
  });

  it('refuses a cloze note without deletions and a basic note with an empty side', async () => {
    await seed([]);
    expect(await store().createNote({ deckId: 'd1', type: 'cloze', front: 'no deletion', back: '' })).toEqual([]);
    expect(await store().createNote({ deckId: 'd1', type: 'basic', front: 'Q', back: '  ' })).toEqual([]);
    expect(await db.flashcards.count()).toBe(0);
  });

  it('adds and removes tags on many cards at once', async () => {
    await seed([card('a', { tags: ['keep', 'old'] }), card('b')]);
    await store().setTags(['a', 'b'], { add: ['new'], remove: ['OLD'] });
    expect((await db.flashcards.get('a'))!.tags).toEqual(['keep', 'new']);
    expect((await db.flashcards.get('b'))!.tags).toEqual(['new']);
    await store().setTags(['a', 'b'], { remove: ['keep', 'new'] });
    expect('tags' in (await db.flashcards.get('a'))!).toBe(false);
  });

  it('edits text and tags together', async () => {
    await seed([card('a')]);
    await store().updateCard('a', { front: '  New front ', back: 'New back', tags: ['t1'] });
    expect(await db.flashcards.get('a')).toMatchObject({ front: 'New front', back: 'New back', tags: ['t1'] });
  });

  it('moves and deletes cards while keeping the decks’ card lists right', async () => {
    await seed([card('a'), card('b'), card('c')]);
    await db.decks.put({ ...deck, cardIds: ['a', 'b', 'c'] });
    await db.decks.put({ ...deck, id: 'd2', name: 'Two', cardIds: [] });
    await store().load();
    await store().moveCards(['a', 'b'], 'd2');
    expect((await db.flashcards.get('a'))!.deckId).toBe('d2');
    expect((await db.decks.get('d1'))!.cardIds).toEqual(['c']);
    expect((await db.decks.get('d2'))!.cardIds).toEqual(['a', 'b']);
    await store().deleteCards(['b', 'c']);
    expect(await db.flashcards.count()).toBe(1);
    expect((await db.decks.get('d1'))!.cardIds).toEqual([]);
    expect((await db.decks.get('d2'))!.cardIds).toEqual(['a']);
    expect(store().cards.map((c) => c.id)).toEqual(['a']);
  });

  it('forgetting a card turns it back into a new card', async () => {
    await seed([card('a', { status: 'review', intervalDays: 30, repetitions: 8, lapses: 3, leech: true, easeFactor: 1.8, dueDate: addDaysToKey(TODAY, 30) })]);
    await store().resetProgress(['a']);
    const c = (await db.flashcards.get('a'))!;
    expect(c).toMatchObject({ status: 'new', intervalDays: 0, repetitions: 0, easeFactor: 2.5, dueDate: TODAY });
    expect('lapses' in c).toBe(false);
    expect('leech' in c).toBe(false);
    expect((await store().queueFor()).newCards.map((x) => x.id)).toEqual(['a']);
  });
});

describe('study scopes and deck options', () => {
  const deckRow = (id: string, name: string, o: Partial<Deck> = {}): Deck => ({ ...deck, id, name, ...o });

  it('queues only the cards of a group of decks', async () => {
    await seed([card('a', { deckId: 'd1' }), card('b', { deckId: 'd2' }), card('c', { deckId: 'd3' })]);
    await db.decks.bulkPut([deckRow('d2', 'NEET::Bio'), deckRow('d3', 'Other')]);
    await db.decks.put({ ...deck, name: 'NEET' });
    await store().load();
    expect((await store().queueFor({ group: 'deck:NEET' })).newCards.map((c) => c.id)).toEqual(['a', 'b']);
    expect((await store().queueFor({ deckId: 'd3' })).newCards.map((c) => c.id)).toEqual(['c']);
    expect((await store().queueFor('d2')).newCards.map((c) => c.id)).toEqual(['b']); // a plain deck id still works
  });

  it('custom study can raise today’s limits', async () => {
    await seed([card('a'), card('b'), card('c')], { flashcardsNewPerDay: 1 });
    expect((await store().queueFor()).newCards).toHaveLength(1);
    await store().review('a', 'good');
    expect((await store().queueFor()).newCards).toHaveLength(0);
    expect((await store().queueFor({ extraNew: 5 })).newCards.map((c) => c.id)).toEqual(['b', 'c']);
  });

  it('study ahead brings in reviews due in the next days', async () => {
    await seed([card('soon', { status: 'review', intervalDays: 5, repetitions: 2, dueDate: addDaysToKey(TODAY, 2) }), card('later', { status: 'review', intervalDays: 9, repetitions: 2, dueDate: addDaysToKey(TODAY, 6) })]);
    expect((await store().queueFor()).reviews).toHaveLength(0);
    expect((await store().queueFor({ aheadDays: 3 })).reviews.map((c) => c.id)).toEqual(['soon']);
    expect((await store().queueFor({ aheadDays: 7 })).reviews).toHaveLength(2);
  });

  it('review forgotten cards finds the ones answered Again as reviews recently', async () => {
    const rev = (id: string) => card(id, { status: 'review', intervalDays: 10, repetitions: 3, dueDate: addDaysToKey(TODAY, 5) });
    await seed([rev('forgot'), rev('fine'), rev('hidden')]);
    await store().review('forgot', 'again');
    await store().review('fine', 'good');
    await store().review('hidden', 'again');
    await store().setSuspended(['hidden'], true);
    const q = await store().queueFor({ forgottenDays: 1 });
    expect(q.reviews.map((c) => c.id)).toEqual(['forgot']);
    expect(q.newCards).toEqual([]);
  });

  it('a deck with its own options uses its own daily limit and counts, and its own scheduler', async () => {
    await seed([card('a'), card('b'), card('c'), card('x', { deckId: 'd2' }), card('y', { deckId: 'd2' })], { flashcardsNewPerDay: 5 });
    await db.decks.put(deckRow('d2', 'Second'));
    await store().load();
    await store().setDeckOptions('d1', { newPerDay: 1, anki: { ...(await store().ankiOptions()), learnSteps: [5, 30] } });
    expect((await store().queueFor('d1')).newCards).toHaveLength(1);
    expect((await store().queueFor('d2')).newCards).toHaveLength(2); // still the global limit
    await store().review('a', 'good');
    expect((await store().queueFor('d1')).newCards).toHaveLength(0);
    expect((await store().queueFor('d2')).newCards).toHaveLength(2);
    // The deck's own learning steps applied: Good moved to the second step, 30 minutes.
    const a = (await db.flashcards.get('a'))!;
    expect(Math.round((a.dueAt! - Date.now()) / 60_000)).toBe(30);
    expect((await store().todayCounts('d1')).newDone).toBe(1);
    expect((await store().todayCounts('d2')).newDone).toBe(0);

    await store().setDeckOptions('d1', null);
    expect('options' in (await db.decks.get('d1'))!).toBe(false);
    expect((await store().queueFor('d1')).newCards.length).toBeGreaterThan(0);
  });
});
