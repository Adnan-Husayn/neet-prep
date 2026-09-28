import { describe, expect, it } from 'vitest';
import { NEET_PATTERN } from '../examPattern';
import { accuracyPct, scoreItems, trendArrow } from '../scoring';

describe('mock scoring (+4 / −1 / 0)', () => {
  it('scores the spec example: 158 correct, 22 incorrect → 610 / 720', () => {
    const items = [
      ...Array.from({ length: 158 }, () => ({ correct: true, attempted: true })),
      ...Array.from({ length: 22 }, () => ({ correct: false, attempted: true })),
    ];
    const s = scoreItems(items);
    expect(s.score).toBe(158 * 4 - 22);
    expect(s.score).toBe(610);
    expect(s.maxScore).toBe(720);
    expect(s.correct).toBe(158);
    expect(s.incorrect).toBe(22);
    expect(s.unattempted).toBe(0);
    expect(s.accuracy).toBeCloseTo(158 / 180, 5);
  });

  it('unattempted questions score 0 and do not affect accuracy', () => {
    const s = scoreItems([
      { correct: true, attempted: true },
      { correct: false, attempted: true },
      { correct: false, attempted: false },
    ]);
    expect(s.score).toBe(4 - 1);
    expect(s.unattempted).toBe(1);
    expect(s.accuracy).toBe(0.5);
  });

  it('handles an empty submission', () => {
    const s = scoreItems([]);
    expect(s.score).toBe(0);
    expect(s.accuracy).toBe(0);
  });

  it('uses the official pattern marks by default', () => {
    expect(NEET_PATTERN.marksCorrect).toBe(4);
    expect(NEET_PATTERN.marksIncorrect).toBe(-1);
    expect(NEET_PATTERN.totalQuestions).toBe(180);
    expect(NEET_PATTERN.maxMarks).toBe(720);
  });
});

describe('accuracyPct', () => {
  it('returns 0 with no attempts', () => {
    expect(accuracyPct(0, 0)).toBe(0);
  });
  it('rounds to 1 decimal', () => {
    expect(accuracyPct(2, 3)).toBe(66.7);
  });
});

describe('trendArrow', () => {
  it('needs a ±2pt move to flip', () => {
    expect(trendArrow(72, 70)).toBe('up');
    expect(trendArrow(68, 70)).toBe('down');
    expect(trendArrow(71, 70)).toBe('flat');
    expect(trendArrow(70, 70)).toBe('flat');
  });
});
