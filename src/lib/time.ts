/**
 * Local-time date helpers. Day boundary = local midnight (spec Section 20).
 * All "day" keys are local YYYY-MM-DD strings.
 */

export function toLocalDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function localDateKeyOf(isoTimestamp: string): string {
  return toLocalDateKey(new Date(isoTimestamp));
}

export function addDaysToKey(dateKey: string, days: number): string {
  const parts = dateKey.split('-').map(Number);
  const y = parts[0] ?? 1970;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toLocalDateKey(dt);
}

/** Parse a YYYY-MM-DD key into [year, month, day] with safe fallbacks. */
function parseKey(key: string): [number, number, number] {
  const parts = key.split('-').map(Number);
  return [parts[0] ?? 1970, parts[1] ?? 1, parts[2] ?? 1];
}

/** Whole days between two local date keys (b - a). */
export function daysBetween(aKey: string, bKey: string): number {
  const [ay, am, ad] = parseKey(aKey);
  const [by, bm, bd] = parseKey(bKey);
  const a = new Date(ay, am - 1, ad);
  const b = new Date(by, bm - 1, bd);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** ISO week id like "2026-W39" (Monday-start), for the weekly streak freeze. */
export function isoWeekId(d: Date = new Date()): string {
  const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (dt.getDay() + 6) % 7; // Monday = 0
  dt.setDate(dt.getDate() - day + 3); // Thursday of this week
  const firstThursday = new Date(dt.getFullYear(), 0, 4);
  const fday = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - fday + 3);
  const week = 1 + Math.round((dt.getTime() - firstThursday.getTime()) / (7 * 86_400_000));
  return `${dt.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** "x min ago", "3 h ago", "Yesterday", "12 May" — for "last studied" labels. */
export function relativeTime(isoTimestamp: string, now: Date = new Date()): string {
  const then = new Date(isoTimestamp).getTime();
  const diffSec = Math.max(0, Math.floor((now.getTime() - then) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(isoTimestamp).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
