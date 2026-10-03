import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { freshLogin } from './helpers';

/**
 * Phase 16 accessibility audit: axe-core scans on the key surfaces.
 * Serious and critical violations fail the run.
 */
const PAGES = [
  { name: 'dashboard', url: '/#/' },
  { name: 'practice', url: '/#/practice' },
  { name: 'syllabus', url: '/#/syllabus' },
  { name: 'flashcards', url: '/#/flashcards' },
  { name: 'flashcard browser', url: '/#/flashcards/browse' },
  { name: 'flashcard stats', url: '/#/flashcards/stats' },
  { name: 'notes', url: '/#/notes' },
  { name: 'analytics', url: '/#/analytics' },
  { name: 'planner', url: '/#/planner' },
  { name: 'settings', url: '/#/settings' },
];

test('axe: no serious/critical violations on key pages', async ({ page }) => {
  const problems: string[] = [];

  // Pre-auth surfaces: login page.
  await page.goto('/#/login');
  await page.waitForTimeout(800);
  const loginResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  for (const v of loginResults.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
    problems.push(`login: [${v.impact}] ${v.id} — ${v.help}`);
  }

  await freshLogin(page, 'A11y');
  for (const p of PAGES) {
    await page.goto(p.url);
    // Let the page settle (data loads are async).
    await page.waitForTimeout(1200);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    for (const v of bad) {
      problems.push(
        `${p.name}: [${v.impact}] ${v.id} — ${v.help} (${v.nodes.length} node(s): ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')})`,
      );
    }
  }
  expect(problems.join('\n')).toBe('');
});
