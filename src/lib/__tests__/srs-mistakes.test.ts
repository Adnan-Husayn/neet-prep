import { describe, expect, it } from 'vitest';
import { gradeMistake, isMistakeDue, newMistakeSchedule, nextMistakeDue } from '../srs';

const today = new Date(2026, 8, 29, 12, 0, 0); // local noon, no TZ ambiguity

describe('mistake scheduling (SM-2)', () => {
  it('a new mistake is due tomorrow', () => {
    expect(newMistakeSchedule(today)).toEqual({
      easeFactor: 2.5, intervalDays: 1, repetitions: 1, dueDate: '2026-09-30',
    });
  });

  it('a correct review pushes the next review out 6 days, then further', () => {
    const first = gradeMistake(newMistakeSchedule(today), true, today);
    expect(first.repetitions).toBe(2);
    expect(first.intervalDays).toBe(6);
    expect(first.dueDate).toBe('2026-10-05');
    const second = gradeMistake(first, true, today);
    expect(second.intervalDays).toBe(Math.round(6 * first.easeFactor));
    expect(second.dueDate > first.dueDate).toBe(true);
  });

  it('a wrong answer resets to tomorrow and restarts the repetitions', () => {
    const grown = gradeMistake(gradeMistake(newMistakeSchedule(today), true, today), true, today);
    const lapsed = gradeMistake(grown, false, today);
    expect(lapsed.repetitions).toBe(0);
    expect(lapsed.intervalDays).toBe(1);
    expect(lapsed.dueDate).toBe('2026-09-30');
    // Relearning: 1 day, then 6.
    const relearn1 = gradeMistake(lapsed, true, today);
    expect(relearn1.intervalDays).toBe(1);
    expect(gradeMistake(relearn1, true, today).intervalDays).toBe(6);
  });

  it('a mistake saved before scheduling existed grades from the defaults', () => {
    expect(gradeMistake({}, true, today)).toEqual(gradeMistake(newMistakeSchedule(today), true, today));
  });

  it('is due today or earlier, when there is no schedule, and never when resolved', () => {
    expect(isMistakeDue({ resolved: false }, '2026-09-29')).toBe(true);
    expect(isMistakeDue({ resolved: false, dueDate: '2026-09-29' }, '2026-09-29')).toBe(true);
    expect(isMistakeDue({ resolved: false, dueDate: '2026-09-28' }, '2026-09-29')).toBe(true);
    expect(isMistakeDue({ resolved: false, dueDate: '2026-09-30' }, '2026-09-29')).toBe(false);
    expect(isMistakeDue({ resolved: true, dueDate: '2026-09-01' }, '2026-09-29')).toBe(false);
  });

  it('finds the earliest upcoming due date, ignoring due, resolved and unscheduled mistakes', () => {
    const list = [
      { resolved: false, dueDate: '2026-10-06' },
      { resolved: false, dueDate: '2026-10-02' },
      { resolved: false, dueDate: '2026-09-29' },
      { resolved: true, dueDate: '2026-09-30' },
      { resolved: false },
    ];
    expect(nextMistakeDue(list, '2026-09-29')).toBe('2026-10-02');
    expect(nextMistakeDue([{ resolved: false, dueDate: '2026-09-29' }], '2026-09-29')).toBeNull();
  });
});
