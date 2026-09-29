import { expect, test } from '@playwright/test';
import { answerPracticeQuestions, freshLoginAsTestUser, idbGetAll, idbPut, localDateKey } from './helpers';

interface StoredMistake {
  id: string;
  questionId: string;
  correctAnswer: number;
  correctStreak: number;
  resolved: boolean;
  repetitions?: number;
  intervalDays?: number;
  dueDate?: string;
}

/**
 * Spaced repetition on the Mistake Book (SM-2), end to end through the UI,
 * signed in as the developer test user in a throw-away browser profile.
 */
test('mistakes come back on a spaced schedule: due queue, correct → later, wrong → tomorrow', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await freshLoginAsTestUser(page);
  const today = localDateKey(0);
  const tomorrow = localDateKey(1);

  // Answer A for everything: correct options are spread over A–D, so most answers
  // are wrong. Ten answers make "at least two mistakes" a practical certainty.
  await answerPracticeQuestions(page, 10);
  const mistakes = await idbGetAll<StoredMistake>(page, 'mistakes');
  expect(mistakes.length).toBeGreaterThanOrEqual(2);

  // Fresh mistakes are scheduled for tomorrow, so nothing is due yet.
  for (const m of mistakes) {
    expect(m.dueDate, m.id).toBe(tomorrow);
    expect(m.repetitions).toBe(1);
    expect(m.intervalDays).toBe(1);
  }
  await page.goto('/#/practice');
  await expect(page.getByLabel(/^Mistakes unavailable: None due today/i)).toContainText(tomorrow, {
    timeout: 15_000,
  });
  await page.goto('/#/mistakes');
  await expect(page.getByTestId('mistakes-due-summary')).toHaveText('Nothing due today', { timeout: 15_000 });
  await expect(page.getByRole('button', { name: /review due mistakes/i })).toBeDisabled();

  // Make exactly one mistake due today (the rest stay due tomorrow), as if it
  // had last been practised yesterday: one counting answer per day, so a
  // same-day correct answer would otherwise be ignored.
  const target = mistakes[0]!;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  await idbPut(page, 'mistakes', [{ ...target, dueDate: today, lastPracticedAt: yesterday.toISOString() }]);
  await page.reload();
  await expect(page.getByTestId('mistakes-due-summary')).toHaveText('1 due for review today', {
    timeout: 15_000,
  });
  await expect(page.getByText('Due today', { exact: true })).toHaveCount(1);

  // The dashboard recommends reviewing it: either as a plan task, or (when the
  // day's plan was generated before the mistake existed) under "Suggested for you".
  await page.goto('/#/');
  await expect(page.getByText(/today's plan/i).first()).toBeVisible({ timeout: 15_000 });
  const suggested = page.getByRole('button', { name: /suggested for you/i });
  if (await suggested.count()) await suggested.click();
  await expect(page.getByText('Review your due mistakes')).toBeVisible({ timeout: 15_000 });

  // Review it, answering correctly.
  await page.goto('/#/mistakes');
  await page.getByRole('button', { name: /review due mistakes/i }).click();
  await expect(page.getByText(/question 1 of 1/i)).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press(String(target.correctAnswer + 1));
  await page.keyboard.press('Enter');
  await expect(page.getByText('Correct', { exact: true }).first()).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /^end$/i }).click();
  await expect(page.getByText(/session|results|summary/i).first()).toBeVisible({ timeout: 10_000 });

  // SM-2: correct on a due mistake → 6 days out; not resolved after one correct day.
  let after = (await idbGetAll<StoredMistake>(page, 'mistakes')).find((m) => m.id === target.id)!;
  expect(after.correctStreak).toBe(1);
  expect(after.resolved).toBe(false);
  expect(after.repetitions).toBe(2);
  expect(after.intervalDays).toBe(6);
  expect(after.dueDate).toBe(localDateKey(6));

  await page.goto('/#/mistakes');
  await expect(page.getByTestId('mistakes-due-summary')).toHaveText('Nothing due today', { timeout: 15_000 });

  // Due again, this time answered wrong → back to tomorrow, streak reset.
  await idbPut(page, 'mistakes', [{ ...after, dueDate: today }]);
  await page.reload();
  await expect(page.getByTestId('mistakes-due-summary')).toHaveText('1 due for review today', {
    timeout: 15_000,
  });
  await page.getByRole('button', { name: /review due mistakes/i }).click();
  await expect(page.getByText(/question 1 of 1/i)).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press(String(((target.correctAnswer + 1) % 4) + 1)); // any wrong option
  await page.keyboard.press('Enter');
  await expect(page.getByText('Your answer', { exact: true })).toBeVisible({ timeout: 10_000 }); // marks the wrong pick
  await page.getByRole('button', { name: /^end$/i }).click();
  await expect(page.getByText(/session|results|summary/i).first()).toBeVisible({ timeout: 10_000 });

  after = (await idbGetAll<StoredMistake>(page, 'mistakes')).find((m) => m.id === target.id)!;
  expect(after.correctStreak).toBe(0);
  expect(after.repetitions).toBe(0);
  expect(after.intervalDays).toBe(1);
  expect(after.dueDate).toBe(tomorrow);

  // Reviews go through the shared write path: 10 practice + 2 review attempts today.
  const stats = await idbGetAll<{ date: string; questionsAttempted: number }>(page, 'dailyStats');
  expect(stats.find((s) => s.date === today)?.questionsAttempted).toBe(12);

  expect(errors).toEqual([]);
});
