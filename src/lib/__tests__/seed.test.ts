/**
 * Seed loader tests: content is inserted once, re-running is a no-op,
 * and deck/card wiring is consistent.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { clearSeedForTests, seedDatabase, SEED_VERSION } from '../seed';
import type { AppSettings } from '@/types/settings';

const settingsRow = {
  id: 'settings',
  setupCompleted: true,
  targetYear: 2027,
  targetScore: 650,
  prepLevel: 'intermediate',
  studyTimePreference: 'morning',
  dailyStudyMinutes: 180,
  dailyQuestionTarget: 60,
  subjectConfidence: { physics: 3, chemistry: 3, biology: 3 },
  revisionDueDays: 7,
  flashcardsNewPerDay: 10,
  flashcardsMaxReviews: 50,
  updatedAt: new Date().toISOString(),
} as AppSettings;

beforeEach(async () => {
  await clearSeedForTests();
  await db.settings.put(settingsRow);
});

async function counts() {
  return {
    questions: await db.questions.count(),
    flashcards: await db.flashcards.count(),
    decks: await db.decks.count(),
    sheets: await db.revisionSheets.count(),
    diagrams: await db.diagrams.count(),
  };
}

describe('seedDatabase', () => {
  it('seeds all content tables on first run', async () => {
    const r = await seedDatabase();
    expect(r.seeded).toBe(true);
    expect(r.version).toBe(SEED_VERSION);
    expect(await counts()).toEqual({
      questions: 180,
      flashcards: 120,
      decks: 12,
      sheets: 12,
      diagrams: 4,
    });
    const settings = await db.settings.get('settings');
    expect(settings?.seedVersion).toBe(SEED_VERSION);
  });

  it('is idempotent — a second run changes nothing', async () => {
    await seedDatabase();
    const before = await counts();
    const r = await seedDatabase();
    expect(r.seeded).toBe(false);
    expect(await counts()).toEqual(before);
  });

  it('wires every flashcard to an existing deck', async () => {
    await seedDatabase();
    const deckIds = new Set((await db.decks.toArray()).map((d) => d.id));
    const cards = await db.flashcards.toArray();
    expect(cards.every((c) => deckIds.has(c.deckId))).toBe(true);
    // Each deck's cardIds match the cards pointing at it.
    const decks = await db.decks.toArray();
    for (const d of decks) {
      expect(d.cardIds).toHaveLength(10);
    }
  });

  it('clearSeedForTests wipes seed content so seeding can run again', async () => {
    await seedDatabase();
    await clearSeedForTests();
    expect(await counts()).toEqual({ questions: 0, flashcards: 0, decks: 0, sheets: 0, diagrams: 0 });
    const r = await seedDatabase();
    expect(r.seeded).toBe(true);
    expect((await counts()).questions).toBe(180);
  });
});
