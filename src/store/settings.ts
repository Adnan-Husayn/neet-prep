import { create } from 'zustand';
import { db } from '@/db/database';
import { defaultSettings } from '@/lib/onboarding';
import type { AppSettings } from '@/types/settings';

/**
 * User settings store (spec Sections 3 and 30).
 * Source of truth is the IndexedDB `settings` table; this store is a cache.
 */
interface SettingsState {
  loaded: boolean;
  settings: AppSettings | null;
  load: () => Promise<void>;
  update: (patch: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
  completeSetup: (values: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
}

export const useSettings = create<SettingsState>()((set, get) => ({
  loaded: false,
  settings: null,

  load: async () => {
    try {
      let settings = await db.settings.get('settings');
      if (!settings) {
        settings = defaultSettings();
        await db.settings.add(settings);
      }
      set({ settings, loaded: true });
    } catch {
      // IndexedDB unavailable (e.g. private mode): fall back to in-memory
      // defaults so the app still opens; nothing will persist this session.
      set({ settings: defaultSettings(), loaded: true });
    }
  },

  update: async (patch) => {
    const current = get().settings ?? defaultSettings();
    const next: AppSettings = {
      ...current,
      ...patch,
      id: 'settings',
      updatedAt: new Date().toISOString(),
    };
    try {
      await db.settings.put(next);
    } catch {
      /* IndexedDB unavailable — keep the change in memory for this session. */
    }
    set({ settings: next });
  },

  completeSetup: async (values) => {
    await get().update({ ...values, setupCompleted: true });
  },
}));
