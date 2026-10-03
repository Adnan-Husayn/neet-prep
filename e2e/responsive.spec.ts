import { expect, test } from '@playwright/test';
import { freshLogin } from './helpers';

/**
 * Phase 16: responsive polish — no horizontal overflow at 390px on key pages.
 */
const PAGES = ['/#/', '/#/practice', '/#/syllabus', '/#/flashcards', '/#/flashcards/browse', '/#/flashcards/stats', '/#/notes', '/#/analytics', '/#/planner', '/#/settings'];

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('responsive: no horizontal overflow at 390px', async ({ page }) => {
  await freshLogin(page, 'Mobile');
  const overflowing: string[] = [];
  for (const url of PAGES) {
    await page.goto(url);
    await page.waitForTimeout(1000);
    const overflow = await page.evaluate(() => {
      const de = document.documentElement;
      return de.scrollWidth - de.clientWidth;
    });
    if (overflow > 1) overflowing.push(`${url}: ${overflow}px overflow`);
  }
  expect(overflowing.join('\n')).toBe('');
});
