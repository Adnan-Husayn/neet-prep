/**
 * Combined seed question bank (spec Section 33).
 * Subject files stay separate so content grows by adding files.
 */

import type { Question } from '@/types/content';
import { PHYSICS_QUESTIONS } from './physics';
import { CHEMISTRY_QUESTIONS } from './chemistry';
import { BOTANY_QUESTIONS } from './botany';
import { ZOOLOGY_QUESTIONS } from './zoology';

export const SEED_QUESTIONS: Question[] = [
  ...PHYSICS_QUESTIONS,
  ...CHEMISTRY_QUESTIONS,
  ...BOTANY_QUESTIONS,
  ...ZOOLOGY_QUESTIONS,
];
