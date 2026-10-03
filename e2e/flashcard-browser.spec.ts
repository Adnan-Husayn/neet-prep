import { expect, test } from '@playwright/test';
import { freshLoginAsTestUser, idbGetAll } from './helpers';

type Card = { id: string; front: string; suspended?: boolean; tags?: string[]; deckId: string };

test.describe('flashcard browser', () => {
  test('search, select many, tag, suspend and delete', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards/browse');
    await expect(page.getByText('830 of 830 cards')).toBeVisible({ timeout: 15_000 });

    const search = page.getByLabel('Search cards');
    await search.fill('deck:"Laws of Motion"');
    await expect(page.getByText('10 of 830 cards')).toBeVisible();
    await search.fill('deck:"Laws of Motion" friction');
    await expect(page.getByText(/^[1-9]\d? of 830 cards$/)).toBeVisible();

    // A mistake in the query is explained, not silently empty.
    await search.fill('is:wibble');
    await expect(page.getByRole('alert')).toContainText(/Unknown "is:wibble"/);

    await search.fill('deck:"Laws of Motion"');
    await expect(page.getByText('10 of 830 cards')).toBeVisible();
    await page.getByLabel('Select all matching cards').check();
    await expect(page.getByText('10 selected')).toBeVisible();

    await page.getByRole('button', { name: /^suspend$/i }).click();
    await expect.poll(async () => (await idbGetAll<Card>(page, 'flashcards')).filter((c) => c.suspended).length).toBe(10);

    await page.getByRole('button', { name: /tags…/i }).click();
    await page.getByLabel(/tags \(space separated\)/i).fill('mechanics formula');
    await page.getByRole('button', { name: /^add tags$/i }).click();
    await expect.poll(async () => (await idbGetAll<Card>(page, 'flashcards')).filter((c) => c.tags?.includes('formula')).length).toBe(10);

    await page.getByRole('button', { name: /clear selection/i }).click();
    await search.fill('tag:formula is:suspended');
    await expect(page.getByText('10 of 830 cards')).toBeVisible();

    // Delete them all.
    await page.getByLabel('Select all matching cards').check();
    await page.getByRole('button', { name: /^delete…$/i }).click();
    await page.getByRole('button', { name: /^delete cards$/i }).click();
    await expect.poll(async () => (await idbGetAll<Card>(page, 'flashcards')).length).toBe(820);
    await expect(page.getByText('No cards match this search.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('add a cloze note and edit a card from the browser', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards/browse');
    await expect(page.getByText('830 of 830 cards')).toBeVisible({ timeout: 15_000 });

    await page.getByRole('button', { name: /^add card$/i }).click();
    await page.getByRole('radio', { name: /^cloze$/i }).click();
    await page.getByLabel('Text', { exact: true }).fill('The {{c1::sinoatrial node}} is the {{c2::pacemaker}} of the heart.');
    await page.getByLabel('Tags', { exact: true }).fill('cardio');
    await page.getByRole('button', { name: /add 2 cards/i }).click();

    const search = page.getByLabel('Search cards');
    await search.fill('tag:cardio');
    await expect(page.getByText('2 of 832 cards')).toBeVisible();
    await expect(page.getByText('The [...] is the pacemaker of the heart.')).toBeVisible();

    // Open a card, change its text, save.
    await page.getByRole('button', { name: /edit card: the \[\.\.\.\] is the pacemaker/i }).click();
    await page.getByLabel('Front', { exact: true }).fill('Edited cloze front');
    await page.getByRole('button', { name: /save changes/i }).click();
    await search.fill('"Edited cloze front"');
    await expect(page.getByText('1 of 832 cards')).toBeVisible();

    // Reversed notes make two cards.
    await page.getByRole('button', { name: /^add card$/i }).click();
    await page.getByRole('radio', { name: /reversed/i }).click();
    await page.getByLabel('Front', { exact: true }).fill('Capital of France');
    await page.getByLabel('Back', { exact: true }).fill('Paris');
    await page.getByRole('button', { name: /add 2 cards/i }).click();
    await search.fill('paris');
    await expect(page.getByText('2 of 834 cards')).toBeVisible();
  });

  test('the deck page opens the browser on that deck', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards');
    await page.getByRole('link', { name: /Laws of Motion/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Laws of Motion' })).toBeVisible();
    await page.getByRole('button', { name: /^browse$/i }).click();
    await expect(page.getByLabel('Search cards')).toHaveValue('deck:"Laws of Motion"');
    await expect(page.getByText('10 of 830 cards')).toBeVisible({ timeout: 15_000 });
  });
});
