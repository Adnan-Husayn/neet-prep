import { describe, expect, it } from 'vitest';
import {
  accuracyTrend,
  buildHeatmapDays,
  chapterSignals,
  daysStudiedThisWeek,
  heatIntensity,
  sevenDayTrendArrow,
} from '../dashboard';
import { emptyDailyStat } from '@/types/activity';

function stat(date: string, attempted: number, correct: number, studySec = 0): ReturnType<typeof emptyDailyStat> {
  return { ...emptyDailyStat(date), questionsAttempted: attempted, questionsCorrect: correct, studySec };
}

describe('buildHeatmapDays', () => {
  it('covers the last 365 days ending today', () => {
    const days = buildHeatmapDays([], 'questions', new Date('2026-09-28T10:00:00'));
    expect(days).toHaveLength(365);
    expect(days[364]?.date).toBe('2026-09-28');
    expect(days[0]?.date).toBe('2025-09-29');
  });

  it('maps each metric from stored stats', () => {
    const stats = [stat('2026-09-28', 20, 15, 3600), { ...emptyDailyStat('2026-09-27'), mocksCompleted: 1 }];
    const q = buildHeatmapDays(stats, 'questions', new Date('2026-09-28T10:00:00'));
    expect(q[364]?.value).toBe(20);
    const m = buildHeatmapDays(stats, 'minutes', new Date('2026-09-28T10:00:00'));
    expect(m[364]?.value).toBe(60);
    const t = buildHeatmapDays(stats, 'tests', new Date('2026-09-28T10:00:00'));
    expect(t[363]?.value).toBe(1);
  });
});

describe('heatIntensity', () => {
  it('buckets 0–4 relative to the max', () => {
    expect(heatIntensity(0, 20)).toBe(0);
    expect(heatIntensity(4, 20)).toBe(1);
    expect(heatIntensity(9, 20)).toBe(2);
    expect(heatIntensity(14, 20)).toBe(3);
    expect(heatIntensity(20, 20)).toBe(4);
    expect(heatIntensity(5, 0)).toBe(0);
  });
});

describe('accuracyTrend', () => {
  it('computes daily and 7-day rolling accuracy', () => {
    const stats = [stat('2026-09-28', 10, 8), stat('2026-09-27', 10, 6)];
    const trend = accuracyTrend(stats, 30, new Date('2026-09-28T10:00:00'));
    expect(trend).toHaveLength(30);
    const last = trend[29]!;
    expect(last.accuracy).toBe(80);
    expect(last.rolling7).toBe(70);
    expect(trend[0]?.accuracy).toBeNull();
    expect(trend[0]?.rolling7).toBeNull();
  });
});

describe('sevenDayTrendArrow', () => {
  it('compares the last 7 days to the previous 7', () => {
    const stats: ReturnType<typeof emptyDailyStat>[] = [];
    for (let i = 0; i < 7; i++) {
      const d = `2026-09-${22 + i}`;
      stats.push(stat(d, 10, 9)); // recent week: 90%
    }
    for (let i = 0; i < 7; i++) {
      const d = `2026-09-${15 + i}`;
      stats.push(stat(d, 10, 5)); // previous week: 50%
    }
    expect(sevenDayTrendArrow(stats, new Date('2026-09-28T10:00:00'))).toBe('up');
    expect(sevenDayTrendArrow([], new Date('2026-09-28T10:00:00'))).toBe('flat');
  });
});

describe('daysStudiedThisWeek', () => {
  it('counts Mon–Sun days with any activity', () => {
    // 2026-09-28 is a Monday.
    const stats = [stat('2026-09-28', 5, 4), stat('2026-09-30', 0, 0, 900), stat('2026-09-21', 10, 8)];
    expect(daysStudiedThisWeek(stats, new Date('2026-09-28T10:00:00'))).toBe(2);
  });
});

describe('chapterSignals', () => {
  it('counts raw attempts and weights the last 30 days double', () => {
    const now = new Date('2026-09-28T10:00:00');
    const signals = chapterSignals(
      [
        // 8 old wrong (weight 1), 4 recent correct (weight 2)
        ...Array.from({ length: 8 }, () => ({
          correct: false,
          timestamp: '2026-01-01T10:00:00.000Z',
          chapter: 'Laws of Motion',
          subject: 'physics',
        })),
        ...Array.from({ length: 4 }, () => ({
          correct: true,
          timestamp: '2026-09-20T10:00:00.000Z',
          chapter: 'Laws of Motion',
          subject: 'physics',
        })),
      ],
      new Map([['Laws of Motion', '2026-09-10T10:00:00.000Z']]),
      now,
    );
    expect(signals).toHaveLength(1);
    expect(signals[0]?.attempts).toBe(12);
    // weighted: 8 correct-weight out of 16 total = 0.5
    expect(signals[0]?.accuracy).toBe(0.5);
    expect(signals[0]?.lastRevisedAt).toBe('2026-09-10T10:00:00.000Z');
  });

  it('returns null lastRevisedAt for never-revised chapters', () => {
    const signals = chapterSignals(
      [{ correct: true, timestamp: new Date().toISOString(), chapter: 'C', subject: 'physics' }],
      new Map(),
    );
    expect(signals[0]?.lastRevisedAt).toBeNull();
  });
});
