import { create } from 'zustand';

/**
 * Service-worker update state. main.tsx registers the worker in "prompt"
 * mode and flips `needRefresh` when a new build is waiting; the banner
 * lets the student reload when convenient (never mid-mock).
 */
interface PwaUpdateState {
  needRefresh: boolean;
  applyUpdate: () => void;
  setWaiting: (applyUpdate: () => void) => void;
  dismiss: () => void;
}

export const usePwaUpdate = create<PwaUpdateState>((set) => ({
  needRefresh: false,
  applyUpdate: () => {},
  setWaiting: (applyUpdate) => set({ needRefresh: true, applyUpdate }),
  dismiss: () => set({ needRefresh: false }),
}));
