import { describe, expect, it } from 'vitest';
import type { Question, RevisionSheet } from '@/types/content';
import { pickCheckQuestions, sectionsForMode } from '../revision';

function section(kind: 'formulas' | 'traps' | 'facts' | 'concepts', heading: string) {
  return { heading, kind, bullets: [`${heading} bullet`] };
}

function sheet(): RevisionSheet {
  return {
    id: 'rs-1',
    subject: 'physics',
    chapter: 'Laws of Motion',
    title: 'Laws of Motion — Quick Revision',
    sections: [
      section('formulas', 'Newton'),
      section('traps', 'Friction traps'),
      section('facts', 'Units'),
      section('concepts', 'Inertia concept'),
    ],
    diagramIds: [],
  };
}

function q(id: string, chapter: string): Question {
  return {
    id, subject: 'physics', unit: 'u', chapter, topic: 't', question: 'q',
    options: ['a', 'b', 'c', 'd'], correctAnswer: 0, explanation: 'e',
    difficulty: 'easy', source: 'Practice Question', isPYQ: false,
  };
}

describe('revision modes (spec Section 14)', () => {
  it('5-minute mode shows formulas + traps only', () => {
    const kinds = sectionsForMode(sheet(), '5min').map((s) => s.kind).sort();
    expect(kinds).toEqual(['formulas', 'traps']);
  });

  it('10-minute mode adds facts but not concepts', () => {
    const kinds = sectionsForMode(sheet(), '10min').map((s) => s.kind).sort();
    expect(kinds).toEqual(['facts', 'formulas', 'traps']);
  });

  it('20-minute mode shows the full sheet', () => {
    expect(sectionsForMode(sheet(), '20min')).toHaveLength(4);
  });
});

describe('20-minute check questions', () => {
  it('prefers chapter questions, tops up from the subject', () => {
    const questions = [q('c1', 'Laws of Motion'), q('c2', 'Laws of Motion'), q('s1', 'Current Electricity'), q('s2', 'Current Electricity'), q('s3', 'Current Electricity'), q('s4', 'Current Electricity')];
    const picked = pickCheckQuestions(questions, 'physics', 'Laws of Motion', () => 0.1);
    expect(picked).toHaveLength(5);
    expect(picked.filter((x) => x.chapter === 'Laws of Motion')).toHaveLength(2);
  });

  it('returns fewer when the bank is small, never duplicates', () => {
    const picked = pickCheckQuestions([q('c1', 'Laws of Motion')], 'physics', 'Laws of Motion', () => 0.5);
    expect(picked).toHaveLength(1);
    expect(new Set(picked.map((x) => x.id)).size).toBe(picked.length);
  });
});
