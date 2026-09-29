/**
 * Integration tests for the syllabus store: computed statuses, content counts,
 * and manual overrides. Runs against fake IndexedDB.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { CHAPTERS } from '@/data/syllabus';
import { useSyllabus } from './syllabus';

async function reset() {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
  useSyllabus.setState({ loaded: false, chapters: [] });
}

beforeEach(reset);

describe('syllabus store', () => {
  it('loads every syllabus chapter, all not-started on empty data', async () => {
    await useSyllabus.getState().load();
    const { chapters } = useSyllabus.getState();
    expect(chapters).toHaveLength(CHAPTERS.length);
    expect(chapters.length).toBeGreaterThan(80);
    expect(chapters.every((c) => c.status === 'not-started')).toBe(true);
    expect(chapters.every((c) => c.overridden === false)).toBe(true);
  });

  it('computes status from attempts and exposes content counts', async () => {
    await db.questions.add({
      id: 'q-1', subject: 'physics', chapter: 'Laws of Motion', topic: 'Friction',
      difficulty: 'medium', question: 'q', options: ['a', 'b'], correctAnswer: 0,
      explanation: 'e', concept: 'c', source: 'Practice Question', isPYQ: false,
      createdAt: new Date().toISOString(),
    } as never);
    await db.attempts.bulkAdd(
      Array.from({ length: 25 }, (_, i) => ({
        id: `a-${i}`, questionId: 'q-1', selectedAnswer: 0,
        correct: i < 20, // 80% — but <30 attempts → revising, not strong
        timeSpentSec: 60, mode: 'practice', timestamp: new Date().toISOString(),
      })) as never[],
    );
    await useSyllabus.getState().load();
    const ch = useSyllabus.getState().chapters.find((c) => c.chapter.id === 'phy-laws-of-motion');
    expect(ch?.status).toBe('revising');
    expect(ch?.attempts).toBe(25);
    expect(ch?.counts.questions).toBe(1);
  });

  it('manual override wins, and clearing it restores the computed status', async () => {
    await useSyllabus.getState().load();
    await useSyllabus.getState().setOverride('phy-laws-of-motion', 'mastered');
    let ch = useSyllabus.getState().chapters.find((c) => c.chapter.id === 'phy-laws-of-motion');
    expect(ch?.status).toBe('mastered');
    expect(ch?.overridden).toBe(true);

    await useSyllabus.getState().setOverride('phy-laws-of-motion', null);
    ch = useSyllabus.getState().chapters.find((c) => c.chapter.id === 'phy-laws-of-motion');
    expect(ch?.status).toBe('not-started');
    expect(ch?.overridden).toBe(false);
  });
});
