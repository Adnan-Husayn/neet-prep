/**
 * Integration tests for the practice session store: session lifecycle,
 * attempt recording, mistake auto-creation/resolution, and the persisting
 * question actions. Runs against fake IndexedDB.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { usePractice } from './practice';
import type { Question } from '@/types/content';

function makeQ(id: string, chapter = 'Laws of Motion'): Question {
  return {
    id, subject: 'physics', unit: 'u', chapter, topic: 't', question: `q ${id}`,
    options: ['a', 'b', 'c', 'd'], correctAnswer: 1, explanation: 'e', concept: 'c',
    difficulty: 'medium', source: 'Practice Question', isPYQ: false,
  };
}

async function reset() {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
  usePractice.setState({
    phase: 'idle', config: null, questions: [], index: 0, selected: [],
    submitted: [], timeSpent: [], timeLeft: null, bookmarkedIds: new Set(),
    summary: null, emptyReason: null,
  });
  await db.questions.bulkAdd([makeQ('q1'), makeQ('q2'), makeQ('q3')]);
  await db.decks.add({
    id: 'deck1', name: 'Test Deck', description: 'd', cardIds: [], isDefault: true, createdAt: new Date().toISOString(),
  });
}

beforeEach(reset);

describe('practice session lifecycle', () => {
  it('starts a practice session and records attempts on submit', async () => {
    const st = usePractice.getState();
    const res = await st.startCustom({ count: 2, immediateFeedback: true, perQuestionSec: null });
    expect(res.ok).toBe(true);
    expect(usePractice.getState().phase).toBe('playing');
    expect(usePractice.getState().questions).toHaveLength(2);

    const q = usePractice.getState().questions[0] as Question;
    usePractice.getState().selectOption(q.correctAnswer);
    await usePractice.getState().submitCurrent();

    const attempts = await db.attempts.toArray();
    expect(attempts).toHaveLength(1);
    const a0 = attempts[0] as NonNullable<(typeof attempts)[number]>;
    expect(a0.questionId).toBe(q.id);
    expect(a0.correct).toBe(true);
    expect(a0.mode).toBe('custom');
    expect(typeof a0.timeSpentSec).toBe('number');
    expect(usePractice.getState().submitted[0]).toBe(true);
  });

  it('creates an unresolved mistake on a wrong answer', async () => {
    await usePractice.getState().startCustom({ count: 1, immediateFeedback: true, perQuestionSec: null });
    const q = usePractice.getState().questions[0] as Question;
    usePractice.getState().selectOption((q.correctAnswer + 1) % 4);
    await usePractice.getState().submitCurrent();

    const mistakes = await db.mistakes.toArray();
    expect(mistakes).toHaveLength(1);
    const m0 = mistakes[0] as NonNullable<(typeof mistakes)[number]>;
    expect(m0.questionId).toBe(q.id);
    expect(m0.resolved).toBe(false);
  });

  it('exam mode records attempts only at finish', async () => {
    await usePractice.getState().startCustom({ count: 2, immediateFeedback: false, perQuestionSec: null });
    usePractice.getState().selectOption(0);
    usePractice.getState().next();
    usePractice.getState().selectOption(1);
    expect(await db.attempts.count()).toBe(0);
    await usePractice.getState().finishSession();
    expect(usePractice.getState().phase).toBe('results');
    expect(await db.attempts.count()).toBe(2);
    const summary = usePractice.getState().summary;
    expect(summary?.grade.total).toBe(2);
  });

  it('returns a reason when a mode pool is empty', async () => {
    const res = await usePractice.getState().startMode('bookmarked');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason.toLowerCase()).toContain('bookmark');
  });
});

describe('persisting question actions', () => {
  it('toggles bookmarks in IndexedDB', async () => {
    const added = await usePractice.getState().toggleBookmark('q1');
    expect(added).toBe(true);
    expect(await db.bookmarks.count()).toBe(1);
    const removed = await usePractice.getState().toggleBookmark('q1');
    expect(removed).toBe(false);
    expect(await db.bookmarks.count()).toBe(0);
  });

  it('saves notes linked to the question', async () => {
    await usePractice.getState().saveNote('q1', 'My title', 'My body');
    const notes = await db.notes.toArray();
    expect(notes).toHaveLength(1);
    const n0 = notes[0] as NonNullable<(typeof notes)[number]>;
    expect(n0.questionId).toBe('q1');
    expect(n0.chapter).toBe('Laws of Motion');
  });

  it('creates flashcards in the chosen deck and updates cardIds', async () => {
    await usePractice.getState().createFlashcard('q1', 'deck1', 'front', 'back');
    const cards = await db.flashcards.toArray();
    expect(cards).toHaveLength(1);
    const c0 = cards[0] as NonNullable<(typeof cards)[number]>;
    expect(c0.deckId).toBe('deck1');
    expect(c0.status).toBe('new');
    const deck = await db.decks.get('deck1');
    expect(deck?.cardIds).toHaveLength(1);
  });

  it('tags a mistake with category and note', async () => {
    await usePractice.getState().tagMistake('q2', 'silly', 'rushed it');
    const mistakes = await db.mistakes.toArray();
    expect(mistakes).toHaveLength(1);
    const m1 = mistakes[0] as NonNullable<(typeof mistakes)[number]>;
    expect(m1.category).toBe('silly');
    expect(m1.note).toBe('rushed it');
  });
});

describe('out-of-syllabus exclusion (NMC 2024)', () => {
  it('excludes removed chapters/topics from practice pools unless opted in', async () => {
    await db.questions.bulkAdd([
      { ...makeQ('out-ch'), subject: 'botany', chapter: 'Digestion and Absorption' },
      { ...makeQ('out-topic', 'Current Electricity'), topic: 'Potentiometer' },
    ]);
    const start = () => usePractice.getState().startCustom({ count: 10, immediateFeedback: true, perQuestionSec: null });
    const ids = () => usePractice.getState().questions.map((q) => q.id);

    // Default: excluded.
    const res = await start();
    expect(res.ok).toBe(true);
    expect(ids()).not.toContain('out-ch');
    expect(ids()).not.toContain('out-topic');
    expect(ids()).toHaveLength(3); // only the three in-syllabus seeds

    // Opt in via Settings: included.
    await db.settings.put({
      id: 'settings',
      includeOutOfSyllabus: true,
      updatedAt: new Date().toISOString(),
    } as never);
    const res2 = await start();
    expect(res2.ok).toBe(true);
    expect(ids()).toContain('out-ch');
    expect(ids()).toContain('out-topic');
  });
});
