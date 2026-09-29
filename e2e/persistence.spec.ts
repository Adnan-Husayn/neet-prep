import { expect, test, type Page } from '@playwright/test';
import { freshLoginAsTestUser } from './helpers';

/**
 * Persistent storage: asked on the very first open, refusal is surfaced with a
 * backup nudge, and the user can retry from Settings → Data. Signed in as the
 * developer test user in a throw-away browser profile.
 *
 * Headless Chromium decides persistence on its own, so navigator.storage is
 * stubbed: grant state lives in localStorage ('e2e-persist-grant'), and the
 * number of persist() calls in sessionStorage.
 */
async function stubStorage(page: Page, granted: boolean) {
  await page.addInitScript((initiallyGranted) => {
    if (localStorage.getItem('e2e-persist-grant') === null) {
      localStorage.setItem('e2e-persist-grant', initiallyGranted ? '1' : '0');
    }
    const isGranted = () => localStorage.getItem('e2e-persist-grant') === '1';
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        persisted: async () => isGranted(),
        persist: async () => {
          sessionStorage.setItem('e2e-persist-calls', String(Number(sessionStorage.getItem('e2e-persist-calls') ?? 0) + 1));
          return isGranted();
        },
        estimate: async () => ({ usage: 0, quota: 1_000_000 }),
      },
    });
  }, granted);
}

const askedFlag = (page: Page) => page.evaluate(() => localStorage.getItem('neet-prep-persist-asked'));
const persistCalls = (page: Page) => page.evaluate(() => Number(sessionStorage.getItem('e2e-persist-calls') ?? 0));

test('refused: asks on first open, warns, can be dismissed, and can be retried from Settings', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await stubStorage(page, false);
  await page.goto('/');
  // Asked as soon as the app opens (still on the login screen), and recorded.
  await expect.poll(() => persistCalls(page), { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
  await expect.poll(() => askedFlag(page)).toBe('denied');

  await freshLoginAsTestUser(page);
  const banner = page.getByRole('status', { name: /storage protection/i });
  await expect(banner).toBeVisible({ timeout: 15_000 });
  await expect(banner).toContainText(/hasn't agreed to keep this app's data/i);

  // Dismissal is remembered across reloads.
  await banner.getByRole('button', { name: /dismiss storage notice/i }).click();
  await expect(banner).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(/good (morning|afternoon|evening|night), Adnan/i).first()).toBeVisible({ timeout: 30_000 });
  await expect(banner).toHaveCount(0);

  // Settings → Data still says so, and "ask again" works once the browser agrees.
  await page.goto('/#/settings');
  const block = page.getByTestId('storage-protection');
  await expect(block).toContainText(/not protected/i, { timeout: 15_000 });
  await page.evaluate(() => localStorage.setItem('e2e-persist-grant', '1'));
  await block.getByRole('button', { name: /ask browser to protect my data/i }).click();
  await expect(block).toContainText(/protected: your browser has agreed/i);
  await expect(block.getByRole('button', { name: /ask browser/i })).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('granted: no warning, and Settings shows the data is protected', async ({ page }) => {
  await stubStorage(page, true);
  await page.goto('/');
  await expect.poll(() => askedFlag(page), { timeout: 15_000 }).toBe('granted');

  await freshLoginAsTestUser(page);
  await expect(page.getByRole('status', { name: /storage protection/i })).toHaveCount(0);

  await page.goto('/#/settings');
  await expect(page.getByTestId('storage-protection')).toContainText(/protected: your browser has agreed/i, {
    timeout: 15_000,
  });
});

test('unsupported browsers get a backup reminder, not an error', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'storage', { configurable: true, value: undefined });
  });
  await page.goto('/');
  await expect.poll(() => askedFlag(page), { timeout: 15_000 }).toBe('unsupported');
  await freshLoginAsTestUser(page);
  await page.goto('/#/settings');
  await expect(page.getByTestId('storage-protection')).toContainText(/can't guarantee storage/i, {
    timeout: 15_000,
  });
});
