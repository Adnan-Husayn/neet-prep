/**
 * Idempotent seed loader (spec Section 33).
 * Runs on first launch after setup; safe to run any number of times.
 * Uses put() (upsert by primary key) so re-seeding never duplicates,
 * and records a seed version in settings so future content updates
 * can add new rows without touching user data.
 */
import { db } from '@/db/database';
import { CHAPTERS } from '@/data/syllabus';
import type { Deck, Flashcard, Subject } from '@/types/content';

/**
 * Seed content version. Bumping it re-runs `seedDatabase` on existing installs.
 *   1–2: the original content (questions, flashcards, decks, sheets, diagrams)
 *   3:   questions for the remaining syllabus chapters. Upgrading from 2 only
 *        adds questions: flashcards and decks are NOT re-put, because that
 *        would reset a student's spaced-repetition progress.
 *   4+:  flashcard batches for the other chapters (src/data/flashcardBatches).
 *        Upgrading adds only the batches newer than the install's version, and
 *        only cards/decks that are missing.
 */
export const SEED_VERSION = 8;
/** First seed version that already contains the flashcards, decks, sheets and diagrams. */
const CONTENT_SEEDED_VERSION = 2;

/**
 * One deck per chapter that has flashcards, derived from the syllabus. Chapters
 * without cards get no deck, so the deck list isn't full of empty decks.
 */
function buildDecks(flashcards: Flashcard[]): Deck[] {
  const chaptersWithCards = new Set(flashcards.map((f) => f.deckId));
  return CHAPTERS.filter((c) => chaptersWithCards.has(`deck-${c.chapterId}`)).map((c) => ({
    id: `deck-${c.chapterId}`,
    name: c.chapterName,
    subject: c.subject as Subject,
    chapter: c.chapterName,
    description: `Flashcards for ${c.chapterName}`,
    cardIds: flashcards.filter((f) => f.deckId === `deck-${c.chapterId}`).map((f) => f.id),
    isDefault: true,
    createdAt: new Date().toISOString(),
  }));
}

/**
 * Add flashcards (and their decks) that are not there yet. Existing cards and
 * decks are never overwritten, so a student's progress and edits survive.
 */
async function addFlashcards(cards: Flashcard[]): Promise<void> {
  if (cards.length === 0) return;
  const have = new Set(await db.flashcards.where('id').anyOf(cards.map((c) => c.id)).primaryKeys());
  const fresh = cards.filter((c) => !have.has(c.id));
  await db.flashcards.bulkAdd(fresh);
  for (const deck of buildDecks(fresh)) {
    const existing = await db.decks.get(deck.id);
    if (!existing) await db.decks.add(deck);
    else await db.decks.update(deck.id, { cardIds: [...new Set([...existing.cardIds, ...deck.cardIds])] });
  }
}

export async function seedDatabase(): Promise<{ seeded: boolean; version: number }> {
  const settings = await db.settings.get('settings');
  const doneVersion = settings?.seedVersion ?? 0;
  if (doneVersion >= SEED_VERSION) return { seeded: false, version: doneVersion };

  // Upgrade of an install that already has the original content: add the new
  // questions only, leaving all user-visible progress and content untouched.
  if (doneVersion >= CONTENT_SEEDED_VERSION && settings) {
    const [{ SEED_QUESTIONS }, { FLASHCARD_BATCHES }] = await Promise.all([
      import('@/data/questions'),
      import('@/data/flashcardBatches'),
    ]);
    const newCards = FLASHCARD_BATCHES.filter((b) => b.version > doneVersion).flatMap((b) => b.cards);
    await db.transaction('rw', [db.questions, db.flashcards, db.decks, db.settings], async () => {
      await db.questions.bulkPut(SEED_QUESTIONS);
      await addFlashcards(newCards);
      await db.settings.put({ ...settings, seedVersion: SEED_VERSION, updatedAt: new Date().toISOString() });
    });
    return { seeded: true, version: SEED_VERSION };
  }

  // Seed content is lazy-loaded (dynamic import) so it ships in its own
  // chunk instead of being bundled into the main app chunk. It only loads
  // on first launch when seeding actually runs.
  const [{ SEED_QUESTIONS }, { FLASHCARDS }, { FLASHCARD_BATCHES }, { REVISION_SHEETS }, { DIAGRAMS }] = await Promise.all([
    import('@/data/questions'),
    import('@/data/flashcards'),
    import('@/data/flashcardBatches'),
    import('@/data/revisionSheets'),
    import('@/data/diagrams'),
  ]);

  await db.transaction(
    'rw',
    [db.questions, db.flashcards, db.decks, db.revisionSheets, db.diagrams, db.settings],
    async () => {
      await db.questions.bulkPut(SEED_QUESTIONS);
      const allCards = [...FLASHCARDS, ...FLASHCARD_BATCHES.flatMap((b) => b.cards)];
      await db.flashcards.bulkPut(allCards);
      await db.decks.bulkPut(buildDecks(allCards));
      await db.revisionSheets.bulkPut(REVISION_SHEETS);
      await db.diagrams.bulkPut(DIAGRAMS);
      const current = await db.settings.get('settings');
      if (current) {
        await db.settings.put({ ...current, seedVersion: SEED_VERSION, updatedAt: new Date().toISOString() });
      }
    },
  );

  return { seeded: true, version: SEED_VERSION };
}

/** For tests: wipe seed tables and reset the seed marker. */
export async function clearSeedForTests(): Promise<void> {
  await db.transaction(
    'rw',
    [db.questions, db.flashcards, db.decks, db.revisionSheets, db.diagrams, db.settings],
    async () => {
      await db.questions.clear();
      await db.flashcards.clear();
      await db.decks.clear();
      await db.revisionSheets.clear();
      await db.diagrams.clear();
      const current = await db.settings.get('settings');
      if (current) {
        const { seedVersion: _removed, ...rest } = current;
        await db.settings.put({ ...rest, updatedAt: new Date().toISOString() });
      }
    },
  );
}
