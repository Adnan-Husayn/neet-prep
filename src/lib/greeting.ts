/**
 * Pure helpers for the dashboard greeting (Phase 4 uses these with the
 * stored display name). Kept in lib/ so they are unit-testable.
 */

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

/** Local-time bucket for the greeting. Boundaries: 05:00 / 12:00 / 17:00 / 21:00. */
export function getTimeOfDay(date: Date = new Date()): TimeOfDay {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

/** e.g. "Good evening". The display name is appended by the UI in Phase 4. */
export function greetingFor(date: Date = new Date()): string {
  return `Good ${getTimeOfDay(date)}`;
}

/** Short supportive line shown under the greeting; rotates by day so it stays fresh. */
export function supportiveLine(date: Date = new Date()): string {
  const lines = [
    'Small steps, every day — that’s how toppers are made.',
    'Consistency beats intensity. Show up today.',
    'One more chapter closer to your white coat.',
    'Revise what’s weak, protect what’s strong.',
    'Focus on the process; the rank follows.',
    'Mistakes today are marks saved on exam day.',
    'Deep work now, easy recall later.',
  ];
  // Day-of-year rotation: stable within a day, no randomness.
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  return lines[dayOfYear % lines.length] as string;
}
