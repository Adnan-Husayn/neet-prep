import { useEffect, useRef, useState } from 'react';
import { Menu, Search, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { greetingFor, supportiveLine } from '@/lib/greeting';
import { useAuth } from '@/store/auth';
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
 * The command palette itself ships in Phase 14 — the button is present
 * but clearly marked so it is never a fake placeholder.
 */
export default function Header({ onOpenDrawer }: HeaderProps) {
  const [searchNoteOpen, setSearchNoteOpen] = useState(false);
  const noteRef = useRef<HTMLDivElement>(null);
  const displayName = useAuth((s) => s.record?.displayName);

  useEffect(() => {
    if (!searchNoteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchNoteOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (noteRef.current && !noteRef.current.contains(e.target as Node)) {
        setSearchNoteOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [searchNoteOpen]);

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

        <div className="relative" ref={noteRef}>
          <Button
            variant="outline"
            className="hidden w-56 justify-start gap-2 text-muted-foreground sm:inline-flex md:w-64"
            onClick={() => setSearchNoteOpen((v) => !v)}
            aria-expanded={searchNoteOpen}
            aria-label="Search (command palette arrives in Phase 14)"
            title="Command palette arrives in Phase 14"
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
            onClick={() => setSearchNoteOpen((v) => !v)}
            aria-expanded={searchNoteOpen}
            aria-label="Search (command palette arrives in Phase 14)"
          >
            <Search aria-hidden="true" />
          </Button>

          {searchNoteOpen && (
            <div
              role="status"
              className="pop-elevated absolute right-0 top-11 w-72 rounded-xl border border-border bg-popover p-4 text-popover-foreground"
            >
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-brand-purple" aria-hidden="true" />
                Command palette
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Global search across questions, PYQs, notes, flashcards and more arrives in{' '}
                <strong className="text-foreground">Phase 14</strong>.
              </p>
            </div>
          )}
        </div>

        <ThemeToggle />
      </div>
    </header>
  );
}
