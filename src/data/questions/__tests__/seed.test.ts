/**
 * Seed validation (spec Section 34): structural checks that run against
 * every question in the bank — seed and imported alike.
 */
import { describe, expect, it } from 'vitest';
import { SEED_QUESTIONS } from '@/data/questions';
import { PHYSICS_MORE_QUESTIONS } from '@/data/questions/physics-more';
import { CHEMISTRY_MORE_QUESTIONS } from '@/data/questions/chemistry-more';
import { BOTANY_MORE_QUESTIONS } from '@/data/questions/botany-more';
import { ZOOLOGY_MORE_QUESTIONS } from '@/data/questions/zoology-more';
import { CHAPTERS } from '@/data/syllabus';
import type { Question } from '@/types/content';

const chapterByName = new Map(CHAPTERS.map((c) => [c.chapterName, c]));

export function validateQuestions(questions: Question[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const q of questions) {
    const tag = q.id || '(missing id)';
    if (!q.id) errors.push(`${tag}: missing id`);
    else if (seen.has(q.id)) errors.push(`${tag}: duplicate id`);
    else seen.add(q.id);

    if (!q.subject) errors.push(`${tag}: missing subject`);
    if (!q.unit) errors.push(`${tag}: missing unit`);
    if (!q.chapter) errors.push(`${tag}: missing chapter`);
    if (!q.topic) errors.push(`${tag}: missing topic`);
    if (!q.question?.trim()) errors.push(`${tag}: missing question text`);
    if (!q.explanation?.trim()) errors.push(`${tag}: missing explanation`);
    if (!q.concept?.trim()) errors.push(`${tag}: missing concept`);
    if (!['easy', 'medium', 'hard'].includes(q.difficulty))
      errors.push(`${tag}: invalid difficulty`);
    if (!q.source) errors.push(`${tag}: missing source`);

    if (!Array.isArray(q.options) || q.options.length !== 4)
      errors.push(`${tag}: must have exactly 4 options`);
    else if (q.options.some((o) => !o?.trim()))
      errors.push(`${tag}: options must be non-empty`);
    if (
      typeof q.correctAnswer !== 'number' ||
      q.correctAnswer < 0 ||
      q.correctAnswer > 3 ||
      !Number.isInteger(q.correctAnswer)
    )
      errors.push(`${tag}: correctAnswer must be an integer 0–3`);

    // Seed questions must never masquerade as PYQs.
    if (!q.isPYQ && q.source !== 'Practice Question')
      errors.push(`${tag}: non-PYQ seed source must be "Practice Question"`);

    // Topic must belong to the chapter's syllabus topics.
    const chapter = chapterByName.get(q.chapter);
    if (!chapter) errors.push(`${tag}: unknown chapter "${q.chapter}"`);
    else {
      if (chapter.subject !== q.subject)
        errors.push(`${tag}: chapter subject mismatch`);
      if (chapter.unit !== q.unit) errors.push(`${tag}: unit mismatch`);
      if (!chapter.topics.some((t) => t.name === q.topic))
        errors.push(`${tag}: topic "${q.topic}" not in chapter topics`);
    }
  }
  return errors;
}

