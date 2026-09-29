import { create } from 'zustand';
import { getPersistStatus, initPersistence, requestPersistence, type PersistStatus } from '@/lib/persistentStorage';

const DISMISSED_KEY = 'neet-prep-persist-notice-dismissed';

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) !== null;
  } catch {
    return false;
  }
}

/** Persistent-storage state for the warning banner and Settings → Data. */
interface PersistenceState {
  /** null until the first check finishes. */
  status: PersistStatus | null;
  noticeDismissed: boolean;
  init: () => Promise<void>;
  /** User-initiated retry (Settings or the banner). */
  request: () => Promise<void>;
  refresh: () => Promise<void>;
  dismissNotice: () => void;
}

export const usePersistence = create<PersistenceState>((set) => ({
  status: null,
  noticeDismissed: readDismissed(),
  init: async () => {
    const { status } = await initPersistence();
    set({ status });
  },
  request: async () => {
    set({ status: await requestPersistence() });
  },
  refresh: async () => {
    set({ status: await getPersistStatus() });
  },
  dismissNotice: () => {
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      /* not remembered: the notice may reappear next visit */
    }
    set({ noticeDismissed: true });
  },
}));
