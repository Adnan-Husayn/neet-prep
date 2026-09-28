/**
 * PYQ vault import round-trip: validate → convert → persist → stats.
 * Uses obviously-fake placeholder rows, never anything resembling an
 * official exam question.
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/database';
import { pyqRowToQuestion, validatePyqImport } from '@/lib/pyqImport';
import { computePyqStats } from '@/lib/pyqAnalytics';

const ROWS = [
  {
    id: 'pyq-test-1', exam: 'NEET-UG', year: 2024, subject: 'physics', unit: 'Unit A',
    chapter: 'Chapter A', topic: 'Topic A', question: 'Placeholder question one?',
    options: ['opt a', 'opt b', 'opt c', 'opt d'], correctAnswer: 1,
    explanation: 'Placeholder explanation.', difficulty: 'medium',
  },
  { id: 'pyq-sample-1', sample: true, question: 'format example' },
  {
    id: 'pyq-bad-1', exam: 'NEET-UG', year: 2024, subject: 'physics', unit: 'Unit A',
    chapter: 'Chapter A', topic: 'Topic A', question: 'Bad row — wrong correctAnswer',
    options: ['a', 'b', 'c', 'd'], correctAnswer: 7, explanation: 'x', difficulty: 'easy',
  },
];

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
});

describe('PYQ import round-trip', () => {
  it('validates, skips samples, reports row errors, and persists valid rows', async () => {
    const result = validatePyqImport(ROWS, new Set());
    expect(result.valid).toHaveLength(1);
    expect(result.skippedSamples).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.row).toBe(3);

    await db.questions.bulkPut(result.valid.map(pyqRowToQuestion));
    const stored = await db.questions.filter((q) => q.isPYQ).toArray();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.source).toBe('NEET-UG 2024');
    expect(stored[0]?.year).toBe(2024);
  });

  it('skips duplicate ids on re-import', async () => {
    const first = validatePyqImport([ROWS[0]], new Set());
    await db.questions.bulkPut(first.valid.map(pyqRowToQuestion));
    const existing = new Set((await db.questions.filter((q) => q.isPYQ).primaryKeys()).map(String));
    const second = validatePyqImport([ROWS[0]], existing);
    expect(second.valid).toHaveLength(0);
    expect(second.skippedDuplicates).toBe(1);
    expect(await db.questions.filter((q) => q.isPYQ).count()).toBe(1);
  });

  it('imported rows flow into vault stats', async () => {
    const result = validatePyqImport([ROWS[0]], new Set());
    await db.questions.bulkPut(result.valid.map(pyqRowToQuestion));
    const qs = await db.questions.filter((q) => q.isPYQ).toArray();
    const stats = computePyqStats(qs, []);
    expect(stats.chapterFrequency[0]?.chapter).toBe('Chapter A');
    expect(stats.solved).toBe(0);
  });
});
