import { expect, test } from '@playwright/test';
import { freshLoginAsTestUser, idbCount, idbGetAll, idbPut } from './helpers';

type Card = { id: string; deckId: string; front: string; status: string; suspended?: boolean; flag?: number; marked?: boolean; buriedUntil?: string };

async function openDeckSession(page: import('@playwright/test').Page, chapter: RegExp) {
  await page.goto('/#/flashcards');
  await page.getByRole('link', { name: chapter }).first().click();
  await page.getByRole('button', { name: /study now/i }).click();
  await page.getByRole('button', { name: /show answer/i }).waitFor();
}

test.describe('flashcard session, Anki style', () => {
  test('undo, mark, flag, edit and suspend from the keyboard', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await freshLoginAsTestUser(page);
    await openDeckSession(page, /Laws of Motion/);

    // Answer one card: it is written to the review log.
    const first = (await page.locator('p.text-lg').first().textContent())!;
    await page.keyboard.press('Space');
    await page.keyboard.press('3');
    await expect.poll(() => idbCount(page, 'reviewLog')).toBe(1);
    await expect(page.getByRole('button', { name: /undo/i })).toBeVisible();

    // Z takes it back: the same card returns, the log entry is gone.
    await page.keyboard.press('z');
    await expect.poll(() => idbCount(page, 'reviewLog')).toBe(0);
    await expect(page.getByText(first, { exact: true })).toBeVisible();

    // Mark (*), flag (Ctrl+1) and edit (E) the card.
    await page.keyboard.press('*');
    await page.keyboard.press('Control+1');
    await expect.poll(async () => {
      const c = (await idbGetAll<Card>(page, 'flashcards')).find((x) => x.front === first);
      return `${c?.marked}-${c?.flag}`;
    }).toBe('true-1');
    await page.keyboard.press('e');
    await page.getByLabel('Front').fill('Edited front text');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText('Edited front text')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeHidden();

    // @ suspends and moves on to another card.
    await page.keyboard.press('@');
    await expect.poll(async () => (await idbGetAll<Card>(page, 'flashcards')).filter((c) => c.suspended).length).toBe(1);
    await expect(page.getByText('Edited front text')).toBeHidden();
    await expect(page.getByRole('button', { name: /show answer/i })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the new-card limit for the day stops the session, and says why', async ({ page }) => {
    await freshLoginAsTestUser(page);
    const [settings] = await idbGetAll<Record<string, unknown>>(page, 'settings');
    await idbPut(page, 'settings', [{ ...settings, flashcardsNewPerDay: 2 }]);
    await page.reload();
    await openDeckSession(page, /Laws of Motion/);

    // Two new cards use up the limit; they then return as learning cards (10 min step) and graduate.
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Space');
      await page.getByRole('group', { name: /rate your recall/i }).waitFor();
      await page.keyboard.press('3');
      await expect.poll(() => idbCount(page, 'reviewLog')).toBe(i + 1);
    }
    await expect(page.getByRole('heading', { name: /session complete/i })).toBeVisible();
    await expect(page.getByText(/today’s limit of 2 is reached/i)).toBeVisible();
  });

  test('burying a card hides it and its siblings until tomorrow', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await openDeckSession(page, /Laws of Motion/);
    const first = (await page.locator('p.text-lg').first().textContent())!;
    await page.getByRole('button', { name: /^bury$/i }).click();
    await expect.poll(async () => (await idbGetAll<Card>(page, 'flashcards')).filter((c) => c.buriedUntil).length).toBe(1);
    await expect(page.getByText(first, { exact: true })).toBeHidden();
  });
});
