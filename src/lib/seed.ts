/**
 * Idempotent seed loader (spec Section 33).
 * Runs on first launch after setup; safe to run any number of times.
 * Uses put() (upsert by primary key) so re-seeding never duplicates,
 * and records a seed version in settings so future content updates
 * can add new rows without touching user data.
 */
import { db } from '@/db/database';
import { SEED_QUESTIONS } from '@/data/questions';
import { FLASHCARDS } from '@/data/flashcards';
import { REVISION_SHEETS } from '@/data/revisionSheets';
import { DIAGRAMS } from '@/data/diagrams';
import { CHAPTERS } from '@/data/syllabus';
import type { Deck, Subject } from '@/types/content';

export const SEED_VERSION = 1;

/** One deck per chapter, derived from the syllabus (structural, not content). */
function buildDecks(): Deck[] {
  return CHAPTERS.map((c) => ({
    id: `deck-${c.chapterId}`,
    name: c.chapterName,
    subject: c.subject as Subject,
    chapter: c.chapterName,
    description: `Flashcards for ${c.chapterName}`,
    cardIds: FLASHCARDS.filter((f) => f.deckId === `deck-${c.chapterId}`).map((f) => f.id),
    isDefault: true,
    createdAt: new Date().toISOString(),
  }));
}

export async function seedDatabase(): Promise<{ seeded: boolean; version: number }> {
  const settings = await db.settings.get('settings');
  const doneVersion = settings?.seedVersion ?? 0;
  if (doneVersion >= SEED_VERSION) return { seeded: false, version: doneVersion };

  await db.transaction(
    'rw',
    [db.questions, db.flashcards, db.decks, db.revisionSheets, db.diagrams, db.settings],
    async () => {
      await db.questions.bulkPut(SEED_QUESTIONS);
      await db.flashcards.bulkPut(FLASHCARDS);
      await db.decks.bulkPut(buildDecks());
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
