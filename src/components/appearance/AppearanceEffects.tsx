import { useEffect } from 'react';
import { ACCENT_COLORS, useUiStore } from '@/store/ui';
import { useTheme } from '@/hooks/useTheme';

/**
 * Applies appearance preferences to the document:
 * - accent color -> --primary / --ring (theme-aware pair for contrast)
 * - compact mode -> .compact on <html>
 * - animations off -> .no-motion on <html>
 */
export function AppearanceEffects() {
  const resolved = useTheme();
  const accentColor = useUiStore((s) => s.accentColor);
  const compactMode = useUiStore((s) => s.compactMode);
  const animationsEnabled = useUiStore((s) => s.animationsEnabled);

  useEffect(() => {
    const pair = ACCENT_COLORS[accentColor];
    const value = resolved === 'dark' ? pair.dark : pair.light;
    const root = document.documentElement;
    root.style.setProperty('--primary', value);
    root.style.setProperty('--ring', value);
  }, [resolved, accentColor]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('compact', compactMode);
    root.classList.toggle('no-motion', !animationsEnabled);
  }, [compactMode, animationsEnabled]);

  return null;
}
