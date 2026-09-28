import { expect, test } from '@playwright/test';
import { answerPracticeQuestions, freshLogin, idbCount, idbGetAll, localTodayKey } from './helpers';

/**
 * Batch C end-to-end flows, run in headless Chromium inside this VM
 * against a local server.
 *
 * 1. First launch → setup wizard → dashboard
 * 2. Practice session → answers land in heatmap, streak, Mistake Book
 * 3. Custom 10-question mock, refresh mid-test → score = correct×4 − incorrect
 * 4. Data persists after a full page reload
 * 5. Export (.zip) → reset → import → data is fully restored (Phase 15)
 * 6. JSON export still imports; a broken ZIP is rejected
 */

test('first launch → setup wizard → dashboard', async ({ page }) => {
  await freshLogin(page, 'E2E');

  // Dashboard is up with the user's name and the core sections.
  await expect(page.getByText(/good (morning|afternoon|evening|night), E2E/i).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /practice/i }).first()).toBeVisible();
  await expect(page.getByText(/study streak/i)).toBeVisible();

  await page.screenshot({ path: 'e2e/screenshots/dashboard.png' });
});

test('practice answers appear in heatmap, streak and Mistake Book', async ({ page }) => {
  await freshLogin(page, 'E2E');
  const today = localTodayKey();

  // Start a Practice-mode session (20 questions, immediate feedback) and
  // answer 10 questions: pick option A, submit, advance.
  await answerPracticeQuestions(page, 10);

  // Raw records: exactly 10 attempts, and the daily aggregate folded them.
  expect(await idbCount(page, 'attempts')).toBe(10);
  const stats = await idbGetAll<{ date: string; questionsAttempted: number }>(page, 'dailyStats');
  const todayStat = stats.find((s) => s.date === today);
  expect(todayStat?.questionsAttempted).toBe(10);

  // Dashboard: heatmap cell, streak card, and today's question count.
  await page.goto('/#/');
  await expect(
    page.getByRole('group', { name: /daily activity cells/i }).getByLabel(new RegExp(`${today}: 10 questions`, 'i')),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/day now/i)).toBeVisible(); // streak card: "1 day now"
  await expect(page.getByText('10', { exact: true }).first()).toBeVisible();

  // Mistake Book: answering "A" for everything guarantees wrong answers
  // (correct answers are spread across A–D), and they land automatically.
  const mistakes = await idbGetAll(page, 'mistakes');
  expect(mistakes.length).toBeGreaterThan(0);
  await page.goto('/#/mistakes');
  await expect(page.getByText(/mistake/i).first()).toBeVisible();
});

