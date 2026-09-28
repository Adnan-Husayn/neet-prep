import { expect, test } from '@playwright/test';
import { freshLogin, idbCount, idbGetAll, localTodayKey } from './helpers';

/**
 * Batch C end-to-end flows, run in headless Chromium inside this VM
 * against a local server.
 *
 * 1. First launch → setup wizard → dashboard
 * 2. Practice session → answers land in heatmap, streak, Mistake Book
 * 3. Custom 10-question mock, refresh mid-test → score = correct×4 − incorrect
 * 4. Data persists after a full page reload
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

  // Start a Practice-mode session (20 questions, immediate feedback).
  await page.goto('/#/practice');
  await page.getByRole('button', { name: /^start$/i }).first().click();
  await expect(page.getByText(/question 1 of 20/i)).toBeVisible();

  // Answer 10 questions: pick option A, submit, advance.
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('1');
    await page.keyboard.press('Enter'); // submit
    await expect(page.getByText(/correct|incorrect/i).first()).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Enter'); // next question
    if (i < 9) await expect(page.getByText(new RegExp(`question ${i + 2} of 20`, 'i'))).toBeVisible();
  }

  // End early → results.
  await page.getByRole('button', { name: /^end$/i }).click();
  await expect(page.getByText(/session|results|summary/i).first()).toBeVisible({ timeout: 10_000 });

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
    await expect(page.getByText(/correct|incorrect/i).first()).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Enter');
  }
  expect(await idbCount(page, 'attempts')).toBe(3);

  // Full reload: still signed in, data intact.
  await page.reload();
  await expect(page.getByText(/good (morning|afternoon|evening|night), E2E/i).first()).toBeVisible({
    timeout: 30_000,
  });
  expect(await idbCount(page, 'attempts')).toBe(3);
  const stats = await idbGetAll<{ date: string; questionsAttempted: number }>(page, 'dailyStats');
  expect(stats.find((s) => s.date === localTodayKey())?.questionsAttempted).toBe(3);
});
