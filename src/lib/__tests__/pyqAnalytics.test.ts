import { describe, expect, it } from 'vitest';
import { computePyqStats } from '../pyqAnalytics';
import type { Question } from '@/types/content';
import type { Attempt } from '@/types/activity';

function q(id: string, year: number, chapter: string): Question {
  return {
    id, subject: 'physics', unit: 'u', chapter, topic: 't', question: `q ${id}`,
    options: ['a', 'b', 'c', 'd'], correctAnswer: 0, explanation: 'e',
    difficulty: 'medium', source: `NEET-UG ${year}`, isPYQ: true, year,
  };
}

function attempt(questionId: string, correct: boolean, n = 1): Attempt {
  return {
    id: `a-${questionId}-${n}`, questionId, selectedAnswer: correct ? 0 : 1,
    correct, timeSpentSec: 45, mode: 'custom', timestamp: new Date().toISOString(),
  };
}

describe('computePyqStats', () => {
  it('counts solved questions and overall accuracy from attempts', () => {
    const questions = [q('p1', 2024, 'Laws of Motion'), q('p2', 2023, 'Laws of Motion'), q('p3', 2024, 'Kinematics')];
    const attempts = [attempt('p1', true), attempt('p1', false, 2), attempt('p2', true)];
    const s = computePyqStats(questions, attempts);
    expect(s.solved).toBe(2);
    expect(s.totalAttempts).toBe(3);
    expect(s.overallAccuracy).toBeCloseTo(2 / 3);
    // Latest-attempt verdict: p1's latest attempt was wrong.
    expect(s.latestVerdict.get('p1')).toBe(false);
    expect(s.latestVerdict.get('p2')).toBe(true);
    expect(s.attemptedIds.has('p3')).toBe(false);
  });

  it('groups accuracy by year, newest first', () => {
    const questions = [q('p1', 2024, 'A'), q('p2', 2023, 'A'), q('p3', 2023, 'B')];
    const attempts = [attempt('p1', true), attempt('p2', false), attempt('p3', true)];
    const s = computePyqStats(questions, attempts);
    expect(s.byYear.map((y) => y.year)).toEqual([2024, 2023]);
    const y2023 = s.byYear.find((y) => y.year === 2023);
    expect(y2023?.accuracy).toBeCloseTo(0.5);
  });

  it('counts chapter frequency with covered years', () => {
    const questions = [q('p1', 2024, 'A'), q('p2', 2023, 'A'), q('p3', 2024, 'B')];
    const s = computePyqStats(questions, []);
    expect(s.chapterFrequency[0]).toEqual({ chapter: 'A', count: 2, years: [2023, 2024] });
    expect(s.chapterFrequency[1]).toEqual({ chapter: 'B', count: 1, years: [2024] });
  });

  it('ignores non-PYQ questions and their attempts', () => {
    const pyq = q('p1', 2024, 'A');
    const practice = { ...q('x1', 2024, 'A'), isPYQ: false, year: undefined, source: 'Practice Question' };
    const s = computePyqStats([pyq, practice], [attempt('p1', true), attempt('x1', true)]);
    expect(s.solved).toBe(1);
    expect(s.totalAttempts).toBe(1);
  });

  it('returns zeros for an empty vault', () => {
    const s = computePyqStats([], []);
    expect(s.solved).toBe(0);
    expect(s.overallAccuracy).toBe(0);
    expect(s.byYear).toEqual([]);
    expect(s.chapterFrequency).toEqual([]);
  });
});
