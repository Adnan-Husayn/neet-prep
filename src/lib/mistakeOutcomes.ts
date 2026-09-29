/**
 * Shared mistake-book outcome logic (spec Section 16).
 *
 * Every incorrect answer (practice, PYQ, mock) is automatically added.
 * A mistake is resolved after being answered correctly twice on separate
 * days; resolved mistakes stay viewable but leave the active queue.
 * Each mistake is also scheduled with SM-2 (lib/srs.ts): a wrong answer makes
 * it due tomorrow; a correct answer when it is due pushes the next review out.
 * A correct answer before it is due counts toward resolution but does not move
 * the schedule. Legacy mistakes without a schedule are due immediately.
 * Used by the practice store and the mock store so both behave identically.
 */
import { db } from '@/db/database';
import { gradeMistake, isMistakeDue, newMistakeSchedule } from './srs';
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
    const schedule = isMistakeDue(existing, today) ? gradeMistake(existing, true) : {};
    if (streak >= 2) {
      await db.mistakes.update(existing.id, {
        correctStreak: streak, lastPracticedAt: nowIso, resolved: true, resolvedAt: nowIso, ...schedule,
      });
    } else {
      await db.mistakes.update(existing.id, { correctStreak: streak, lastPracticedAt: nowIso, ...schedule });
    }
  } else if (existing) {
    await db.mistakes.update(existing.id, {
      selectedAnswer, timestamp: nowIso, lastPracticedAt: nowIso, correctStreak: 0,
      ...gradeMistake(existing, false),
    });
  } else {
    await db.mistakes.add({
      id: crypto.randomUUID(), questionId, selectedAnswer, correctAnswer,
      category: null, note: '', timestamp: nowIso, source,
      resolved: false, resolvedAt: null, correctStreak: 0, lastPracticedAt: nowIso,
      ...newMistakeSchedule(),
    });
  }
  markSearchIndexDirty();
}
