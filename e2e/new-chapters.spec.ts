import { expect, test } from '@playwright/test';
import { currentSeedVersion, freshLoginAsTestUser, idbCount, idbGetAll, idbPut } from './helpers';

/**
 * The 71 chapters added to the syllabus now have questions. This checks them
 * through the real app (as the developer test user, in a throw-away profile):
 * a new chapter can be practised, and an install still on seed v2 receives the
 * new questions on its next load without losing study progress.
 */
const TOTAL = 83 * 15;
const ORIGINAL_CHAPTERS = [
  'Laws of Motion', 'Current Electricity', 'Ray Optics and Optical Instruments',
  'Chemical Bonding and Molecular Structure', 'Chemical Kinetics', 'Coordination Compounds',
  'Cell: The Unit of Life', 'Photosynthesis in Higher Plants', 'Sexual Reproduction in Flowering Plants',
  'Digestion and Absorption', 'Human Reproduction', 'Evolution',
];

test('a new chapter has 15 questions and can be practised', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await freshLoginAsTestUser(page);
  await expect.poll(() => idbCount(page, 'questions'), { timeout: 30_000 }).toBe(TOTAL);

  await page.goto('/#/syllabus/phy-wave-optics');
  await expect(page.getByText('15 questions')).toBeVisible({ timeout: 15_000 });

  // The chapter page deep-links into a prefilled custom session.
  await page.goto('/#/practice?chapter=Wave%20Optics');
  await page.getByLabel(/^questions \(1–100\)/i).fill('5');
  await page.getByRole('button', { name: /start session/i }).click();
  await expect(page.getByText(/question 1 of 5/i)).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Correct', { exact: true }).first()).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Enter');
    if (i < 4) await expect(page.getByText(new RegExp(`question ${i + 2} of 5`, 'i'))).toBeVisible();
  }
  // A fixed-length session finishes by itself after its last answer.
  await expect(page.getByText(/custom session — done/i)).toBeVisible({ timeout: 15_000 });

  const attempts = await idbGetAll<{ questionId: string }>(page, 'attempts');
  expect(attempts).toHaveLength(5);
  for (const a of attempts) expect(a.questionId).toMatch(/^phy-wave-optics-\d{2}$/);
  expect(errors).toEqual([]);
});

test('an install on seed v2 gets the new questions on next load and keeps its progress', async ({ page }) => {
  await freshLoginAsTestUser(page);
  await expect.poll(() => idbCount(page, 'questions'), { timeout: 30_000 }).toBe(TOTAL);

  // Give the student some flashcard progress.
  const cards = await idbGetAll<Record<string, unknown> & { id: string }>(page, 'flashcards');
  const card = { ...cards[0]!, status: 'review', repetitions: 4, intervalDays: 12, easeFactor: 2.1 };
  await idbPut(page, 'flashcards', [card]);

  // Rewind to a v2 install: drop every question outside the original 12 chapters.
  await page.evaluate(
    (keep) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('neet-prep');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(['questions', 'flashcards', 'decks', 'settings'], 'readwrite');
          const qs = tx.objectStore('questions');
          qs.openCursor().onsuccess = (e) => {
            const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
            if (!cursor) return;
            if (!keep.includes((cursor.value as { chapter: string }).chapter)) cursor.delete();
            cursor.continue();
          };
          // ...and the flashcards and decks that arrived with the later batches.
          tx.objectStore('flashcards').openCursor().onsuccess = (e) => {
            const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
            if (!cursor) return;
            if ((cursor.value as { id: string }).id.startsWith('fc-')) cursor.delete();
            cursor.continue();
          };
          tx.objectStore('decks').openCursor().onsuccess = (e) => {
            const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
            if (!cursor) return;
            const ids = (cursor.value as { cardIds: string[] }).cardIds;
            if (ids.length > 0 && ids.every((id) => id.startsWith('fc-'))) cursor.delete();
            cursor.continue();
          };
          const st = tx.objectStore('settings');
          st.get('settings').onsuccess = (e) => {
            const row = (e.target as IDBRequest).result;
            st.put({ ...row, seedVersion: 2 });
          };
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      }),
    ORIGINAL_CHAPTERS,
  );
  expect(await idbCount(page, 'questions')).toBe(180);
  expect(await idbCount(page, 'flashcards')).toBe(120);
  expect(await idbCount(page, 'decks')).toBe(12);

  await page.reload();
  await expect.poll(() => idbCount(page, 'questions'), { timeout: 30_000 }).toBe(TOTAL);

  const [settings] = await idbGetAll<{ seedVersion: number }>(page, 'settings');
  expect(settings?.seedVersion).toBe(currentSeedVersion());
  const after = (await idbGetAll<{ id: string; status: string; repetitions: number; intervalDays: number }>(page, 'flashcards'))
    .find((c) => c.id === card.id);
  expect(after).toMatchObject({ status: 'review', repetitions: 4, intervalDays: 12 });
  // 120 original + 710 new flashcards; one deck for each of the 83 chapters.
  await expect.poll(() => idbCount(page, 'flashcards'), { timeout: 30_000 }).toBe(830);
  expect(await idbCount(page, 'decks')).toBe(83);
});
