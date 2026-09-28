/**
 * Seed validation (spec Section 34): structural checks that run against
 * every question in the bank — seed and imported alike.
 */
import { describe, expect, it } from 'vitest';
import { SEED_QUESTIONS } from '@/data/questions';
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

  it('has 15 questions per chapter (180 total)', () => {
    expect(SEED_QUESTIONS).toHaveLength(180);
    const perChapter = new Map<string, number>();
    for (const q of SEED_QUESTIONS)
      perChapter.set(q.chapter, (perChapter.get(q.chapter) ?? 0) + 1);
    expect(perChapter.size).toBe(12);
    for (const [chapter, n] of perChapter) expect(n, chapter).toBe(15);
  });

  it('has 45 questions per subject', () => {
    const perSubject = new Map<string, number>();
    for (const q of SEED_QUESTIONS)
      perSubject.set(q.subject, (perSubject.get(q.subject) ?? 0) + 1);
    expect(perSubject.get('physics')).toBe(45);
    expect(perSubject.get('chemistry')).toBe(45);
    expect(perSubject.get('botany')).toBe(45);
    expect(perSubject.get('zoology')).toBe(45);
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
