/**
 * Smart recommendations — rule-based, no AI API (spec Section 26).
 * Pure functions, unit tested. The dashboard turns these into
 * "Today's Plan" tasks; each carries a one-line reason and a one-click action.
 */
import type { PlannerTask } from '@/types/planner';
import { daysBetween, toLocalDateKey } from './time';

export type RecommendationKind =
  | 'chapter-practice'
  | 'chapter-pyq'
  | 'revision-due'
  | 'flashcards'
  | 'mock'
  | 'mistakes';

export interface ChapterSignal {
  chapter: string;
  subject: string;
  /** Raw attempt count (noise gate uses raw attempts, like weak topics). */
  attempts: number;
  /** Weighted accuracy 0–1. */
  accuracy: number;
  /** ISO timestamp of last revision, or null if never revised. */
  lastRevisedAt: string | null;
}

export interface RecommendationInput {
  chapters: ChapterSignal[];
  flashcardsDue: number;
  /** null when no mock has ever been completed. */
  daysSinceLastMock: number | null;
  unresolvedMistakes: number;
  /** Unresolved mistakes whose spaced-repetition review is due today. */
  dueMistakes: number;
  /** Configurable; spec default 14. */
  revisionDueDays: number;
  /** Suggest a mock when the last one is older than this; spec default 14. */
  mockStaleDays: number;
  now: Date;
}

export interface Recommendation {
  id: string;
  kind: RecommendationKind;
  title: string;
  /** One-line reason, e.g. "Accuracy 54% over 32 questions". */
  reason: string;
  priority: 'high' | 'medium' | 'low';
  actionLabel: string;
  link: NonNullable<PlannerTask['link']>;
  chapter?: string;
  subject?: string;
  /** Suggested minutes for the generated plan task. */
  suggestedMinutes: number;
}

const MIN_ATTEMPTS = 10;

function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

