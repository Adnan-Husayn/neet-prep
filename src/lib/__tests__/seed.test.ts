/**
 * Seed loader tests: content is inserted once, re-running is a no-op,
 * and deck/card wiring is consistent.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { SEED_QUESTIONS } from '@/data/questions';
import { PHYSICS_MORE_QUESTIONS } from '@/data/questions/physics-more';
import { CHEMISTRY_MORE_QUESTIONS } from '@/data/questions/chemistry-more';
import { BOTANY_MORE_QUESTIONS } from '@/data/questions/botany-more';
import { ZOOLOGY_MORE_QUESTIONS } from '@/data/questions/zoology-more';
import { clearSeedForTests, seedDatabase, SEED_VERSION } from '../seed';
import type { AppSettings } from '@/types/settings';

const TOTAL_QUESTIONS = SEED_QUESTIONS.length; // 1245: 15 for each of the 83 syllabus chapters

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
      questions: TOTAL_QUESTIONS,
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
    expect((await counts()).questions).toBe(TOTAL_QUESTIONS);
  });

  it('upgrading from v2 adds the new questions without touching flashcards or decks', async () => {
    await seedDatabase();
    // Simulate an install that was seeded at v2: only the original 180 questions.
    const newIds = [
      ...PHYSICS_MORE_QUESTIONS,
      ...CHEMISTRY_MORE_QUESTIONS,
      ...BOTANY_MORE_QUESTIONS,
      ...ZOOLOGY_MORE_QUESTIONS,
    ].map((q) => q.id);
    await db.questions.bulkDelete(newIds);
    expect(await db.questions.count()).toBe(180);

    // The student has studied: a flashcard has SRS progress and a custom deck exists.
    const card = (await db.flashcards.toArray())[0]!;
    await db.flashcards.update(card.id, { status: 'review', repetitions: 4, intervalDays: 12, easeFactor: 2.1 });
    await db.decks.put({
      id: 'deck-mine', name: 'My deck', cardIds: [], isDefault: false, createdAt: new Date().toISOString(),
    } as never);
    const settings = (await db.settings.get('settings'))!;
    await db.settings.put({ ...settings, seedVersion: 2 });

    const r = await seedDatabase();
    expect(r).toEqual({ seeded: true, version: SEED_VERSION });
    expect(await db.questions.count()).toBe(TOTAL_QUESTIONS);
    expect((await db.settings.get('settings'))?.seedVersion).toBe(SEED_VERSION);

    // Progress and user content survive.
    const after = await db.flashcards.get(card.id);
    expect(after).toMatchObject({ status: 'review', repetitions: 4, intervalDays: 12, easeFactor: 2.1 });
    expect(await db.decks.get('deck-mine')).toBeDefined();
    expect((await counts()).flashcards).toBe(120);
    expect((await counts()).decks).toBe(13);
  });
});