describe('seed question bank (spec Section 34)', () => {
  it('passes structural validation with zero errors', () => {
    const errors = validateQuestions(SEED_QUESTIONS);
    expect(errors).toEqual([]);
  });

  it('has 15 questions for every syllabus chapter', () => {
    expect(SEED_QUESTIONS).toHaveLength(CHAPTERS.length * 15);
    const perChapter = new Map<string, number>();
    for (const q of SEED_QUESTIONS)
      perChapter.set(q.chapter, (perChapter.get(q.chapter) ?? 0) + 1);
    expect(perChapter.size).toBe(CHAPTERS.length);
    for (const c of CHAPTERS) expect(perChapter.get(c.chapterName), c.chapterName).toBe(15);
  });

  it('has 15 questions per chapter in each subject', () => {
    const perSubject = new Map<string, number>();
    for (const q of SEED_QUESTIONS)
      perSubject.set(q.subject, (perSubject.get(q.subject) ?? 0) + 1);
    expect(perSubject.get('physics')).toBe(28 * 15);
    expect(perSubject.get('chemistry')).toBe(23 * 15);
    expect(perSubject.get('botany')).toBe(17 * 15);
    expect(perSubject.get('zoology')).toBe(15 * 15);
  });

  it('mixes difficulties in every chapter', () => {
    const byChapter = new Map<string, Set<string>>();
    for (const q of SEED_QUESTIONS) {
      if (!byChapter.has(q.chapter)) byChapter.set(q.chapter, new Set());
      byChapter.get(q.chapter)!.add(q.difficulty);
    }
    for (const [chapter, diffs] of byChapter) {
      expect(diffs.has('easy'), chapter).toBe(true);
      expect(diffs.has('medium'), chapter).toBe(true);
    }
  });

  it('no seed question claims to be a PYQ', () => {
    expect(SEED_QUESTIONS.every((q) => !q.isPYQ)).toBe(true);
    expect(SEED_QUESTIONS.every((q) => q.source === 'Practice Question')).toBe(true);
  });
});

/**
 * Quality rules for the questions added for the chapters beyond the first 12
 * (the `*-more` files). Answer positions matter because options are shown in
 * the stored order: a lopsided bank lets a student guess by position.
 */
describe('questions for the remaining syllabus chapters', () => {
  const MORE = [
    ...PHYSICS_MORE_QUESTIONS,
    ...CHEMISTRY_MORE_QUESTIONS,
    ...BOTANY_MORE_QUESTIONS,
    ...ZOOLOGY_MORE_QUESTIONS,
  ];

  it('covers exactly the 71 chapters added after the first 12, 15 each', () => {
    expect(MORE).toHaveLength(71 * 15);
    expect(new Set(MORE.map((q) => q.chapter)).size).toBe(71);
  });

  it('balances the correct-answer position across A–D (each 22–28%)', () => {
    const counts = [0, 0, 0, 0];
    for (const q of MORE) counts[q.correctAnswer]! += 1;
    for (const n of counts) {
      expect(n / MORE.length).toBeGreaterThan(0.22);
      expect(n / MORE.length).toBeLessThan(0.28);
    }
  });

  it('balances answer positions within each chapter (no position above 6 of 15)', () => {
    const byChapter = new Map<string, number[]>();
    for (const q of MORE) {
      const c = byChapter.get(q.chapter) ?? [0, 0, 0, 0];
      c[q.correctAnswer]! += 1;
      byChapter.set(q.chapter, c);
    }
    for (const [chapter, c] of byChapter) expect(Math.max(...c), chapter).toBeLessThanOrEqual(6);
  });

  it('has four distinct, non-empty options and a unique stem for every question', () => {
    const stems = new Set<string>();
    for (const q of MORE) {
      expect(new Set(q.options.map((o) => o.trim().toLowerCase())).size, q.id).toBe(4);
      expect(q.options.every((o) => o.trim().length > 0), q.id).toBe(true);
      const stem = q.question.trim().toLowerCase();
      expect(stems.has(stem), q.id).toBe(false);
      stems.add(stem);
    }
  });

  it('avoids "all of the above"-style options and option-letter references', () => {
    const banned = /\b(all of the above|none of the above|none of these|option [a-d]\b)/i;
    for (const q of MORE) {
      for (const text of [q.question, q.explanation, ...q.options]) expect(banned.test(text), q.id).toBe(false);
    }
  });

  it('mixes difficulties in every chapter (at least 5 easy, 5 medium, 1 hard)', () => {
    const byChapter = new Map<string, Record<string, number>>();
    for (const q of MORE) {
      const c = byChapter.get(q.chapter) ?? { easy: 0, medium: 0, hard: 0 };
      c[q.difficulty] = (c[q.difficulty] ?? 0) + 1;
      byChapter.set(q.chapter, c);
    }
    for (const [chapter, c] of byChapter) {
      expect(c.easy, chapter).toBeGreaterThanOrEqual(5);
      expect(c.medium, chapter).toBeGreaterThanOrEqual(5);
      expect(c.hard, chapter).toBeGreaterThanOrEqual(1);
    }
  });
});