export function buildRecommendations(input: RecommendationInput): Recommendation[] {
  const { now } = input;
  const todayKey = toLocalDateKey(now);
  const recs: Recommendation[] = [];

  for (const ch of input.chapters) {
    if (ch.attempts < MIN_ATTEMPTS) continue;
    const reason = `Accuracy ${pct(ch.accuracy)} over ${ch.attempts} questions`;
    if (ch.accuracy < 0.6) {
      recs.push({
        id: `rec-rebuild-${ch.chapter}`,
        kind: 'chapter-practice',
        title: `Rebuild ${ch.chapter}`,
        reason,
        priority: 'high',
        actionLabel: 'Start practice',
        link: { kind: 'practice', chapter: ch.chapter, subject: ch.subject },
        chapter: ch.chapter,
        subject: ch.subject,
        suggestedMinutes: 45,
      });
    } else if (ch.accuracy < 0.8) {
      recs.push({
        id: `rec-practice-${ch.chapter}`,
        kind: 'chapter-practice',
        title: `Push ${ch.chapter} higher`,
        reason,
        priority: 'medium',
        actionLabel: 'Start practice',
        link: { kind: 'practice', chapter: ch.chapter, subject: ch.subject },
        chapter: ch.chapter,
        subject: ch.subject,
        suggestedMinutes: 40,
      });
    } else {
      recs.push({
        id: `rec-master-${ch.chapter}`,
        kind: 'chapter-practice',
        title: `Stretch ${ch.chapter} — hard + timed`,
        reason,
        priority: 'low',
        actionLabel: 'Timed practice',
        link: { kind: 'practice', chapter: ch.chapter, subject: ch.subject },
        chapter: ch.chapter,
        subject: ch.subject,
        suggestedMinutes: 30,
      });
    }

    // PYQ consolidation step: after practice (and revision when weak),
    // previous-year questions lock the chapter in (spec Section 26 ladders).
    if (ch.accuracy < 0.8) {
      recs.push({
        id: `rec-pyq-${ch.chapter}`,
        kind: 'chapter-pyq',
        title: `PYQs: ${ch.chapter}`,
        reason:
          ch.accuracy < 0.6
            ? 'Lock in the rebuild with previous-year questions'
            : 'Turn practice into exam-ready accuracy',
        priority: ch.accuracy < 0.6 ? 'medium' : 'low',
        actionLabel: 'Solve PYQs',
        link: { kind: 'pyq', chapter: ch.chapter, subject: ch.subject },
        chapter: ch.chapter,
        subject: ch.subject,
        suggestedMinutes: 30,
      });
    }

    // Revision due: not revised for revisionDueDays+ (or never revised, with attempts).
    const lastRev = ch.lastRevisedAt ? toLocalDateKey(new Date(ch.lastRevisedAt)) : null;
    const daysSinceRev = lastRev ? daysBetween(lastRev, todayKey) : Number.POSITIVE_INFINITY;
    if (daysSinceRev >= input.revisionDueDays) {
      recs.push({
        id: `rec-revdue-${ch.chapter}`,
        kind: 'revision-due',
        title: `Revision due: ${ch.chapter}`,
        reason: lastRev ? `Last revised ${daysSinceRev} days ago` : 'Never revised',
        priority: ch.accuracy < 0.6 ? 'high' : 'medium',
        actionLabel: 'Revise now',
        link: { kind: 'revision', chapter: ch.chapter, subject: ch.subject },
        chapter: ch.chapter,
        subject: ch.subject,
        suggestedMinutes: 20,
      });
    }
  }

  if (input.flashcardsDue > 0) {
    recs.push({
      id: 'rec-flashcards',
      kind: 'flashcards',
      title: `Review ${input.flashcardsDue} due flashcards`,
      reason: `${input.flashcardsDue} card${input.flashcardsDue === 1 ? '' : 's'} due today`,
      priority: 'medium',
      actionLabel: 'Review cards',
      link: { kind: 'flashcards' },
      suggestedMinutes: Math.min(30, Math.max(10, Math.round(input.flashcardsDue / 2))),
    });
  }

  // Suggest a mock only once the user has some activity — a brand-new user
  // gets gentle onboarding (Section 4), not a 3-hour mock as their first task.
  const hasActivity = input.chapters.length > 0 || input.unresolvedMistakes > 0;
  if (
    hasActivity &&
    (input.daysSinceLastMock === null || input.daysSinceLastMock >= input.mockStaleDays)
  ) {
    recs.push({
      id: 'rec-mock',
      kind: 'mock',
      title: 'Take a mock test',
      reason:
        input.daysSinceLastMock === null
          ? 'No mock taken yet'
          : `Last mock ${input.daysSinceLastMock} days ago`,
      priority: input.daysSinceLastMock === null ? 'medium' : 'low',
      actionLabel: 'Start mock',
      link: { kind: 'mock' },
      suggestedMinutes: 180,
    });
  }

  if (input.dueMistakes > 0) {
    recs.push({
      id: 'rec-mistakes',
      kind: 'mistakes',
      title: 'Review your due mistakes',
      reason: `${input.dueMistakes} mistake${input.dueMistakes === 1 ? '' : 's'} due for spaced review`,
      priority: input.dueMistakes >= 10 ? 'high' : 'medium',
      actionLabel: 'Mistake revision',
      link: { kind: 'practice', subject: undefined },
      suggestedMinutes: 30,
    });
  }

  const rank = { high: 0, medium: 1, low: 2 } as const;
  return recs.sort((a, b) => rank[a.priority] - rank[b.priority]);
}

/**
 * Turn top recommendations into "Today's Plan" tasks (spec Section 5).
 * Pure — the store persists the result.
 */
export function recommendationsToTasks(
  recs: Recommendation[],
  dateKey: string,
  limit = 5,
): Omit<PlannerTask, 'id' | 'createdAt'>[] {
  return recs.slice(0, limit).map((r, i) => ({
    title: r.title,
    subject: r.subject,
    chapter: r.chapter,
    durationMin: r.suggestedMinutes,
    priority: r.priority === 'high' ? 'high' : r.priority === 'medium' ? 'medium' : 'low',
    status: 'todo' as const,
    date: dateKey,
    link: r.link,
    source: 'recommendation' as const,
    order: i,
    completedAt: null,
  }));
}
