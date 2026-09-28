import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemePreference = 'light' | 'dark' | 'system';

interface UiState {
  /** Theme preference. Only this field is persisted (localStorage, tiny). */
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  /** Tablet/desktop sidebar collapsed state (session-only, not persisted). */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  /** "More" sheet on mobile (session-only). */
  moreSheetOpen: boolean;
  setMoreSheetOpen: (open: boolean) => void;
}

/**
 * Minimal UI state. Phase 1 keeps everything else out of the store:
 * auth (Phase 2), domain data (Phase 3+). Only tiny preferences may use
 * localStorage — everything substantive goes to IndexedDB later.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      moreSheetOpen: false,
      setMoreSheetOpen: (moreSheetOpen) => set({ moreSheetOpen }),
    }),
    {
      name: 'neet-prep-ui',
      // Persist ONLY the theme — sidebar/sheet state is session-only.
      partialize: (s) => ({ theme: s.theme }) as UiState,
    },
  ),
);
