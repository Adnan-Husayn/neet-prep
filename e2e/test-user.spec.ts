import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { answerPracticeQuestions, freshLogin, idbCount } from './helpers';

/**
 * Developer test login: adnan signs in to the same (single-user) study data.
 * The password is read from the app source, never hardcoded here.
 */
function testPassword(): string {
  const src = readFileSync(new URL('../src/store/auth.ts', import.meta.url), 'utf8');
  const m = src.match(/const TEST_PASSWORD\s*=\s*'([^']+)'/);
  if (!m) throw new Error('TEST_PASSWORD not found in src/store/auth.ts');
  return m[1];
}

test('adnan test login shares the study data', async ({ page }) => {
  // Abdul sets up the app and practises.
  await freshLogin(page, 'Abdul');
  await answerPracticeQuestions(page, 3);
  expect(await idbCount(page, 'attempts')).toBe(3);

  // Sign out, sign in as adnan.
  await page.evaluate(() => localStorage.removeItem('neet-prep-session'));
  await page.goto('/');
  await page.reload();
  await page.getByLabel(/username/i).fill('adnan');
  await page.getByLabel(/password/i).fill('rehman');
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page.getByText(/invalid username or password/i)).toBeVisible();

  await page.getByLabel(/password/i).fill(testPassword());
  await page.getByRole('button', { name: /sign in/i }).click();
  // Setup already done, so straight to the dashboard with the shared data.
  await expect(page.getByText(/good (morning|afternoon|evening|night), Adnan/i).first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText('of 100 goal')).toBeVisible(); // Questions card
  expect(await idbCount(page, 'attempts')).toBe(3);

  // Session survives a reload.
  await page.reload();
  await expect(page.getByText(/good (morning|afternoon|evening|night)/i).first()).toBeVisible({
    timeout: 30_000,
  });
});
