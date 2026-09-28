import { describe, expect, it } from 'vitest';
import { isHotspotHit, labelAt, mcqOptions, toPercentCoords, HOTSPOT_TOLERANCE } from '../diagrams';
import type { Diagram, DiagramLabel } from '@/types/content';

const label = (overrides: Partial<DiagramLabel> = {}): DiagramLabel => ({
  id: 'l1', x: 50, y: 50, text: 'Nucleus', ...overrides,
});

function diagram(): Diagram {
  return {
    id: 'd1', title: 'Cell', category: 'biology',
    svg: '<svg/>',
    labels: [
      label({ id: 'a', text: 'Nucleus', x: 20, y: 20 }),
      label({ id: 'b', text: 'Mitochondria', x: 60, y: 60 }),
      label({ id: 'c', text: 'Ribosome', x: 80, y: 30 }),
    ],
    explanation: 'e', facts: [], linkedQuestionIds: [], isUserImport: false,
  };
}

describe('hotspot matching (spec Section 15)', () => {
  it('a click near the hotspot counts as a hit', () => {
    expect(isHotspotHit(label(), 52, 48)).toBe(true);
  });

  it('a click far away is a miss', () => {
    expect(isHotspotHit(label(), 90, 90)).toBe(false);
  });

  it('the tolerance boundary is inclusive', () => {
    expect(isHotspotHit(label(), 50 + HOTSPOT_TOLERANCE, 50)).toBe(true);
    expect(isHotspotHit(label(), 50 + HOTSPOT_TOLERANCE + 0.1, 50)).toBe(false);
  });

  it('labelAt returns the first matching label', () => {
    const d = diagram();
    expect(labelAt(d.labels, 61, 59)?.id).toBe('b');
    expect(labelAt(d.labels, 5, 95)).toBeNull();
  });
});

describe('percent coordinates', () => {
  it('maps client coords to 0–100 and clamps', () => {
    const rect = { left: 100, top: 50, width: 200, height: 100 };
    expect(toPercentCoords(rect, 200, 100)).toEqual({ x: 50, y: 50 });
    expect(toPercentCoords(rect, 50, 40)).toEqual({ x: 0, y: 0 });
    expect(toPercentCoords(rect, 400, 200)).toEqual({ x: 100, y: 100 });
  });
});

describe('MCQ options', () => {
  it('includes the correct text plus distractors, shuffled', () => {
    const opts = mcqOptions(diagram(), 'a', () => 0.9);
    expect(opts).toContain('Nucleus');
    expect(opts).toHaveLength(3); // only 3 labels exist
    expect(new Set(opts).size).toBe(opts.length);
  });

  it('caps at 4 options', () => {
    const d = diagram();
    d.labels = Array.from({ length: 8 }, (_, i) => label({ id: `l${i}`, text: `T${i}`, x: i * 10, y: 10 }));
    expect(mcqOptions(d, 'l0', () => 0.1)).toHaveLength(4);
  });
});
