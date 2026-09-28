/**
 * Chapter status rules (spec Section 6). Pure functions, unit tested.
 *
 * - Not started: no activity
 * - Learning: activity exists and accuracy below 60%, or fewer than 20 attempts
 * - Revising: 60–80%
 * - Strong: 80–90% with at least 30 attempts
 * - Mastered: at least 90%, at least 50 attempts, revised within 30 days
 *
 * Manual overrides (chapterStatusOverrides table) always win over computation.
 */
import type { ChapterStatus } from '@/types/content';
import { daysBetween, toLocalDateKey } from './time';

export interface ChapterActivity {
  /** Raw attempt count. */
  attempts: number;
  /** Weighted accuracy 0–1. */
  accuracy: number;
  /** ISO timestamp of last revision, or null if never revised. */
  lastRevisedAt: string | null;
}

export function computeChapterStatus(a: ChapterActivity, now: Date = new Date()): ChapterStatus {
  if (a.attempts === 0) return 'not-started';
  // Spec: fewer than 20 attempts is always "Learning", regardless of accuracy.
  if (a.attempts < 20) return 'learning';
  const revisedRecently =
    a.lastRevisedAt !== null && daysBetween(toLocalDateKey(new Date(a.lastRevisedAt)), toLocalDateKey(now)) <= 30;
  if (a.accuracy >= 0.9 && a.attempts >= 50 && revisedRecently) return 'mastered';
  if (a.accuracy >= 0.8 && a.attempts >= 30) return 'strong';
  if (a.accuracy >= 0.6) return 'revising';
  return 'learning';
}

export const CHAPTER_STATUS_META: Record<ChapterStatus, { label: string; hint: string }> = {
  'not-started': { label: 'Not started', hint: 'No attempts yet' },
  learning: { label: 'Learning', hint: 'Building foundations' },
  revising: { label: 'Revising', hint: 'Solid — keep practising' },
  strong: { label: 'Strong', hint: 'High accuracy, good volume' },
  mastered: { label: 'Mastered', hint: 'Excellent — maintain with revision' },
};
