import { describe, expect, it } from 'vitest';
import { getTimeOfDay, greetingFor, supportiveLine } from '@/lib/greeting';

function at(hour: number): Date {
  const d = new Date(2026, 8, 28, 0, 0, 0);
  d.setHours(hour);
  return d;
}

describe('greeting', () => {
  it('buckets local time correctly at the boundaries', () => {
    expect(getTimeOfDay(at(4))).toBe('night');
    expect(getTimeOfDay(at(5))).toBe('morning');
    expect(getTimeOfDay(at(11))).toBe('morning');
    expect(getTimeOfDay(at(12))).toBe('afternoon');
    expect(getTimeOfDay(at(16))).toBe('afternoon');
    expect(getTimeOfDay(at(17))).toBe('evening');
    expect(getTimeOfDay(at(20))).toBe('evening');
    expect(getTimeOfDay(at(21))).toBe('night');
    expect(getTimeOfDay(at(0))).toBe('night');
  });

  it('builds the greeting string', () => {
    expect(greetingFor(at(9))).toBe('Good morning');
    expect(greetingFor(at(19))).toBe('Good evening');
  });

  it('returns a stable supportive line within a day and varies across days', () => {
    const dayA = new Date(2026, 8, 28, 9, 0);
    const dayALater = new Date(2026, 8, 28, 21, 30);
    const dayB = new Date(2026, 8, 29, 9, 0);
    expect(supportiveLine(dayA)).toBe(supportiveLine(dayALater));
    expect(typeof supportiveLine(dayB)).toBe('string');
    expect(supportiveLine(dayB).length).toBeGreaterThan(0);
    // 7 rotating lines — two consecutive days must differ
    expect(supportiveLine(dayB)).not.toBe(supportiveLine(dayA));
  });
});
