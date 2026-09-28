import { expect, test } from '@playwright/test';
import { answerPracticeQuestions, freshLogin, idbGetAll } from './helpers';

/**
 * Streak freeze through the real app: a single missed day (yesterday) is
 * bridged by the weekly freeze, and stays bridged across repeated dashboard
 * loads, each of which recomputes the streak (regression: the freeze used
 * to be re-spent on every recompute, collapsing the streak to 1).
 */
function localKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('weekly freeze bridges one missed day and survives recomputes', async ({ page }) => {
  await freshLogin(page, 'E2E');

  // Counted days 2 and 3 days ago; yesterday missed.
  const seeded = [localKey(2), localKey(3)].map((date) => ({
    date, questionsAttempted: 12, questionsCorrect: 8, studySec: 0,
    revisions: 0, flashcardsReviewed: 0, mocksCompleted: 0,
  }));
  await page.evaluate(
    (rows) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('neet-prep');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('dailyStats', 'readwrite');
          for (const r of rows) tx.objectStore('dailyStats').put(r);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      }),
    seeded,
  );

  await answerPracticeQuestions(page, 10);

  // Every dashboard load runs refreshStreak(); load it several times.
  await page.goto('/#/');
  for (let i = 0; i < 3; i++) {
    await page.reload();
    await expect(page.getByText('days now')).toBeVisible({ timeout: 15_000 });
  }
  const [streak] = await idbGetAll<{ current: number; freezesAvailable: number }>(page, 'streak');
  expect(streak?.current).toBe(3);
  expect(streak?.freezesAvailable).toBe(0);
});