test('custom 10-question mock survives refresh; score = correct×4 − incorrect', async ({ page }) => {
  await freshLogin(page, 'Mock');

  // Build a custom 10-question mock.
  await page.goto('/#/mocks/new');
  await page.getByRole('radio', { name: /custom/i }).click();
  await page.getByLabel(/questions \(max/i).fill('10');
  await page.getByRole('button', { name: /start mock/i }).click();
  await expect(page.getByText(/question 1 of 10/i)).toBeVisible({ timeout: 15_000 });
  const mockUrl = page.url();
  expect(mockUrl).toMatch(/#\/mocks\/[0-9a-f-]{36}$/);

  // Answer the first 3 questions via the option radios + palette navigation.
  for (let i = 0; i < 3; i++) {
    await page
      .getByRole('radiogroup', { name: new RegExp(`options for question ${i + 1}`, 'i') })
      .getByRole('radio')
      .first()
      .click();
    await page.getByRole('button', { name: new RegExp(`^question ${i + 2}:`, 'i') }).click();
    await expect(page.getByText(new RegExp(`question ${i + 2} of 10`, 'i'))).toBeVisible();
  }

  // Refresh mid-test: the test resumes from IndexedDB at the same URL.
  // (The exam autosaves on a 500ms debounce, so let it flush first.)
  await expect(page.getByRole('button', { name: /^question 3: answered/i })).toBeVisible();
  await page.waitForTimeout(900);
  await page.reload();
  await expect(page.getByText(/question \d+ of 10/i)).toBeVisible({ timeout: 15_000 });
  expect(page.url()).toBe(mockUrl);
  const answeredLabels = await page
    .getByRole('button', { name: /^question \d+: answered/i })
    .count();
  expect(answeredLabels).toBe(3);

  // Answer the remaining 7 (after the reload the exam reopens on question 1,
  // so navigate to each question via the palette first).
  for (let i = 3; i < 10; i++) {
    await page.getByRole('button', { name: new RegExp(`^question ${i + 1}:`, 'i') }).click();
    await expect(page.getByText(new RegExp(`question ${i + 1} of 10`, 'i'))).toBeVisible();
    await page
      .getByRole('radiogroup', { name: new RegExp(`options for question ${i + 1}`, 'i') })
      .getByRole('radio')
      .first()
      .click();
  }

  // Submit (with confirmation) and check the marking formula.
  await page.getByRole('button', { name: /^submit$/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/submit the test/i)).toBeVisible();
  await dialog.getByRole('button', { name: /submit test/i }).click();
  await expect(page).toHaveURL(/#\/mocks\/[0-9a-f-]{36}\/result$/, { timeout: 15_000 });
  await expect(page.getByText(/correct/i).first()).toBeVisible();

  const mocks = await idbGetAll<{
    status: string;
    result: { score: number; correct: number; incorrect: number } | null;
  }>(page, 'mocks');
  const done = mocks.find((m) => m.status === 'completed');
  expect(done).toBeDefined();
  expect(done!.result).not.toBeNull();
  const r = done!.result!;
  expect(r.score).toBe(r.correct * 4 - r.incorrect);

  await page.screenshot({ path: 'e2e/screenshots/mock-result.png', fullPage: true });

  // Analytics renders with the new data. The mock's 10 questions count
  // toward the streak — it must not be stale here.
  await page.goto('/#/analytics');
  await expect(page.getByText(/analytics/i).first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('1d', { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'e2e/screenshots/analytics.png', fullPage: true });
});

test('data persists after a full page reload', async ({ page }) => {
  await freshLogin(page, 'E2E');

  // Create a little activity: 3 practice answers.
  await page.goto('/#/practice');
  await page.getByRole('button', { name: /^start$/i }).first().click();
  await expect(page.getByText(/question 1 of 20/i)).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Correct', { exact: true }).first()).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Enter');
    if (i < 2) await expect(page.getByText(new RegExp(`question ${i + 2} of 20`, 'i'))).toBeVisible();
  }
  await expect.poll(() => idbCount(page, 'attempts'), { timeout: 10_000 }).toBe(3);

  // Full reload: still signed in, data intact.
  await page.reload();
  await expect(page.getByText(/good (morning|afternoon|evening|night), E2E/i).first()).toBeVisible({
    timeout: 30_000,
  });
  expect(await idbCount(page, 'attempts')).toBe(3);
  const stats = await idbGetAll<{ date: string; questionsAttempted: number }>(page, 'dailyStats');
  expect(stats.find((s) => s.date === localTodayKey())?.questionsAttempted).toBe(3);
});

test('export → reset → import → data is fully restored', async ({ page }) => {
  await freshLogin(page, 'Backup');
  const today = localTodayKey();

  // Generate real activity: 5 practice answers + a note.
  await answerPracticeQuestions(page, 5);
  expect(await idbCount(page, 'attempts')).toBe(5);
  await page.goto('/#/notes?new=1');
  await page.getByLabel(/title/i).fill('Backup me');
  await page.getByLabel(/body \(markdown\)/i).fill('Please survive the round-trip.');
  await page.getByRole('button', { name: /save note/i }).click();
  await expect.poll(() => idbCount(page, 'notes'), { timeout: 10_000 }).toBeGreaterThanOrEqual(1);

  // Export: capture the downloaded JSON.
  await page.goto('/#/settings');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /export backup \(\.zip\)/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^neet-prep-backup-\d{4}-\d{2}-\d{2}\.zip$/);
  const backupPath = await download.path();
  expect(backupPath).toBeTruthy();
  await expect(page.getByText(/backup downloaded/i)).toBeVisible();

  // Reset: explicit confirmation. The app returns to the setup wizard
  // (settings were wiped); skip it to reach an empty dashboard.
  await page.getByRole('button', { name: /reset all data/i }).click();
  const resetDialog = page.getByRole('dialog');
  await resetDialog.getByText(/i understand this permanently deletes/i).click();
  await expect(resetDialog.getByRole('button', { name: /^erase everything$/i })).toBeEnabled();
  await resetDialog.getByRole('button', { name: /^erase everything$/i }).click();
  await expect(page.getByText(/let's set up your prep/i)).toBeVisible({ timeout: 30_000 });
  expect(await idbCount(page, 'attempts')).toBe(0);
  await page.getByRole('button', { name: /skip for now/i }).click();
  // The wizard is gone (it was gating the #/settings route, which is why
  // we're still on Settings). Head to the dashboard to confirm it's empty.
  await page.goto('/#/');
  await expect(page.getByText(/your dashboard is waiting for its first data/i)).toBeVisible({
    timeout: 30_000,
  });

  // Import the backup we just exported (replace mode).
  await page.goto('/#/settings');
  await page.locator('input[type="file"]').setInputFiles(backupPath!);
  await expect(page.getByText(/\d+ records/i)).toBeVisible();
  await page.getByRole('button', { name: /^import backup$/i }).click();
  await expect(page.getByText(/restored \d+ records/i)).toBeVisible({ timeout: 15_000 });

  // After the automatic reload, everything is back: raw records,
  // aggregates, and the dashboard heatmap.
  await expect.poll(() => idbCount(page, 'attempts'), { timeout: 20_000 }).toBe(5);
  const stats = await idbGetAll<{ date: string; questionsAttempted: number }>(page, 'dailyStats');
  expect(stats.find((s) => s.date === today)?.questionsAttempted).toBe(5);
  const notes = await idbGetAll<{ title: string }>(page, 'notes');
  expect(notes.some((n) => n.title === 'Backup me')).toBe(true);

  await page.goto('/#/');
  await expect(
    page.getByRole('group', { name: /daily activity cells/i }).getByLabel(new RegExp(`${today}: 5 questions`, 'i')),
  ).toBeVisible({ timeout: 15_000 });
});

test('JSON export still imports; a broken ZIP is rejected with a clear error', async ({ page }) => {
  await freshLogin(page, 'Backup');
  await answerPracticeQuestions(page, 3);

  await page.goto('/#/settings');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /export as json/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
  await page.locator('input[type="file"]').setInputFiles((await download.path())!);
  await expect(page.getByText(/\d+ records/i)).toBeVisible();
  await page.getByRole('button', { name: /^cancel$/i }).click();

  await page.locator('input[type="file"]').setInputFiles({
    name: 'broken.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4, 5, 6]),
  });
  await expect(page.getByRole('alert')).toContainText(/zip file is damaged/i);
});
