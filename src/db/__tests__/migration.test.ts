/**
 * Migration test: an existing Phase 2 (v1) database upgrades to the Phase 3
 * (v2) schema without losing auth/settings data.
 */
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { NeetPrepDatabase } from '../database';

/** Simulates the Phase 2 app: v1 schema only. */
class V1Database extends Dexie {
  constructor() {
    super('neet-prep');
    this.version(1).stores({ auth: 'id', settings: 'id' });
  }
}

afterEach(async () => {
  await Dexie.delete('neet-prep');
});

describe('v1 -> v2 migration', () => {
  it('preserves auth + settings rows and exposes the new tables', async () => {
    // 1. Seed a v1 database the way Phase 2 left it.
    const v1 = new V1Database();
    await v1.table('auth').put({
      id: 'local',
      username: 'abdulrehman',
      displayName: 'Abdul',
      passwordSalt: 'salt',
      passwordHash: 'hash',
      sessionToken: 'token',
      passwordChangedAt: '2026-01-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    await v1.table('settings').put({ id: 'settings', setupCompleted: true });
    v1.close();

    // 2. Open with the current schema — Dexie upgrades v1 -> v2.
    const db = new NeetPrepDatabase();
    await db.open();

    // 3. Phase 2 data survives.
    const auth = await db.auth.get('local');
    expect(auth?.username).toBe('abdulrehman');
    expect(auth?.sessionToken).toBe('token');
    const settings = await db.settings.get('settings');
    expect(settings?.setupCompleted).toBe(true);

    // 4. New v2 tables are usable (indexed queries work, empty to start).
    expect(await db.questions.count()).toBe(0);
    expect(await db.flashcards.count()).toBe(0);
    await db.questions.put({
      id: 'probe-1',
      subject: 'physics',
      unit: 'u',
      chapter: 'c',
      topic: 't',
      question: 'q?',
      options: ['a', 'b', 'c', 'd'],
      correctAnswer: 0,
      explanation: 'e',
      difficulty: 'easy',
      source: 'Practice Question',
      isPYQ: false,
    });
    expect(await db.questions.where('subject').equals('physics').count()).toBe(1);
    db.close();
  });
});
