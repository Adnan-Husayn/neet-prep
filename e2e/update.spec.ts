import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { freshLogin } from './helpers';

/**
 * Deploy update flow (production build only): when a new service worker is
 * published, the app shows a non-blocking "New version available" banner
 * instead of silently swapping versions, and reloads only on click.
 *
 * A "deploy" is simulated by changing the served dist/sw.js in place.
 */
test('new deploy shows a reload prompt instead of updating silently', async ({ page }) => {
  test.skip(process.env.E2E_SERVER !== 'preview', 'needs the production service worker');

  const swPath = new URL('../dist/sw.js', import.meta.url);
  const original = readFileSync(swPath, 'utf8');
  try {
    await freshLogin(page, 'Update');
    // First install: wait until a worker is active (in prompt mode it does
    // not claim the already-open page, which is fine).
    await page.waitForFunction(
      async () => (await navigator.serviceWorker.getRegistration())?.active != null,
      null,
      { timeout: 30_000 },
    );
    // A returning visit: the page is now controlled by the installed worker.
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller != null, null, {
      timeout: 30_000,
    });
    await expect(page.getByText(/new version available/i)).toHaveCount(0);

    appendFileSync(swPath, `\n// simulated deploy ${Date.now()}\n`);
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
    });

    const banner = page.getByRole('status').filter({ hasText: /new version available/i });
    await expect(banner).toBeVisible({ timeout: 30_000 });
    // Not applied yet: the new worker is waiting, not active.
    expect(
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting != null),
    ).toBe(true);

    await banner.getByRole('button', { name: /^reload$/i }).click();
    await page.waitForEvent('load', { timeout: 30_000 });
    await expect(page.getByText(/new version available/i)).toHaveCount(0);
    expect(
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting ?? null),
    ).toBeNull();
  } finally {
    writeFileSync(swPath, original);
  }
});
