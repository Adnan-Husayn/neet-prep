import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Shared E2E helpers. Each test gets a fresh browser context (clean
 * profile), so every flow starts from a genuine first launch.
 *
 * The default password is read from the app source at runtime — it is
 * never hardcoded here.
 */
export function defaultPassword(): string {
  const src = readFileSync(new URL('../src/store/auth.ts', import.meta.url), 'utf8');
  const m = src.match(/const DEFAULT_PASSWORD\s*=\s*'([^']+)'/);
  if (!m) throw new Error('DEFAULT_PASSWORD not found in src/store/auth.ts');
  return m[1];
}

/** The developer test login's password, read from the app source like defaultPassword(). */
export function testUserPassword(): string {
  const src = readFileSync(new URL('../src/store/auth.ts', import.meta.url), 'utf8');
  const m = src.match(/const TEST_PASSWORD\s*=\s*'([^']+)'/);
  if (!m) throw new Error('TEST_PASSWORD not found in src/store/auth.ts');
  return m[1];
}

export async function login(page: Page, as: 'abdulrehman' | 'adnan' = 'abdulrehman'): Promise<void> {
  await page.goto('/');
  await page.getByLabel(/username/i).fill(as);
  await page.getByLabel(/password/i).fill(as === 'adnan' ? testUserPassword() : defaultPassword());
  await page.getByRole('button', { name: /sign in/i }).click();
  // Wizard step 1 appears after login on first launch.
  await page.getByText(/step 1 of 7/i).waitFor({ timeout: 30_000 });
}

export async function completeWizard(page: Page, name: string): Promise<void> {
  await page.getByLabel(/display name/i).fill(name);
  await page.getByRole('button', { name: /^continue$/i }).click();
  await page.getByRole('button', { name: /skip for now/i }).click();
  // Dashboard greeting, e.g. "Good evening, <name>".
  await page
    .getByText(new RegExp(`good (morning|afternoon|evening|night), ${name}`, 'i'))
    .first()
    .waitFor({ timeout: 30_000 });
}

/** First launch → login → wizard → dashboard. */
export async function freshLogin(page: Page, name: string): Promise<void> {
  await login(page);
  await completeWizard(page, name);
}

/**
 * Same as freshLogin, but signed in as the developer test user (adnan). Every
 * Playwright test gets a brand-new browser profile, so this never touches the
 * real user's data.
 */
export async function freshLoginAsTestUser(page: Page, name = 'Adnan'): Promise<void> {
  await login(page, 'adnan');
  await completeWizard(page, name);
}

/** Local YYYY-MM-DD, `offsetDays` from today (negative = past). */
export function localDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Overwrite rows (put by key) in an IndexedDB store of the app's database. */
export function idbPut(page: Page, store: string, rows: unknown[]): Promise<void> {
  return page.evaluate(
    ([storeName, data]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('neet-prep');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(storeName as string, 'readwrite');
          for (const r of data as unknown[]) tx.objectStore(storeName as string).put(r);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      }),
    [store, rows] as const,
  );
}

/** Raw IndexedDB read (the app's Dexie instance is not reachable from here). */
function idbRequest<T>(page: Page, store: string, mode: 'count' | 'all'): Promise<T> {
  return page.evaluate(
    ([storeName, readMode]) =>
      new Promise<T>((resolve, reject) => {
        const open = indexedDB.open('neet-prep');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          try {
            const tx = db.transaction(storeName, 'readonly');
            const req = readMode === 'count'
              ? tx.objectStore(storeName).count()
              : tx.objectStore(storeName).getAll();
            req.onsuccess = () => {
              resolve(req.result as T);
              db.close();
            };
            req.onerror = () => reject(req.error);
          } catch (e) {
            db.close();
            reject(e);
          }
        };
      }),
    [store, mode] as const,
  );
}

export function idbCount(page: Page, store: string): Promise<number> {
  return idbRequest<number>(page, store, 'count');
}

export function idbGetAll<T = Record<string, unknown>>(page: Page, store: string): Promise<T[]> {
  return idbRequest<T[]>(page, store, 'all');
}

/** Local YYYY-MM-DD for "today", matching the app's day-boundary logic. */
export function localTodayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Answer `count` Practice-mode questions (option A, submit, advance), then end the session. */
export async function answerPracticeQuestions(page: Page, count: number) {
  await page.goto('/#/practice');
  await page.getByRole('button', { name: /^start$/i }).first().click();
  await expect(page.getByText(/question 1 of 20/i)).toBeVisible();
  for (let i = 0; i < count; i++) {
    await page.keyboard.press('1');
    await page.keyboard.press('Enter'); // submit
    // Wait for the reveal itself: the exact "Correct" label on the right
    // option. A loose /correct/ match can hit the question text ("Which is
    // correct?") before submission lands, and the next Enter gets lost.
    await expect(page.getByText('Correct', { exact: true }).first()).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Enter'); // next question
    if (i < count - 1) await expect(page.getByText(new RegExp(`question ${i + 2} of 20`, 'i'))).toBeVisible();
  }
  await page.getByRole('button', { name: /^end$/i }).click();
  await expect(page.getByText(/session|results|summary/i).first()).toBeVisible({ timeout: 10_000 });
}

/** The seed version the app ships with, read from the source like defaultPassword(). */
export function currentSeedVersion(): number {
  const src = readFileSync(new URL('../src/lib/seed.ts', import.meta.url), 'utf8');
  const m = src.match(/export const SEED_VERSION\s*=\s*(\d+)/);
  if (!m) throw new Error('SEED_VERSION not found in src/lib/seed.ts');
  return Number(m[1]);
}
