import { readFileSync } from 'node:fs';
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

export async function login(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByLabel(/username/i).fill('abdulrehman');
  await page.getByLabel(/password/i).fill(defaultPassword());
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
