/**
 * Achievement evaluation tests (spec Section 21).
 */
import { describe, expect, it } from 'vitest';
import type { DailyStat } from '@/types/activity';
import { buildAchievementProgress, evaluateAchievements } from '@/lib/achievements';

function stat(attempted: number, correct: number, extra: Partial<DailyStat> = {}): DailyStat {
  return {
    date: '2026-09-28',
    questionsAttempted: attempted,
    questionsCorrect: correct,
    studySec: 0,
    revisions: 0,
    flashcardsReviewed: 0,
    mocksCompleted: 0,
    ...extra,
  };
}

describe('buildAchievementProgress', () => {
  it('sums totals and detects a 50+ question day at 90%+ accuracy', () => {
    const p = buildAchievementProgress({
      stats: [stat(60, 55), stat(40, 39, { flashcardsReviewed: 500 })],
      pyqsSolved: 100,
      mocksCompleted: 1,
      longestStreak: 7,
    });
    expect(p.questionsSolved).toBe(100);
    expect(p.flashcardsReviewed).toBe(500);
    expect(p.pyqsSolved).toBe(100);
    expect(p.mocksCompleted).toBe(1);
    expect(p.longestStreak).toBe(7);
    expect(p.highAccuracyDay).toBe(true); // 55/60 = 91.7%
  });

  it('requires both 50+ questions and 90%+ accuracy for the accuracy day', () => {
    const p = buildAchievementProgress({
      stats: [stat(60, 50), stat(40, 40)],
      pyqsSolved: 0,
      mocksCompleted: 0,
      longestStreak: 0,
    });
    expect(p.highAccuracyDay).toBe(false); // 50/60 = 83%, 40/40 < 50 questions
  });
});

describe('evaluateAchievements', () => {
  const full = buildAchievementProgress({
    stats: [stat(1000, 900, { flashcardsReviewed: 500 })],
    pyqsSolved: 100,
    mocksCompleted: 2,
    longestStreak: 10,
  });

  it('unlocks every earned achievement not already unlocked', () => {
    const newly = evaluateAchievements(full, new Set());
    expect(newly).toContain('streak-7');
    expect(newly).toContain('questions-100');
    expect(newly).toContain('pyq-100');
    expect(newly).toContain('flashcards-500');
    expect(newly).toContain('mock-1');
    expect(newly).toContain('questions-1000');
    expect(newly).toContain('accuracy-90');
  });

  it('never re-unlocks already-unlocked achievements', () => {
    const newly = evaluateAchievements(full, new Set(['questions-100', 'streak-7']));
    expect(newly).not.toContain('questions-100');
    expect(newly).not.toContain('streak-7');
    expect(newly).toContain('questions-1000');
  });

  it('unlocks nothing with no progress', () => {
    const empty = buildAchievementProgress({ stats: [], pyqsSolved: 0, mocksCompleted: 0, longestStreak: 0 });
    expect(evaluateAchievements(empty, new Set())).toEqual([]);
  });

  it('unlocks the first mock achievement after one completed mock', () => {
    const p = buildAchievementProgress({ stats: [], pyqsSolved: 0, mocksCompleted: 1, longestStreak: 0 });
    expect(evaluateAchievements(p, new Set())).toEqual(['mock-1']);
  });
});
