import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { freshLoginAsTestUser, idbGetAll } from './helpers';

const fixture = (n: string) => new URL(`../src/lib/__tests__/fixtures/${n}`, import.meta.url);

test.describe('Anki import and scheduling', () => {
  test('imports a real .apkg, keeps the decks, and studies with Anki-style steps', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));

    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards');
    await page.getByRole('button', { name: /import from anki/i }).click();
    await page.locator('#anki-file').setInputFiles(fixture('anki-modern.apkg').pathname);
    await page.getByRole('checkbox', { name: /keep my anki review progress/i }).click(); // off → all new
    await page.getByRole('button', { name: /^import$/i }).click();
    await expect(page.getByRole('status')).toContainText('Imported 7 cards into 2 decks', { timeout: 30_000 });
    await expect(page.getByRole('status')).toContainText('1 empty card');
    await page.getByRole('button', { name: /^done$/i }).click();

    const cards = await idbGetAll<{ id: string; deckId: string; front: string; status: string }>(page, 'flashcards');
    expect(cards.filter((c) => c.deckId.startsWith('anki-deck-'))).toHaveLength(7);

    // Importing the same file again adds nothing.
    await page.getByRole('button', { name: /import from anki/i }).click();
    await page.locator('#anki-file').setInputFiles(fixture('anki-modern.apkg').pathname);
    await page.getByRole('button', { name: /^import$/i }).click();
    await expect(page.getByRole('status')).toContainText('Imported 0 cards');
    await expect(page.getByRole('status')).toContainText('7 already here');
    await page.getByRole('button', { name: /^done$/i }).click();

    // Study the imported Physics deck (one card): captions match Anki's defaults.
    await page.getByRole('link', { name: /NEET::Physics/ }).click();
    await page.getByRole('button', { name: /study now/i }).click();
    await expect(page).toHaveURL(/flashcards\/anki-deck-[a-z0-9]+\/study/);
    await expect(page.getByText('Image card [image]')).toBeVisible();
    await page.getByRole('button', { name: /show answer/i }).waitFor();
    await page.keyboard.press('Space');
    const group = page.getByRole('group', { name: /rate your recall/i });
    await expect(group).toContainText('1m');
    await expect(group).toContainText('6m');
    await expect(group).toContainText('10m');
    await expect(group).toContainText('4d');

    // Again → the only card comes straight back (learning step), then Good, Good graduates it.
    await page.keyboard.press('1');
    await expect(page.getByText(/Learning 1/)).toBeVisible();
    await expect(group).toBeHidden();
    await page.keyboard.press('Space');
    await expect(group).toContainText('10m'); // step 2 next: Good → 10m
    await page.keyboard.press('3');
    await expect(group).toBeHidden();
    await page.keyboard.press('Space');
    await expect(group).toBeVisible();
    await page.keyboard.press('3'); // last step passed → graduates
    await expect(page.getByRole('heading', { name: /session complete/i })).toBeVisible();

    const after = (await idbGetAll<{ front: string; status: string; intervalDays: number; dueAt?: number }>(page, 'flashcards'))
      .find((c) => c.front.startsWith('Image card'))!;
    expect(after).toMatchObject({ status: 'review', intervalDays: 1 });
    expect(after.dueAt).toBeUndefined();
    expect(errors).toEqual([]);
  });

  test('keeps Anki review progress and imports a plain-text export', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards');
    await page.getByRole('button', { name: /import from anki/i }).click();
    await page.locator('#anki-file').setInputFiles(fixture('anki-legacy.apkg').pathname);
    await page.getByRole('button', { name: /^import$/i }).click();
    await expect(page.getByRole('status')).toContainText('Imported 7 cards', { timeout: 30_000 });
    await page.getByRole('button', { name: /^done$/i }).click();
    const cards = await idbGetAll<{ status: string; intervalDays: number; easeFactor: number; lapses?: number }>(page, 'flashcards');
    expect(cards.find((c) => c.status === 'mastered' && c.intervalDays === 30)).toMatchObject({ easeFactor: 2.3, lapses: 2 });

    await page.getByRole('button', { name: /import from anki/i }).click();
    await page.locator('#anki-file').setInputFiles({
      name: 'lipids.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('#separator:tab\n#html:true\nCholesterol is a<br>?\tSteroid\nHDL means\tHigh-density lipoprotein\n'),
    });
    await page.getByLabel(/deck name/i).fill('Lipids');
    await page.getByRole('button', { name: /^import$/i }).click();
    await expect(page.getByRole('status')).toContainText('Imported 2 cards into 1 deck');
    await page.getByRole('button', { name: /^done$/i }).click();
    await expect(page.getByRole('link', { name: /Lipids/ })).toBeVisible();
  });

  test('a bad file shows a clear error and changes nothing', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/flashcards');
    const before = (await idbGetAll(page, 'flashcards')).length;
    await page.getByRole('button', { name: /import from anki/i }).click();
    await page.locator('#anki-file').setInputFiles({ name: 'x.apkg', mimeType: 'application/zip', buffer: Buffer.from('not a zip') });
    await page.getByRole('button', { name: /^import$/i }).click();
    await expect(page.getByRole('alert')).toContainText(/not a valid Anki package/i);
    expect((await idbGetAll(page, 'flashcards')).length).toBe(before);
  });

  test('scheduling options save and drive the study buttons', async ({ page }) => {
    await freshLoginAsTestUser(page);
    await page.goto('/#/settings');
    await page.getByLabel(/^learning steps/i).fill('2 20');
    await page.getByLabel(/easy interval/i).fill('7');
    await page.getByRole('button', { name: /save scheduling/i }).click();
    await expect(page.getByText('Saved.').last()).toBeVisible();
    await page.goto('/#/flashcards');
    await page.getByRole('button', { name: /study all due/i }).click();
    await page.getByRole('button', { name: /show answer/i }).waitFor();
    await page.keyboard.press('Space');
    const group = page.getByRole('group', { name: /rate your recall/i });
    await expect(group).toContainText('2m');
    await expect(group).toContainText('7d');
  });
});
