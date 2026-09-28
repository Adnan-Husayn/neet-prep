import { useEffect, useState } from 'react';
import { useUiStore } from '@/store/ui';

type ResolvedTheme = 'light' | 'dark';

/** Resolve 'system' against the OS preference and keep it live. */
function resolveTheme(preference: 'light' | 'dark' | 'system'): ResolvedTheme {
  if (preference !== 'system') return preference;
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Applies the resolved theme as `.dark` on <html> (Tailwind v4 custom
 * variant) and keeps <meta name="theme-color"> in sync for the PWA shell.
 */
export function useTheme(): ResolvedTheme {
  const preference = useUiStore((s) => s.theme);
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme(preference));

  useEffect(() => {
    const apply = () => setResolved(resolveTheme(useUiStore.getState().theme));
    apply();

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (useUiStore.getState().theme === 'system') apply();
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [preference]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark');
    document.documentElement.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#101013' : '#faf9f6');
    }
  }, [resolved]);

  return resolved;
}
