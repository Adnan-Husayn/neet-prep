/**
 * Flashcard batches for the chapters that shipped without cards. Each batch is
 * tied to the seed version that introduced it: an install upgrading from an
 * older version gets only the batches newer than the one it had, so cards a
 * student already deleted or studied are never re-added or reset.
 */
import type { Flashcard } from '@/types/content';
import { PHYSICS_FLASHCARDS_1 } from './physics-1';
import { PHYSICS_FLASHCARDS_2 } from './physics-2';
import { CHEMISTRY_FLASHCARDS_1 } from './chemistry-1';
import { CHEMISTRY_FLASHCARDS_2 } from './chemistry-2';
import { BOTANY_FLASHCARDS_1 } from './botany-1';
import { ZOOLOGY_FLASHCARDS_1 } from './zoology-1';

export interface FlashcardBatch {
  /** Seed version that introduced this batch. */
  version: number;
  cards: Flashcard[];
}

export const FLASHCARD_BATCHES: FlashcardBatch[] = [
  { version: 4, cards: PHYSICS_FLASHCARDS_1 },
  { version: 5, cards: PHYSICS_FLASHCARDS_2 },
  { version: 6, cards: CHEMISTRY_FLASHCARDS_1 },
  { version: 7, cards: CHEMISTRY_FLASHCARDS_2 },
  { version: 8, cards: BOTANY_FLASHCARDS_1 },
  { version: 9, cards: ZOOLOGY_FLASHCARDS_1 },
];
