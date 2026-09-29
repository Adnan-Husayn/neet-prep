/**
 * Persistent storage (best-effort protection of IndexedDB from eviction).
 *
 * All study data lives in this browser's IndexedDB, which a browser may clear
 * under storage pressure unless the site is granted "persistent" storage.
 * The app asks on first open, records that it asked (a tiny preference in
 * localStorage), and re-checks quietly on later opens. Some browsers show a
 * permission prompt, others decide silently (Chrome uses engagement and
 * installation), so a refusal is normal and is surfaced with a backup nudge.
 */

export type PersistStatus = 'granted' | 'denied' | 'unsupported';

export const PERSIST_ASKED_KEY = 'neet-prep-persist-asked';

function storageManager(): StorageManager | null {
  try {
    return typeof navigator !== 'undefined' && typeof navigator.storage?.persist === 'function' ? navigator.storage : null;
  } catch {
    return null;
  }
}

function readAsked(): boolean {
  try {
    return localStorage.getItem(PERSIST_ASKED_KEY) !== null;
  } catch {
    return false;
  }
}

function writeAsked(status: PersistStatus): void {
  try {
    localStorage.setItem(PERSIST_ASKED_KEY, status);
  } catch {
    /* private-mode storage: we simply may ask again next time */
  }
}

/** Current state without asking. */
export async function getPersistStatus(): Promise<PersistStatus> {
  const storage = storageManager();
  if (!storage) return 'unsupported';
  try {
    return (await storage.persisted()) ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/** Ask the browser to protect this site's storage. Never throws. */
export async function requestPersistence(): Promise<PersistStatus> {
  const storage = storageManager();
  if (!storage) return 'unsupported';
  try {
    const granted = (await storage.persisted()) || (await storage.persist());
    return granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Called at app start. The first ever open asks (and records that it did);
 * later opens only re-check, retrying quietly if not yet granted so browsers
 * that decide by engagement can grant later.
 */
export async function initPersistence(): Promise<{ status: PersistStatus; firstOpen: boolean }> {
  const firstOpen = !readAsked();
  const current = await getPersistStatus();
  if (current === 'granted' || current === 'unsupported') {
    if (firstOpen) writeAsked(current);
    return { status: current, firstOpen };
  }
  const status = await requestPersistence();
  if (firstOpen) writeAsked(status);
  return { status, firstOpen };
}
