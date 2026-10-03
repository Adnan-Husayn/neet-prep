import { expect, test } from '@playwright/test';
import { freshLoginAsTestUser } from './helpers';

const fixture = (n: string) => new URL(`../src/lib/__tests__/fixtures/${n}`, import.meta.url);

test.describe('flashcard decks, options and statistics', () => {
  test('chapter decks are grouped by subject and a subject can be studied together', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards');
    const physics = page.getByRole('region', { name: 'Physics' });
    await expect(physics).toContainText('28 decks');
    await expect(page.getByRole('region', { name: 'Zoology' })).toContainText('15 decks');
    // Collapse a subject: its decks leave the page.
    await physics.getByRole('button', { name: /^Physics/ }).click();
    await expect(physics.getByRole('link')).toHaveCount(0);
    await physics.getByRole('button', { name: /^Physics/ }).click();
    await expect(physics.getByRole('link')).toHaveCount(28);

    await page.getByRole('button', { name: 'Study Physics' }).click();
    await expect(page).toHaveURL(/flashcards\/study\?group=subject%3Aphysics/);
    await expect(page.getByRole('button', { name: /^Physics$/ })).toBeVisible(); // back button shows the scope
    await page.getByRole('button', { name: /show answer/i }).waitFor();
    await expect(page.getByText(/New 20/)).toBeVisible(); // the default daily new-card limit, across the whole subject
  });

  test('imported decks form a tree that can be studied from any level', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards');
    await page.getByRole('button', { name: /import from anki/i }).click();
    await page.locator('#anki-file').setInputFiles(fixture('anki-modern.apkg').pathname);
    await page.getByRole('button', { name: /^import$/i }).click();
    await expect(page.getByRole('status')).toContainText('Imported 7 cards');
    await page.getByRole('button', { name: /^done$/i }).click();

    const mine = page.getByRole('region', { name: 'My decks' });
    await expect(mine.getByText('NEET', { exact: true })).toBeVisible();
    await expect(mine.getByRole('link', { name: /NEET::Biology/ })).toBeVisible();
    await expect(mine.getByRole('link', { name: /NEET::Physics/ })).toBeVisible();
    await mine.getByRole('button', { name: 'Collapse NEET', exact: true }).click();
    await expect(mine.getByRole('link')).toHaveCount(0);
    await mine.getByRole('button', { name: 'Expand NEET', exact: true }).click();

    await mine.getByRole('button', { name: 'Study NEET', exact: true }).click();
    await expect(page.getByText('New 5')).toBeVisible(); // 7 imported cards: 5 still new (the Anki progress was kept)
  });

  test('custom study and deck options change a session without touching the settings', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards');
    await page.getByRole('link', { name: /Laws of Motion/ }).first().click();
    await expect(page).toHaveURL(/flashcards\/deck-phy-laws-of-motion/);

    // The deck's own limit: only 3 new cards a day.
    await page.getByRole('button', { name: /^options/i }).click();
    await page.getByLabel('New cards per day').fill('3');
    await page.getByRole('button', { name: /save options/i }).click();
    await page.getByRole('button', { name: /study now/i }).click();
    await page.getByRole('button', { name: /show answer/i }).waitFor();
    await expect(page.getByText('New 3')).toBeVisible();

    // Custom study adds to today's limit for one session.
    await page.getByRole('button', { name: /Laws of Motion/ }).first().click();
    await page.getByRole('button', { name: /custom study/i }).click();
    await page.getByLabel('Amount').fill('4');
    await page.getByRole('button', { name: /start studying/i }).click();
    await expect(page).toHaveURL(/extraNew=4/);
    await page.getByRole('button', { name: /show answer/i }).waitFor();
    await expect(page.getByText('New 7')).toBeVisible();
  });

  test('statistics show today’s answers', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards/stats');
    await expect(page.getByText('No cards studied today yet.')).toBeVisible({ timeout: 15_000 });

    await page.goto('/#/flashcards');
    await page.getByRole('link', { name: /Laws of Motion/ }).first().click();
    await expect(page).toHaveURL(/flashcards\/deck-phy-laws-of-motion/);
    await page.getByRole('button', { name: /study now/i }).click();
    await page.getByRole('button', { name: /show answer/i }).waitFor();
    await page.keyboard.press('Space');
    await page.getByRole('group', { name: /rate your recall/i }).waitFor();
    await page.keyboard.press('1');
    await expect(page.getByText(/Learning 1/)).toBeVisible();

    await page.goto('/#/flashcards/stats');
    const today = page.getByText('Today', { exact: true }).locator('xpath=ancestor::*[contains(@class,"rounded")][1]');
    await expect(today).toContainText('Answered');
    await expect(today).toContainText('1');
    await expect(page.getByText('New', { exact: true }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
