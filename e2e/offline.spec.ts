import { expect, test } from '@playwright/test';
import { answerPracticeQuestions, freshLogin } from './helpers';

/**
 * Phase 16 / Section 45: offline reload.
 *
 * Requires the production preview server (E2E_SERVER=preview), because only
 * the production build ships the precaching service worker.
 *
 * Flow: first launch → login → wizard → practice attempts → go offline →
 * full reload → dashboard renders with data → navigate to another
 * precached route offline.
 */
test('offline: full reload works with no network', async ({ page, context }) => {
  test.skip(
    process.env.E2E_SERVER !== 'preview' && !process.env.E2E_BASE_URL,
    'offline reload needs a production build (preview or deployed site)',
  );

  await freshLogin(page, 'Offline');
  await answerPracticeQuestions(page, 3);

  // Let the service worker install and precache the shell + chunks.
  await page
    .waitForFunction(
      () =>
        navigator.serviceWorker?.controller != null ||
        document.querySelector('[data-testid="sw-ready"]') != null,
      { timeout: 30_000 },
    )
    .catch(() => {
      /* fall through — the reload assertion below is authoritative */
    });
  await page.waitForTimeout(2000);

  await context.setOffline(true);
  await page.reload();
  // Dashboard must render from cache + IndexedDB with no network.
  await expect(
    page.getByText(/good (morning|afternoon|evening|night), Offline/i).first(),
  ).toBeVisible({ timeout: 30_000 });

  // Precached routes also work offline.
  await page.goto('/#/practice');
  await expect(page.getByRole('button', { name: /^start$/i }).first()).toBeVisible({
    timeout: 30_000,
  });

  await context.setOffline(false);
});
