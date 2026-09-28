import { describe, expect, it } from 'vitest';
import { computeChapterStatus } from '../chapterStatus';

const NOW = new Date('2026-09-28T10:00:00');
const RECENT = '2026-09-10T10:00:00.000Z';
const OLD = '2026-01-01T10:00:00.000Z';

describe('computeChapterStatus', () => {
  it('is not-started with zero attempts', () => {
    expect(computeChapterStatus({ attempts: 0, accuracy: 0, lastRevisedAt: null }, NOW)).toBe('not-started');
  });

  it('is learning below 60% accuracy', () => {
    expect(computeChapterStatus({ attempts: 25, accuracy: 0.55, lastRevisedAt: null }, NOW)).toBe('learning');
  });

  it('is learning with fewer than 20 attempts even at high accuracy', () => {
    expect(computeChapterStatus({ attempts: 12, accuracy: 0.85, lastRevisedAt: null }, NOW)).toBe('learning');
  });

  it('is revising at 60–80%', () => {
    expect(computeChapterStatus({ attempts: 25, accuracy: 0.7, lastRevisedAt: null }, NOW)).toBe('revising');
  });

  it('needs 30 attempts for strong', () => {
    expect(computeChapterStatus({ attempts: 29, accuracy: 0.85, lastRevisedAt: null }, NOW)).toBe('revising');
    expect(computeChapterStatus({ attempts: 30, accuracy: 0.85, lastRevisedAt: null }, NOW)).toBe('strong');
  });

  it('needs 50 attempts, 90% and a recent revision for mastered', () => {
    const base = { attempts: 60, accuracy: 0.93, lastRevisedAt: RECENT };
    expect(computeChapterStatus(base, NOW)).toBe('mastered');
    expect(computeChapterStatus({ ...base, lastRevisedAt: OLD }, NOW)).toBe('strong');
    expect(computeChapterStatus({ ...base, lastRevisedAt: null }, NOW)).toBe('strong');
    expect(computeChapterStatus({ ...base, attempts: 40 }, NOW)).toBe('strong');
    expect(computeChapterStatus({ ...base, accuracy: 0.88 }, NOW)).toBe('strong');
  });
});
