import { Check, Moon, Sun, Monitor } from 'lucide-react';
import { ACCENT_COLORS, useUiStore, type AccentColor, type ThemePreference } from '@/store/ui';
import { useTheme } from '@/hooks/useTheme';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

/** Appearance section (spec Section 30): theme, accent color, compact mode, animations. */
export function AppearanceSettings() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const resolved = useTheme();
  const accentColor = useUiStore((s) => s.accentColor);
  const setAccentColor = useUiStore((s) => s.setAccentColor);
  const compactMode = useUiStore((s) => s.compactMode);
  const toggleCompactMode = useUiStore((s) => s.toggleCompactMode);
  const animationsEnabled = useUiStore((s) => s.animationsEnabled);
  const toggleAnimations = useUiStore((s) => s.toggleAnimations);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Appearance</CardTitle>
        <CardDescription>Make the workspace yours. Changes apply instantly.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="grid gap-2">
          <Label id="theme-label">Theme</Label>
          <RadioGroup
            value={theme}
            onValueChange={(v) => setTheme(v as ThemePreference)}
            className="grid grid-cols-3 gap-3"
            aria-labelledby="theme-label"
          >
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
              <label
                key={value}
                className={cn(
                  'flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                  'outline-offset-2 focus-within:outline-2 focus-within:outline-[var(--ring)]',
                  theme === value
                    ? 'border-primary bg-accent'
                    : 'border-border hover:border-muted-foreground/40',
                )}
              >
                <RadioGroupItem value={value} className="sr-only" />
                <Icon className="size-4" aria-hidden />
                {label}
              </label>
            ))}
          </RadioGroup>
        </div>

        <div className="grid gap-2">
          <Label id="accent-label">Accent color</Label>
          <div className="flex flex-wrap gap-3" role="group" aria-labelledby="accent-label">
            {(Object.keys(ACCENT_COLORS) as AccentColor[]).map((key) => {
              const accent = ACCENT_COLORS[key];
              const selected = accentColor === key;
              const swatch = resolved === 'dark' ? accent.dark : accent.light;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAccentColor(key)}
                  aria-pressed={selected}
                  aria-label={`${accent.label} accent`}
                  title={accent.label}
                  className={cn(
                    'flex size-10 items-center justify-center rounded-full transition-transform',
                    'outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--ring)]',
                    selected ? 'scale-110' : 'hover:scale-105',
                  )}
                  style={{
                    backgroundColor: swatch,
                    boxShadow: selected ? `0 0 0 2px var(--background), 0 0 0 4px ${swatch}` : undefined,
                  }}
                >
                  {selected && <Check className="size-4 text-white" aria-hidden />}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Used for buttons, links, and focus rings across the app.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3">
          <div>
            <Label htmlFor="compact-mode">Compact mode</Label>
            <p className="text-xs text-muted-foreground">Tighter spacing for smaller screens.</p>
          </div>
          <Switch id="compact-mode" checked={compactMode} onCheckedChange={toggleCompactMode} />
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-border px-4 py-3">
          <div>
            <Label htmlFor="animations-toggle">Animations</Label>
            <p className="text-xs text-muted-foreground">
              Subtle transitions. Your system&apos;s reduced-motion setting is always respected.
            </p>
          </div>
          <Switch id="animations-toggle" checked={animationsEnabled} onCheckedChange={toggleAnimations} />
        </div>
      </CardContent>
    </Card>
  );
}
