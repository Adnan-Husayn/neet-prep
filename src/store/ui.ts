import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemePreference = 'light' | 'dark' | 'system';

/** Accent color choices (spec Section 30, Appearance). Each has a light/dark pair for contrast. */
export type AccentColor = 'blue' | 'teal' | 'violet' | 'rose' | 'amber';

export const ACCENT_COLORS: Record<AccentColor, { label: string; light: string; dark: string }> = {
  blue: { label: 'Blue', light: '#2563eb', dark: '#60a5fa' },
  teal: { label: 'Teal', light: '#0d9488', dark: '#2dd4bf' },
  violet: { label: 'Violet', light: '#7c3aed', dark: '#a78bfa' },
  rose: { label: 'Rose', light: '#e11d48', dark: '#fb7185' },
  amber: { label: 'Amber', light: '#b45309', dark: '#fbbf24' },
};

interface UiState {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  accentColor: AccentColor;
  setAccentColor: (accent: AccentColor) => void;
  compactMode: boolean;
  toggleCompactMode: () => void;
  animationsEnabled: boolean;
  toggleAnimations: () => void;
  /** Tablet/desktop sidebar collapsed state (session-only, not persisted). */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  /** "More" sheet on mobile (session-only). */
  moreSheetOpen: boolean;
  setMoreSheetOpen: (open: boolean) => void;
}

/**
 * UI + appearance state. Only tiny preferences are persisted to localStorage
 * (spec Section 1); sidebar/sheet state is session-only. Everything
 * substantive (auth, settings, content) lives in IndexedDB.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      accentColor: 'blue',
      setAccentColor: (accentColor) => set({ accentColor }),
      compactMode: false,
      toggleCompactMode: () => set((s) => ({ compactMode: !s.compactMode })),
      animationsEnabled: true,
      toggleAnimations: () => set((s) => ({ animationsEnabled: !s.animationsEnabled })),
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      moreSheetOpen: false,
      setMoreSheetOpen: (moreSheetOpen) => set({ moreSheetOpen }),
    }),
    {
      name: 'neet-prep-ui',
      // Persist ONLY tiny appearance preferences.
      partialize: (s) =>
        ({
          theme: s.theme,
          accentColor: s.accentColor,
          compactMode: s.compactMode,
          animationsEnabled: s.animationsEnabled,
        }) as UiState,
    },
  ),
);
