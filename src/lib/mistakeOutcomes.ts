/**
 * Shared mistake-book outcome logic (spec Section 16).
 *
 * Every incorrect answer (practice, PYQ, mock) is automatically added.
 * A mistake is resolved after being answered correctly twice on separate
 * days; resolved mistakes stay viewable but leave the active queue.
 * Used by the practice store and the mock store so both behave identically.
 */
import { db } from '@/db/database';
import { toLocalDateKey } from './time';
import { markSearchIndexDirty } from './searchIndex';

export type MistakeSource = 'practice' | 'pyq' | 'mock';

export async function applyMistakeOutcome(
  questionId: string,
  correct: boolean,
  selectedAnswer: number | null,
  correctAnswer: number,
  source: MistakeSource,
): Promise<void> {
  const nowIso = new Date().toISOString();
  const today = toLocalDateKey(new Date());
  const existing = await db.mistakes.filter((m) => m.questionId === questionId && !m.resolved).first();
  if (correct) {
    if (!existing) return;
    const lastDay = existing.lastPracticedAt ? toLocalDateKey(new Date(existing.lastPracticedAt)) : null;
    if (lastDay === today) return; // one counting answer per day
    const streak = existing.correctStreak + 1;
    if (streak >= 2) {
      await db.mistakes.update(existing.id, {
        correctStreak: streak, lastPracticedAt: nowIso, resolved: true, resolvedAt: nowIso,
      });
    } else {
      await db.mistakes.update(existing.id, { correctStreak: streak, lastPracticedAt: nowIso });
    }
  } else if (existing) {
    await db.mistakes.update(existing.id, {
      selectedAnswer, timestamp: nowIso, lastPracticedAt: nowIso, correctStreak: 0,
    });
  } else {
    await db.mistakes.add({
      id: crypto.randomUUID(), questionId, selectedAnswer, correctAnswer,
      category: null, note: '', timestamp: nowIso, source,
      resolved: false, resolvedAt: null, correctStreak: 0, lastPracticedAt: nowIso,
    });
  }
  markSearchIndexDirty();
}
