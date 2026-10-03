import { expect, test } from '@playwright/test';
import { freshLogin } from './helpers';

/**
 * Full NMC NEET (UG) 2024 syllabus through the UI: every chapter is listed,
 * a chapter with no seeded content opens cleanly, the flashcard deck list is
 * not flooded with empty decks, and nothing logs a console error.
 */
test('full syllabus is browsable and new chapters open without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await freshLogin(page, 'Syllabus');

  await page.goto('/#/syllabus');
  // 83 chapters listed; 82 count toward progress (Digestion is out of syllabus).
  await expect(page.getByText(/0 of 82 chapters started/i)).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('a[href*="/syllabus/"]')).toHaveCount(83);
  for (const subject of ['physics', 'chemistry', 'botany', 'zoology']) {
    await expect(page.getByRole('region', { name: subject })).toBeVisible();
  }
  await expect(page.getByText('Not in current syllabus')).toHaveCount(1);

  // A chapter added by the expansion (no questions, flashcards or sheet yet).
  await page.getByRole('link', { name: /wave optics/i }).click();
  await expect(page.getByRole('heading', { name: /wave optics/i }).first()).toBeVisible();
  await expect(page.getByText(/Interference and Young's double-slit experiment/i)).toBeVisible();

  // Every chapter has flashcards, so every chapter has a deck.
  await page.goto('/#/flashcards');
  await expect(page.locator('a[aria-label*=" due, "]')).toHaveCount(83, { timeout: 15_000 });

  expect(errors).toEqual([]);
});
