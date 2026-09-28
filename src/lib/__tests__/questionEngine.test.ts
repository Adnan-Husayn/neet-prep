import { describe, expect, it } from 'vitest';
import { buildSessionConfig, gradeSession, shuffle, MODE_META } from '../questionEngine';
import type { Question } from '@/types/content';

function makeQ(id: string, chapter = 'Laws of Motion', subject: 'physics' | 'chemistry' = 'physics'): Question {
  return {
    id, subject, unit: 'u', chapter, topic: 't', question: `q ${id}`,
    options: ['a', 'b', 'c', 'd'], correctAnswer: 0, explanation: 'e',
    difficulty: 'medium', source: 'Practice Question', isPYQ: false,
  };
}

const pool = [
  makeQ('q1', 'Laws of Motion'),
  makeQ('q2', 'Laws of Motion'),
  makeQ('q3', 'Optics'),
  makeQ('q4', 'Optics', 'chemistry'),
];

describe('shuffle', () => {
  it('returns a new array with the same members', () => {
    const s = shuffle(pool, () => 0.5);
    expect(s).toHaveLength(pool.length);
    expect(new Set(s.map((q) => q.id))).toEqual(new Set(pool.map((q) => q.id)));
    expect(s).not.toBe(pool);
  });
});

describe('buildSessionConfig', () => {
  it('limits to the requested count', () => {
    const c = buildSessionConfig({ mode: 'practice', pool, count: 2 }, () => 0.9);
    expect(c.questionIds).toHaveLength(2);
  });

  it('weak mode keeps only weak chapters', () => {
    const c = buildSessionConfig({ mode: 'weak', pool, weakChapters: ['Optics'] }, () => 0.999);
    expect(c.questionIds).toEqual(['q3', 'q4']);
    expect(c.title).toBe('Weak Areas');
  });

  it('mistake mode keeps only mistake questions', () => {
    const c = buildSessionConfig({ mode: 'mistake', pool, mistakeQuestionIds: ['q2'] });
    expect(c.questionIds).toEqual(['q2']);
  });

  it('bookmarked mode keeps only bookmarked questions', () => {
    const c = buildSessionConfig({ mode: 'bookmarked', pool, bookmarkedQuestionIds: ['q1', 'q4'] }, () => 0.999);
    expect(c.questionIds).toEqual(['q1', 'q4']);
  });

  it('custom mode applies filters and options', () => {
    const c = buildSessionConfig({
      mode: 'custom', pool,
      custom: { subject: 'physics', chapter: 'Optics', count: 10, immediateFeedback: false, perQuestionSec: 45 },
    });
    // q3 is physics/Optics; q4 is chemistry/Optics
    expect(c.questionIds).toEqual(['q3']);
    expect(c.immediateFeedback).toBe(false);
    expect(c.perQuestionSec).toBe(45);
  });

  it('mode meta matches spec behaviour', () => {
    expect(MODE_META.exam.immediateFeedback).toBe(false);
    expect(MODE_META.timed.perQuestionSec).toBe(60);
    expect(MODE_META.rapid.perQuestionSec).toBe(30);
    expect(MODE_META.rapid.autoAdvance).toBe(true);
  });
});

describe('gradeSession', () => {
  it('counts correct/incorrect/unattempted and accuracy', () => {
    const g = gradeSession([
      { question: makeQ('q1'), selectedAnswer: 0 },
      { question: makeQ('q2'), selectedAnswer: 2 },
      { question: makeQ('q3'), selectedAnswer: null },
    ]);
    expect(g).toEqual({ total: 3, correct: 1, incorrect: 1, unattempted: 1, accuracy: 0.5 });
  });

  it('handles an empty session', () => {
    expect(gradeSession([]).accuracy).toBe(0);
  });
});
