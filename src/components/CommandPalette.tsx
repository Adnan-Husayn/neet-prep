/**
 * Command palette (spec Section 22): ⌘K / Ctrl+K global search across
 * questions, PYQs, chapters, notes, flashcards, diagrams, mistakes and
 * revision sheets, plus quick commands. Grouped by type, fully keyboard
 * navigable. The MiniSearch index builds lazily on first open.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create } from 'zustand';
import {
  AlertTriangle,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  Search,
  StickyNote,
  BookOpen,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  SEARCH_TYPE_LABEL,
  searchAll,
  searchDocCount,
  type GroupedResults,
  type SearchDoc,
  type SearchDocType,
} from '@/lib/searchIndex';
import { filterPaletteCommands, type PaletteCommand } from '@/lib/commands';
import { cn } from '@/lib/utils';

/* ---------------------------------- store --------------------------------- */

interface PaletteState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const useCommandPalette = create<PaletteState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

/* --------------------------------- commands -------------------------------- */

const TYPE_ICON: Record<SearchDocType, typeof Play> = {
  question: HelpCircle,
  pyq: FileText,
  chapter: BookOpen,
  note: StickyNote,
  flashcard: Layers,
  diagram: ImageIcon,
  mistake: AlertTriangle,
  revision: RefreshCw,
};

type FlatItem =
  | { kind: 'command'; command: PaletteCommand }
  | { kind: 'result'; doc: SearchDoc };

/* -------------------------------- component -------------------------------- */

export function CommandPalette() {
  const open = useCommandPalette((s) => s.open);
  const setOpen = useCommandPalette((s) => s.setOpen);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [groups, setGroups] = useState<GroupedResults[]>([]);
  const [indexing, setIndexing] = useState(false);
  const [docCount, setDocCount] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  // Global ⌘K / Ctrl+K.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useCommandPalette.getState().setOpen(!useCommandPalette.getState().open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Reset + warm the index when opened.
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setDebounced('');
    setGroups([]);
    setActive(0);
    setIndexing(true);
    let alive = true;
    searchDocCount()
      .then((n) => {
        if (alive) {
          setDocCount(n);
          setIndexing(false);
        }
      })
      .catch(() => {
        if (alive) setIndexing(false);
      });
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [open ]);

  // Debounce the query.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 150);
    return () => clearTimeout(t);
  }, [query]);

  // Run the search.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    if (!debounced.trim()) {
      setGroups([]);
      setActive(0);
      return;
    }
    searchAll(debounced, 5)
      .then((g) => {
        if (alive) {
          setGroups(g);
          setActive(0);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [debounced, open]);

  const visibleCommands = useMemo(() => filterPaletteCommands(debounced), [debounced]);

  const flat: FlatItem[] = useMemo(() => {
    const items: FlatItem[] = [];
    for (const g of groups) for (const doc of g.items) items.push({ kind: 'result', doc });
    for (const c of visibleCommands) items.push({ kind: 'command', command: c });
    return items;
  }, [groups, visibleCommands]);

  const go = (item: FlatItem) => {
    setOpen(false);
    navigate(item.kind === 'command' ? item.command.route : item.doc.route);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = flat[active];
      if (item) go(item);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActive(flat.length - 1);
    }
  };

  // Keep the active row visible.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const searching = debounced.trim().length > 0;
  let cursor = 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="top-[12%] max-h-[75vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
        aria-label="Command palette"
      >
        <DialogTitle className="sr-only">Search and commands</DialogTitle>
        <DialogDescription className="sr-only">
          Search questions, PYQs, chapters, notes, flashcards, diagrams, mistakes and revision
          sheets, or run a quick command.
        </DialogDescription>

        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search everything… or type a command"
            aria-label="Search everything"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={flat[active] ? `palette-item-${active}` : undefined}
            className="border-0 shadow-none focus-visible:ring-0"
          />
          {indexing && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Building search index" />}
        </div>

        <div
          ref={listRef}
          id="palette-results"
          role="listbox"
          aria-label="Results"
          className="max-h-[55vh] overflow-y-auto p-2"
        >
          {groups.map((g) => {
            const start = cursor;
            cursor += g.items.length;
            return (
              <div key={g.type} className="mb-1">
                <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {SEARCH_TYPE_LABEL[g.type]}
                </p>
                {g.items.map((doc, i) => {
                  const idx = start + i;
                  return (
                    <ResultRow
                      key={doc.id}
                      id={`palette-item-${idx}`}
                      index={idx}
                      active={idx === active}
                      activeRef={idx === active ? activeRef : undefined}
                      icon={TYPE_ICON[doc.type]}
                      title={doc.title}
                      subtitle={[doc.subject, doc.chapter].filter(Boolean).join(' · ')}
                      onSelect={() => go({ kind: 'result', doc })}
                      onHover={() => setActive(idx)}
                    />
                  );
                })}
              </div>
            );
          })}

          {visibleCommands.length > 0 && (
            <div className="mb-1">
              <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                Commands
              </p>
              {visibleCommands.map((c) => {
                const idx = cursor++;
                return (
                  <ResultRow
                    key={c.id}
                    id={`palette-item-${idx}`}
                    index={idx}
                    active={idx === active}
                    activeRef={idx === active ? activeRef : undefined}
                    icon={c.icon}
                    title={c.title}
                    subtitle={c.hint}
                    onSelect={() => go({ kind: 'command', command: c })}
                    onHover={() => setActive(idx)}
                  />
                );
              })}
            </div>
          )}

          {searching && !indexing && groups.length === 0 && visibleCommands.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              Nothing found for “{debounced.trim()}”. Try a chapter name, a concept, or a keyword.
            </p>
          )}
          {!searching && visibleCommands.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Type to search.</p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-3">
            <span><kbd className="rounded border border-border px-1">↑↓</kbd> navigate</span>
            <span><kbd className="rounded border border-border px-1">↵</kbd> open</span>
            <span><kbd className="rounded border border-border px-1">esc</kbd> close</span>
          </span>
          {docCount !== null && <span className="tabular-nums">{docCount.toLocaleString()} items indexed</span>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ResultRow({
  id,
  index,
  active,
  activeRef,
  icon: Icon,
  title,
  subtitle,
  onSelect,
  onHover,
}: {
  id: string;
  index: number;
  active: boolean;
  activeRef?: React.Ref<HTMLButtonElement>;
  icon: typeof Play;
  title: string;
  subtitle?: string;
  onSelect: () => void;
  onHover: () => void;
}) {
  return (
    <button
      ref={activeRef}
      id={id}
      type="button"
      role="option"
      aria-selected={active}
      data-index={index}
      onClick={onSelect}
      onMouseMove={onHover}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left',
        'focus-visible:outline-2 focus-visible:outline-ring',
        active ? 'bg-accent text-accent-foreground' : 'text-foreground',
      )}
    >
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
      </span>
    </button>
  );
}
