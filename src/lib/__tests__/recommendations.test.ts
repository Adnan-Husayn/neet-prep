import { describe, expect, it } from 'vitest';
import { buildRecommendations, recommendationsToTasks } from '../recommendations';

const base = {
  flashcardsDue: 0,
  daysSinceLastMock: 3,
  unresolvedMistakes: 0,
  dueMistakes: 0,
  revisionDueDays: 14,
  mockStaleDays: 14,
  now: new Date('2026-09-28T10:00:00'),
};

describe('buildRecommendations', () => {
  it('ignores chapters with fewer than 10 attempts', () => {
    const recs = buildRecommendations({
      ...base,
      chapters: [{ chapter: 'C', subject: 'physics', attempts: 9, accuracy: 0.2, lastRevisedAt: new Date().toISOString() }],
    });
    expect(recs).toHaveLength(0);
  });

  it('routes by accuracy band with a one-line reason', () => {
    const recs = buildRecommendations({
      ...base,
      chapters: [
        { chapter: 'Weak', subject: 'physics', attempts: 32, accuracy: 0.54, lastRevisedAt: new Date().toISOString() },
        { chapter: 'Mid', subject: 'chemistry', attempts: 20, accuracy: 0.7, lastRevisedAt: new Date().toISOString() },
        { chapter: 'Strong', subject: 'botany', attempts: 40, accuracy: 0.9, lastRevisedAt: new Date().toISOString() },
      ],
    });
    const byId = new Map(recs.map((r) => [r.id, r]));
    expect(byId.get('rec-rebuild-Weak')?.priority).toBe('high');
    expect(byId.get('rec-rebuild-Weak')?.reason).toContain('54%');
    expect(byId.get('rec-rebuild-Weak')?.reason).toContain('32 questions');
    expect(byId.get('rec-practice-Mid')?.priority).toBe('medium');
    expect(byId.get('rec-master-Strong')?.priority).toBe('low');
    // Each carries a one-click action.
    for (const r of recs) {
      expect(r.actionLabel.length).toBeGreaterThan(0);
      expect(r.link.kind).toBeTruthy();
    }
  });

  it('flags revision due after the configured gap', () => {
    const recs = buildRecommendations({
      ...base,
      chapters: [
        {
          chapter: 'Old',
          subject: 'zoology',
          attempts: 15,
          accuracy: 0.75,
          lastRevisedAt: new Date('2026-09-01T10:00:00').toISOString(),
        },
      ],
    });
    const rev = recs.find((r) => r.kind === 'revision-due');
    expect(rev?.title).toContain('Old');
    expect(rev?.reason).toContain('27 days ago');
  });

  it('suggests flashcards, mocks and mistake revision', () => {
    const recs = buildRecommendations({
      ...base,
      chapters: [],
      flashcardsDue: 12,
      daysSinceLastMock: null,
      unresolvedMistakes: 11,
      dueMistakes: 11,
    });
    expect(recs.find((r) => r.kind === 'flashcards')?.reason).toBe('12 cards due today');
    expect(recs.find((r) => r.kind === 'mock')?.reason).toBe('No mock taken yet');
    expect(recs.find((r) => r.kind === 'mistakes')?.priority).toBe('high');
  });

  it('does not push a mock on a brand-new user with zero activity', () => {
    const recs = buildRecommendations({ ...base, chapters: [], daysSinceLastMock: null });
    expect(recs).toHaveLength(0);
  });

  it('sorts high priority first', () => {
    const recs = buildRecommendations({
      ...base,
      chapters: [
        { chapter: 'A', subject: 'physics', attempts: 20, accuracy: 0.95, lastRevisedAt: new Date().toISOString() },
        { chapter: 'B', subject: 'physics', attempts: 20, accuracy: 0.4, lastRevisedAt: new Date().toISOString() },
      ],
      unresolvedMistakes: 2,
      dueMistakes: 2,
    });
    expect(recs[0]?.priority).toBe('high');
  });

  it('adds a PYQ consolidation step for chapters below 80% accuracy', () => {
    const recs = buildRecommendations({
      ...base,
      chapters: [
        { chapter: 'Weak', subject: 'physics', attempts: 32, accuracy: 0.54, lastRevisedAt: new Date().toISOString() },
        { chapter: 'Strong', subject: 'botany', attempts: 40, accuracy: 0.92, lastRevisedAt: new Date().toISOString() },
      ],
    });
    const pyq = recs.filter((r) => r.kind === 'chapter-pyq');
    expect(pyq).toHaveLength(1);
    expect(pyq[0]?.link.kind).toBe('pyq');
    expect(pyq[0]?.chapter).toBe('Weak');
    // The 92% chapter gets a mastery rec but no PYQ step.
    expect(recs.some((r) => r.kind === 'chapter-pyq' && r.chapter === 'Strong')).toBe(false);
  });
});

describe('recommendationsToTasks', () => {
  it('converts top recommendations into dated plan tasks', () => {
    const recs = buildRecommendations({
      ...base,
      chapters: [{ chapter: 'Weak', subject: 'physics', attempts: 32, accuracy: 0.54, lastRevisedAt: null }],
      flashcardsDue: 8,
    });
    const tasks = recommendationsToTasks(recs, '2026-09-28', 3);
    expect(tasks).toHaveLength(3);
    expect(tasks[0]?.date).toBe('2026-09-28');
    expect(tasks[0]?.source).toBe('recommendation');
    expect(tasks[0]?.status).toBe('todo');
    expect(tasks.every((t) => t.title.length > 0)).toBe(true);
  });
});
