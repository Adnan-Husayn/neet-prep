import { describe, expect, it } from 'vitest';
import { detectWeakTopics } from '../weakTopics';
import type { Attempt } from '@/types/activity';

function attempt(
  overrides: Partial<Attempt> & { topic: string; chapter: string; subject: string },
): Attempt & { topic: string; chapter: string; subject: string } {
  return {
    id: Math.random().toString(36).slice(2),
    questionId: 'q1',
    selectedAnswer: 0,
    correct: true,
    timeSpentSec: 60,
    mode: 'practice',
    timestamp: new Date('2026-09-20T10:00:00').toISOString(),
    ...overrides,
  };
}

describe('detectWeakTopics', () => {
  it('ignores topics with fewer than 10 attempts', () => {
    const attempts = Array.from({ length: 9 }, () =>
      attempt({ topic: 'Friction', chapter: 'Laws of Motion', subject: 'physics', correct: false }),
    );
    expect(detectWeakTopics(attempts, new Map())).toEqual([]);
  });

  it('flags weighted accuracy below 65%', () => {
    const attempts = [
      ...Array.from({ length: 6 }, () =>
        attempt({ topic: 'Friction', chapter: 'Laws of Motion', subject: 'physics', correct: true }),
      ),
      ...Array.from({ length: 6 }, () =>
        attempt({ topic: 'Friction', chapter: 'Laws of Motion', subject: 'physics', correct: false }),
      ),
    ];
    const weak = detectWeakTopics(attempts, new Map());
    expect(weak).toHaveLength(1);
    expect(weak[0]?.topic).toBe('Friction');
    expect(weak[0]?.weightedAccuracy).toBeCloseTo(0.5, 5);
  });

  it('weights recent attempts double', () => {
    const now = new Date('2026-09-28T12:00:00');
    const old = new Date('2026-08-01T10:00:00').toISOString(); // > 30 days ago
    const recent = new Date('2026-09-27T10:00:00').toISOString();
    const attempts = [
      // 5 old correct (weight 1 each)
      ...Array.from({ length: 5 }, () =>
        attempt({ topic: 'Optics', chapter: 'Ray Optics', subject: 'physics', correct: true, timestamp: old }),
      ),
      // 5 recent incorrect (weight 2 each) → weighted accuracy 5/15 = 33%
      ...Array.from({ length: 5 }, () =>
        attempt({ topic: 'Optics', chapter: 'Ray Optics', subject: 'physics', correct: false, timestamp: recent }),
      ),
    ];
    const weak = detectWeakTopics(attempts, new Map(), now);
    expect(weak).toHaveLength(1);
    expect(weak[0]?.weightedAccuracy).toBeCloseTo(1 / 3, 5);
  });

  it('ranks by lowest accuracy, then PYQ frequency', () => {
    const mk = (topic: string, correct: number, total: number) =>
      Array.from({ length: total }, (_, i) =>
        attempt({ topic, chapter: 'Ch', subject: 'physics', correct: i < correct }),
      );
    const attempts = [...mk('A', 3, 10), ...mk('B', 5, 10), ...mk('C', 3, 10)];
    const freqByChapter = new Map<string, number>([['Ch', 0]]);
    const weak = detectWeakTopics(attempts, freqByChapter);
    expect(weak.map((w) => w.topic)).toEqual(['A', 'C', 'B']);
  });
});
