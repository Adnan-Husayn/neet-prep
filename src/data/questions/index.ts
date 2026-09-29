/**
 * Combined seed question bank (spec Section 33).
 * Subject files stay separate so content grows by adding files. The `*-more` files
 * hold the questions for the syllabus chapters added after the first 12.
 */

import type { Question } from '@/types/content';
import { PHYSICS_QUESTIONS } from './physics';
import { PHYSICS_MORE_QUESTIONS } from './physics-more';
import { CHEMISTRY_QUESTIONS } from './chemistry';
import { CHEMISTRY_MORE_QUESTIONS } from './chemistry-more';
import { BOTANY_QUESTIONS } from './botany';
import { BOTANY_MORE_QUESTIONS } from './botany-more';
import { ZOOLOGY_QUESTIONS } from './zoology';
import { ZOOLOGY_MORE_QUESTIONS } from './zoology-more';

export const SEED_QUESTIONS: Question[] = [
  ...PHYSICS_QUESTIONS,
  ...PHYSICS_MORE_QUESTIONS,
  ...CHEMISTRY_QUESTIONS,
  ...CHEMISTRY_MORE_QUESTIONS,
  ...BOTANY_QUESTIONS,
  ...BOTANY_MORE_QUESTIONS,
  ...ZOOLOGY_QUESTIONS,
  ...ZOOLOGY_MORE_QUESTIONS,
];
