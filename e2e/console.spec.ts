import { expect, test } from '@playwright/test';
import { freshLogin } from './helpers';

/**
 * Phase 16 / Section 45: no console errors or React warnings on key pages.
 * Fails on `error` and on React warnings (forwardRef/Slot, keys, etc.).
 */
const PAGES = [
  '/#/login',
  '/#/',
  '/#/practice',
  '/#/syllabus',
  '/#/flashcards',
  '/#/flashcards/browse',
  '/#/flashcards/stats',
  '/#/notes',
  '/#/analytics',
  '/#/planner',
  '/#/settings',
];

test('console: no errors or React warnings on key pages', async ({ page }) => {
  const bad: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') {
      bad.push(`console.error @ ${page.url()}: ${m.text().slice(0, 200)}`);
    } else if (
      m.type() === 'warning' &&
      /forwardRef|Function components cannot be given refs|unique "key"|validateDOMNesting|Warning:/i.test(
        m.text(),
      )
    ) {
      bad.push(`react warning @ ${page.url()}: ${m.text().slice(0, 200)}`);
    }
  });
  page.on('pageerror', (e) => {
    bad.push(`pageerror @ ${page.url()}: ${String(e).slice(0, 200)}`);
  });

  // Login first (unauthenticated), then log in and walk the app.
  await page.goto('/#/login');
  await page.waitForTimeout(1500);
  await freshLogin(page, 'Console');
  for (const url of PAGES.slice(1)) {
    await page.goto(url);
    await page.waitForTimeout(1200);
  }
  expect(bad.join('\n')).toBe('');
});
