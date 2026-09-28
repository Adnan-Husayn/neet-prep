/**
 * Quick-revision mode logic (spec Section 14), pure and unit tested.
 *
 * 5-minute mode: formulas + traps only.
 * 10-minute mode: adds key facts.
 * 20-minute mode: the full sheet, plus a 5-question check.
 */

import type { Question, RevisionSection, RevisionSheet } from '@/types/content';
import type { RevisionMode } from '@/types/activity';
import { shuffled } from './mockScoring';

export const MODE_MINUTES: Record<RevisionMode, number> = {
  '5min': 5,
  '10min': 10,
  '20min': 20,
};

export const MODE_LABEL: Record<RevisionMode, string> = {
  '5min': '5-minute flash',
  '10min': '10-minute refresh',
  '20min': '20-minute deep dive',
};

/** Sections shown for a mode. */
export function sectionsForMode(sheet: RevisionSheet, mode: RevisionMode): RevisionSection[] {
  if (mode === '5min') {
    return sheet.sections.filter((s) => s.kind === 'formulas' || s.kind === 'traps');
  }
  if (mode === '10min') {
    return sheet.sections.filter((s) => s.kind !== 'concepts');
  }
  return sheet.sections;
}

/**
 * Pick up to 5 check questions from the chapter for the 20-minute mode.
 * Falls back to subject questions when the chapter bank is small.
 */
export function pickCheckQuestions(
  questions: Question[],
  subject: Question['subject'],
  chapter: string,
  rng: () => number = Math.random,
): Question[] {
  const chapterQs = questions.filter((q) => q.subject === subject && q.chapter === chapter);
  const subjectQs = questions.filter((q) => q.subject === subject && q.chapter !== chapter);
  const picked = shuffled(chapterQs, rng).slice(0, 5);
  if (picked.length < 5) {
    const need = 5 - picked.length;
    const used = new Set(picked.map((q) => q.id));
    picked.push(...shuffled(subjectQs.filter((q) => !used.has(q.id)), rng).slice(0, need));
  }
  return picked;
}
