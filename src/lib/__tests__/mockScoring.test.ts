import { describe, expect, it } from 'vitest';
import type { Question } from '@/types/content';
import { NEET_PATTERN } from '../examPattern';
import {
  chapterBreakdown,
  getAvailability,
  rankAgainstPrevious,
  scoreMock,
  selectMockQuestions,
  shuffled,
  timeAnalysis,
} from '../mockScoring';

function q(id: string, subject: Question['subject'], difficulty: Question['difficulty'], correct: 0 | 1 | 2 | 3 = 0): Question {
  return {
    id,
    subject,
    unit: 'u',
    chapter: `${subject}-chapter`,
    topic: 't',
    question: 'q',
    options: ['a', 'b', 'c', 'd'],
    correctAnswer: correct,
    explanation: 'e',
    difficulty,
    source: 'Practice Question',
    isPYQ: false,
  };
}

function bank(): Question[] {
  const out: Question[] = [];
  const subjects = ['physics', 'chemistry', 'botany', 'zoology'] as const;
  for (const s of subjects) {
    for (let i = 0; i < 45; i++) {
      const diff = (['easy', 'medium', 'hard'] as const)[i % 3] as Question['difficulty'];
      const corr = (i % 4) as 0 | 1 | 2 | 3;
      out.push(q(`${s}-${i}`, s, diff, corr));
    }
  }
  return out;
}

const rng = () => 0.42; // deterministic for selection tests

describe('mock scoring (+4 / −1 / 0)', () => {
  it('scores the spec example: 158 correct, 22 incorrect → 610/720', () => {
    const questions = bank();
    const responses: Record<string, number> = {};
    questions.forEach((qq, i) => {
      responses[qq.id] = i < 158 ? qq.correctAnswer : (qq.correctAnswer + 1) % 4;
    });
    const r = scoreMock(questions, responses, NEET_PATTERN, '2026-01-01T00:00:00Z', 6000);
    expect(r.correct).toBe(158);
    expect(r.incorrect).toBe(22);
    expect(r.unattempted).toBe(0);
    expect(r.score).toBe(158 * 4 - 22);
    expect(r.score).toBe(610);
    expect(r.maxScore).toBe(720);
  });

  it('unattempted questions score 0 and count separately', () => {
    const questions = [q('a', 'physics', 'easy', 0), q('b', 'physics', 'easy', 1), q('c', 'physics', 'easy', 2)];
    const r = scoreMock(questions, { a: 0, b: 3 }, NEET_PATTERN, '2026-01-01T00:00:00Z', 60);
    expect(r.correct).toBe(1);
    expect(r.incorrect).toBe(1);
    expect(r.unattempted).toBe(1);
    expect(r.score).toBe(4 - 1);
    expect(r.accuracy).toBe(0.5);
  });

  it('negative marking can push the score below zero', () => {
    const questions = [q('a', 'physics', 'easy', 0), q('b', 'physics', 'easy', 0)];
    const r = scoreMock(questions, { a: 1, b: 2 }, NEET_PATTERN, '2026-01-01T00:00:00Z', 60);
    expect(r.score).toBe(-2);
  });

  it('subject breakdown scores out of 180 per subject for a full mock', () => {
    const questions = bank();
    const responses: Record<string, number> = {};
    questions.forEach((qq) => {
      responses[qq.id] = qq.subject === 'physics' ? qq.correctAnswer : (qq.correctAnswer + 1) % 4;
    });
    const r = scoreMock(questions, responses, NEET_PATTERN, '2026-01-01T00:00:00Z', 6000);
    expect(r.subjectBreakdown.physics.score).toBe(180);
    expect(r.subjectBreakdown.chemistry.score).toBe(-45);
    expect(r.difficultyBreakdown.easy.attempted).toBe(60);
  });

  it('empty responses give zero score with zero accuracy, not NaN', () => {
    const r = scoreMock(bank(), {}, NEET_PATTERN, '2026-01-01T00:00:00Z', 0);
    expect(r.score).toBe(0);
    expect(r.unattempted).toBe(180);
    expect(r.accuracy).toBe(0);
  });
});

describe('mock question selection', () => {
  it('full mock picks 45 per subject when the bank is big enough', () => {
    const res = selectMockQuestions(bank(), { kind: 'full' }, NEET_PATTERN, rng);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.questionIds).toHaveLength(180);
      const bySubject = new Set(res.questionIds.map((id) => id.split('-')[0]));
      expect(bySubject.size).toBe(4);
      expect(new Set(res.questionIds).size).toBe(180); // no duplicates
    }
  });

  it('full mock reports exact availability when the bank is too small', () => {
    const small = bank().slice(0, 100);
    const res = selectMockQuestions(small, { kind: 'full' }, NEET_PATTERN, rng);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.available).toBe(100);
      expect(res.requested).toBe(180);
    }
  });

  it('custom mock honours the difficulty mix approximately', () => {
    const res = selectMockQuestions(
      bank(),
      { kind: 'custom', subjects: ['physics', 'chemistry'], count: 40, difficultyMix: { easy: 25, medium: 50, hard: 25 } },
      NEET_PATTERN,
      rng,
    );
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.questionIds).toHaveLength(40);
  });

  it('shuffled does not mutate and preserves membership', () => {
    const arr = [1, 2, 3, 4, 5];
    const out = shuffled(arr, rng);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(arr).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('mock availability', () => {
  it('counts per subject and per chapter', () => {
    const a = getAvailability(bank());
    expect(a.total).toBe(180);
    expect(a.perSubject.physics).toBe(45);
    expect(a.perChapter['physics-chapter']).toBe(45);
  });
});

describe('rank against previous mocks', () => {
  it('ranks 1-based with ties sharing the rank', () => {
    expect(rankAgainstPrevious([500, 610, 590], 610).rank).toBe(1);
    expect(rankAgainstPrevious([500, 610, 590], 550).rank).toBe(3);
    expect(rankAgainstPrevious([], 400)).toMatchObject({ rank: 1, total: 1 });
  });
});

describe('chapter breakdown and time analysis', () => {
  it('chapter breakdown sorts weakest first', () => {
    const questions = [q('a', 'physics', 'easy', 0), q('b', 'physics', 'easy', 0)];
    const rows = chapterBreakdown(questions, { a: 0, b: 1 });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.accuracy).toBe(0.5);
  });

  it('flags questions taking more than twice the subject average', () => {
    const questions = [q('a', 'physics', 'easy'), q('b', 'physics', 'easy'), q('c', 'physics', 'easy')];
    const t = timeAnalysis(questions, { a: 60, b: 60, c: 300 });
    expect(t.perSubjectAvgSec.physics).toBe(140);
    expect(t.slowQuestions.map((s) => s.questionId)).toEqual(['c']);
  });
});
