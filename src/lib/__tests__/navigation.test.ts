import { describe, expect, it } from 'vitest';
import { NAV_ITEMS, navItemForPath } from '@/lib/navigation';

describe('navigation config', () => {
  it('has one entry per planned section (15 sections)', () => {
    expect(NAV_ITEMS).toHaveLength(15);
  });

  it('has unique paths and labels', () => {
    const paths = NAV_ITEMS.map((i) => i.path);
    const labels = NAV_ITEMS.map((i) => i.label);
    expect(new Set(paths).size).toBe(paths.length);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('assigns every section a valid development phase (1–16)', () => {
    for (const item of NAV_ITEMS) {
      expect(
        Number.isInteger(item.phase) && item.phase >= 1 && item.phase <= 16,
        `${item.label} has invalid phase ${item.phase}`,
      ).toBe(true);
      expect(item.blurb.length, `${item.label} needs a blurb`).toBeGreaterThan(0);
      expect(item.planned.length, `${item.label} needs planned features`).toBeGreaterThan(0);
    }
  });

  it('exposes exactly 4 bottom-nav items plus More', () => {
    const bottom = NAV_ITEMS.filter((i) => i.bottomNav);
    expect(bottom.map((i) => i.path).sort()).toEqual(['/', '/mocks', '/practice', '/pyq']);
  });

  it('resolves the dashboard for the root path', () => {
    expect(navItemForPath('/')?.label).toBe('Dashboard');
    expect(navItemForPath('/nope')).toBeUndefined();
  });
});
