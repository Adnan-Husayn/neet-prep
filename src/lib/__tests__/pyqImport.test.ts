import { describe, expect, it } from 'vitest';
import { pyqRowToQuestion, validatePyqImport } from '../pyqImport';

const goodRow = {
  id: 'pyq-2024-phy-001',
  exam: 'NEET-UG',
  year: 2024,
  subject: 'physics',
  unit: 'Laws of Motion',
  chapter: 'Laws of Motion',
  topic: 'Friction: static and kinetic',
  question: 'A block rests on a rough surface. What is the direction of friction?',
  options: ['Along motion', 'Opposite relative motion', 'Perpendicular', 'Along applied force'],
  correctAnswer: 1,
  explanation: 'Friction opposes relative motion.',
  difficulty: 'easy',
};

describe('validatePyqImport', () => {
  it('accepts a valid row', () => {
    const r = validatePyqImport([goodRow], new Set());
    expect(r.errors).toEqual([]);
    expect(r.valid).toHaveLength(1);
    expect(r.skippedSamples).toBe(0);
    expect(r.skippedDuplicates).toBe(0);
  });

  it('excludes sample rows without error', () => {
    const r = validatePyqImport([{ ...goodRow, sample: true }], new Set());
    expect(r.errors).toEqual([]);
    expect(r.valid).toHaveLength(0);
    expect(r.skippedSamples).toBe(1);
  });

  it('rejects a non-array payload', () => {
    const r = validatePyqImport({ not: 'an array' }, new Set());
    expect(r.valid).toHaveLength(0);
    expect(r.errors).toHaveLength(1);
  });

  it('reports row-level errors for bad rows', () => {
    const r = validatePyqImport(
      [
        goodRow,
        { ...goodRow, id: 'bad-1', options: ['only', 'two'] },
        { ...goodRow, id: 'bad-2', correctAnswer: 5 },
        { ...goodRow, id: 'bad-3', subject: 'astrology' },
        { ...goodRow, id: '' },
      ],
      new Set(),
    );
    expect(r.valid).toHaveLength(1);
    expect(r.errors).toHaveLength(4);
    expect(r.errors.map((e) => e.row)).toEqual([2, 3, 4, 5]);
    expect(r.errors.every((e) => e.id && e.message)).toBe(true);
  });

  it('skips duplicate ids (in-file and existing)', () => {
    const r = validatePyqImport(
      [goodRow, { ...goodRow }, { ...goodRow, id: 'pyq-old' }],
      new Set(['pyq-old']),
    );
    expect(r.valid).toHaveLength(1);
    expect(r.skippedDuplicates).toBe(2);
    expect(r.errors).toEqual([]);
  });
});

describe('pyqRowToQuestion', () => {
  it('marks the question as a PYQ with exam/year shown', () => {
    const r = validatePyqImport([goodRow], new Set());
    const q = pyqRowToQuestion(r.valid[0]!);
    expect(q.isPYQ).toBe(true);
    expect(q.source).toContain('NEET-UG');
    expect(q.source).toContain('2024');
    expect(q.year).toBe(2024);
  });
});
