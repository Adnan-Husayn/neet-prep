/**
 * Diagram practice helpers (spec Section 15), pure and unit tested.
 */

import type { Diagram, DiagramLabel } from '@/types/content';

/** Forgiving click radius in % of canvas size. */
export const HOTSPOT_TOLERANCE = 8;

/**
 * Did a click at (x, y) (percent coordinates) land on a label's hotspot?
 * Euclidean distance in percent-space, generous by design.
 */
export function isHotspotHit(label: DiagramLabel, x: number, y: number, tolerance = HOTSPOT_TOLERANCE): boolean {
  const dx = label.x - x;
  const dy = label.y - y;
  return Math.hypot(dx, dy) <= tolerance;
}

/** Which label (if any) did a click land on? First hit wins. */
export function labelAt(labels: DiagramLabel[], x: number, y: number, tolerance = HOTSPOT_TOLERANCE): DiagramLabel | null {
  return labels.find((l) => isHotspotHit(l, x, y, tolerance)) ?? null;
}

/** Convert a click event's client coords to percent coords of an element. */
export function toPercentCoords(
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  return {
    x: Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)),
    y: Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100)),
  };
}

/**
 * Build MCQ options for a label: the correct text plus up to 3 distractors
 * from the diagram's other labels, shuffled.
 */
export function mcqOptions(diagram: Diagram, labelId: string, rng: () => number = Math.random): string[] {
  const correct = diagram.labels.find((l) => l.id === labelId);
  if (!correct) return [];
  const others = diagram.labels.filter((l) => l.id !== labelId).map((l) => l.text);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [others[i], others[j]] = [others[j]!, others[i]!];
  }
  const options = [correct.text, ...others.slice(0, 3)];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j]!, options[i]!];
  }
  return options;
}
