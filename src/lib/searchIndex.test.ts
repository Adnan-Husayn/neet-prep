/**
 * Phase 14: search-index integration tests. Runs against fake IndexedDB;
 * seeds one document per type with a unique keyword and verifies lookup,
 * grouping, routes, empty queries, and dirty-rebuild behaviour.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import {
  getSearchIndex,
  markSearchIndexDirty,
  searchAll,
  searchDocCount,
} from './searchIndex';
import { filterPaletteCommands } from './commands';

async function reset() {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}

const BASE_Q = {
  subject: 'physics' as const,
  unit: 'Mechanics',
  chapter: 'Laws of Motion',
  topic: 'Friction',
  options: ['a', 'b', 'c', 'd'] as [string, string, string, string],
  correctAnswer: 0 as const,
  difficulty: 'easy' as const,
  source: 'Practice Question',
};

beforeEach(async () => {
  await reset();
  markSearchIndexDirty();
});

async function seedOnePerType() {
  await db.questions.bulkAdd([
    {
      ...BASE_Q,
      id: 'q-zebrastripe',
      question: 'What is the zebrastripe coefficient of friction?',
      explanation: 'An explanation mentioning zebrastripe.',
      concept: 'Friction',
      isPYQ: false,
    },
    {
      ...BASE_Q,
      id: 'q-quasarmomentum',
      question: 'A quasar momentum problem about impulse.',
      explanation: 'Impulse equals change in momentum.',
      concept: 'Momentum',
      isPYQ: true,
      year: 2023,
      source: 'NEET 2023',
    },
  ]);
  await db.notes.add({
    id: 'n-wombat',
    title: 'Wombat revision notes',
    bodyMarkdown: 'Remember the wombat diagram.',
    tags: ['biology'],
    pinned: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  await db.decks.add({
    id: 'd1', name: 'Physics deck', description: '', cardIds: ['f1'],
    isDefault: true, createdAt: new Date().toISOString(),
  });
  await db.flashcards.add({
    id: 'f1', deckId: 'd1',
    front: 'Define the xylophone constant',
    back: 'It measures xylophone resonance.',
    easeFactor: 2.5, intervalDays: 0, repetitions: 0,
    dueDate: '2026-09-28', status: 'new', lastReviewedAt: null,
  });
  await db.diagrams.add({
    id: 'dg1', title: 'Yttrium circuit schematic',
    category: 'physics', labels: [], explanation: '', facts: [],
    linkedQuestionIds: [], svg: '<svg/>', isUserImport: false,
  });
  await db.mistakes.add({
    id: 'm1', questionId: 'q-zebrastripe',
    selectedAnswer: 1, correctAnswer: 0,
    category: null, note: 'I confused the velociraptor sign.',
    timestamp: new Date().toISOString(), source: 'practice',
    resolved: false, resolvedAt: null, correctStreak: 0,
    lastPracticedAt: new Date().toISOString(),
  });
  await db.revisionSheets.add({
    id: 'r1', subject: 'physics', chapter: 'Laws of Motion',
    title: 'Umbra quick sheet',
    sections: [{ heading: 'Facts', kind: 'facts', bullets: ['Umbra is the darkest part of a shadow.'] }],
    diagramIds: [],
  });
}

function groupOf(groups: Awaited<ReturnType<typeof searchAll>>, type: string) {
  return groups.find((g) => g.type === type);
}

describe('search index', () => {
  it('finds practice questions with the right group label and route', async () => {
    await seedOnePerType();
    const groups = await searchAll('zebrastripe');
    const g = groupOf(groups, 'question');
    expect(g?.label).toBe('Practice questions');
    expect(g?.items).toHaveLength(1);
    expect(g?.items.at(0)?.route).toBe('/practice?tab=bank');
    expect(g?.items.at(0)?.subject).toBe('physics');
  });

  it('separates PYQs from practice questions', async () => {
    await seedOnePerType();
    const groups = await searchAll('quasar momentum');
    const pyq = groupOf(groups, 'pyq');
    expect(pyq?.label).toBe('PYQs');
    expect(pyq?.items).toHaveLength(1);
    expect(pyq?.items.at(0)?.route).toBe('/pyq');
    expect(groupOf(groups, 'question')).toBeUndefined();
  });

  it('indexes static syllabus chapters with deep links', async () => {
    const groups = await searchAll('chemical kinetics');
    const g = groupOf(groups, 'chapter');
    expect(g?.items.length).toBeGreaterThan(0);
    expect(g?.items.at(0)?.route).toMatch(/^\/syllabus\//);
  });

  it('finds notes, flashcards, diagrams, mistakes and revision sheets', async () => {
    await seedOnePerType();
    const cases: Array<[string, string, string]> = [
      ['wombat', 'note', '/notes?note=n-wombat'],
      ['xylophone', 'flashcard', '/flashcards'],
      ['yttrium', 'diagram', '/diagrams'],
      ['velociraptor', 'mistake', '/mistakes'],
      ['umbra', 'revision', '/revision'],
    ];
    for (const [q, type, route] of cases) {
      const groups = await searchAll(q);
      const g = groupOf(groups, type);
      expect(g, `query "${q}" should hit ${type}`).toBeDefined();
      expect(g?.items.at(0)?.route).toBe(route);
    }
  });

  it('returns an empty array for blank queries', async () => {
    await seedOnePerType();
    expect(await searchAll('   ')).toEqual([]);
    expect(await searchAll('')).toEqual([]);
  });

  it('returns no groups when nothing matches', async () => {
    await seedOnePerType();
    expect(await searchAll('qqqzzz-no-such-thing')).toEqual([]);
  });

  it('rebuilds after markSearchIndexDirty picks up new content', async () => {
    await seedOnePerType();
    await getSearchIndex();
    await db.notes.add({
      id: 'n-late',
      title: 'Late-breaking tardigrade note',
      bodyMarkdown: 'Tardigrades are tough.',
      tags: [],
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    // Without invalidation the new note is invisible.
    expect(groupOf(await searchAll('tardigrade'), 'note')).toBeUndefined();
    markSearchIndexDirty();
    const g = groupOf(await searchAll('tardigrade'), 'note');
    expect(g?.items).toHaveLength(1);
  });

  it('counts every indexed document type', async () => {
    await seedOnePerType();
    const n = await searchDocCount();
    // 2 questions + chapters from the static syllabus + 1 each of
    // note/flashcard/diagram/mistake/revision.
    expect(n).toBeGreaterThan(2 + 6);
  });
});

describe('command filtering', () => {
  it('returns all commands on an empty query', () => {
    expect(filterPaletteCommands('').length).toBeGreaterThan(5);
  });

  it('matches on title and hint, case-insensitively', () => {
    const byTitle = filterPaletteCommands('FOCUS');
    expect(byTitle.map((c) => c.id)).toContain('focus');
    const byHint = filterPaletteCommands('pomodoro');
    expect(byHint.map((c) => c.id)).toContain('focus');
  });

  it('returns nothing for a nonsense query', () => {
    expect(filterPaletteCommands('qqqzzz-nope')).toEqual([]);
  });

  it('gives the new-note command a deep link that opens the editor', () => {
    const found = filterPaletteCommands('new note');
    expect(found.map((c) => c.route)).toContain('/notes?new=1');
  });
});
