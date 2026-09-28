import { Menu, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { greetingFor, supportiveLine } from '@/lib/greeting';
import { useAuth } from '@/store/auth';
import { useCommandPalette } from '@/components/CommandPalette';
import ThemeToggle from './ThemeToggle';

interface HeaderProps {
  onOpenDrawer: () => void;
}

function formatToday(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Top header: greeting, global search entry point, theme toggle.
 */
export default function Header({ onOpenDrawer }: HeaderProps) {
  const setPaletteOpen = useCommandPalette((s) => s.setOpen);
  const displayName = useAuth((s) => s.record?.displayName);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenDrawer}
          aria-label="Open navigation"
        >
          <Menu aria-hidden="true" />
        </Button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-semibold tracking-tight sm:text-base">
            {greetingFor()}
            {displayName ? `, ${displayName}` : ''} <span aria-hidden="true">👋</span>
          </h1>
          <p className="hidden truncate text-xs text-muted-foreground sm:block">
            {supportiveLine()} · {formatToday()}
          </p>
        </div>

        <div className="relative">
          <Button
            variant="outline"
            className="hidden w-56 justify-start gap-2 text-muted-foreground sm:inline-flex md:w-64"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search everything (Ctrl+K)"
            title="Search everything (Ctrl+K)"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="flex-1 text-left text-sm">Search…</span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="sm:hidden"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search everything"
          >
            <Search aria-hidden="true" />
          </Button>
        </div>

        <ThemeToggle />
      </div>
    </header>
  );
}
