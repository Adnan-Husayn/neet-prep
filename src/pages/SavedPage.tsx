import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { db } from '@/db/database';
import { cn } from '@/lib/utils';
import { Bookmark as BookmarkIcon, FolderPlus, Trash2, X } from 'lucide-react';
import type { Bookmark, BookmarkKind } from '@/types/notes';
import type { Diagram, Flashcard, RevisionSheet } from '@/types/content';

const TABS: { id: BookmarkKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'question', label: 'Questions' },
  { id: 'pyq', label: 'PYQs' },
  { id: 'mock-question', label: 'Mock questions' },
  { id: 'revision', label: 'Revision sheets' },
  { id: 'diagram', label: 'Diagrams' },
  { id: 'flashcard', label: 'Flashcards' },
];

interface Resolved {
  bookmark: Bookmark;
  title: string;
  subtitle: string;
  to: string;
}

/**
 * Saved items (spec Section 16): bookmarked questions, PYQs, revision
 * sheets, diagrams, flashcards, and mock questions — with tabs and
 * optional folders.
 */
export default function SavedPage() {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState<Bookmark[] | null>(null);
  const [resolved, setResolved] = useState<Resolved[]>([]);
  const [tab, setTab] = useState<BookmarkKind | 'all'>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [folderDialog, setFolderDialog] = useState(false);
  const [newFolder, setNewFolder] = useState('');

  async function refresh() {
    const bs = await db.bookmarks.orderBy('createdAt').reverse().toArray();
    setBookmarks(bs);
    const out: Resolved[] = [];
    for (const b of bs) {
      const r = await resolve(b);
      if (r) out.push(r);
    }
    setResolved(out);
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const folders = useMemo(() => {
    const s = new Set<string>();
    for (const b of bookmarks ?? []) if (b.folder) s.add(b.folder);
    return [...s].sort();
  }, [bookmarks]);

  const filtered = useMemo(() => {
    return resolved.filter((r) => {
      if (tab !== 'all' && r.bookmark.kind !== tab) return false;
      if (folderFilter === 'none' && r.bookmark.folder) return false;
      if (folderFilter !== 'all' && folderFilter !== 'none' && r.bookmark.folder !== folderFilter) return false;
      return true;
    });
  }, [resolved, tab, folderFilter]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of bookmarks ?? []) m.set(b.kind, (m.get(b.kind) ?? 0) + 1);
    return m;
  }, [bookmarks]);

  async function remove(id: string) {
    await db.bookmarks.delete(id);
    await refresh();
  }

  async function setFolder(id: string, folder: string | undefined) {
    await db.bookmarks.update(id, { folder });
    await refresh();
  }

  async function createFolder() {
    const name = newFolder.trim();
    if (!name) return;
    setNewFolder('');
    setFolderDialog(false);
    setFolderFilter(name);
    await refresh();
  }

  async function deleteFolder(name: string) {
    const bs = await db.bookmarks.where('folder').equals(name).toArray();
    await Promise.all(bs.map((b) => db.bookmarks.update(b.id, { folder: undefined })));
    if (folderFilter === name) setFolderFilter('all');
    await refresh();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Saved</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everything you've bookmarked — questions, sheets, diagrams, flashcards — organised with folders.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setFolderDialog(true)}>
          <FolderPlus className="mr-2 h-4 w-4" aria-hidden /> New folder
        </Button>
      </div>

      {bookmarks === null ? (
        <Skeleton className="h-48 w-full" aria-hidden />
      ) : bookmarks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <BookmarkIcon className="h-10 w-10 text-muted-foreground" aria-hidden />
            <p className="max-w-sm text-sm text-muted-foreground">
              Nothing saved yet. Tap the bookmark icon on any question, revision sheet, diagram,
              or flashcard to keep it here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-1 rounded-lg border p-1" role="group" aria-label="Saved item type">
            {TABS.map((t) => (
              <Button
                key={t.id}
                variant={tab === t.id ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setTab(t.id)}
                aria-pressed={tab === t.id}
              >
                {t.label}
                {t.id !== 'all' && (counts.get(t.id) ?? 0) > 0 && (
                  <span className="ml-1 tabular-nums">({counts.get(t.id)})</span>
                )}
              </Button>
            ))}
          </div>

          {folders.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Select value={folderFilter} onValueChange={(v) => setFolderFilter(v ?? "all")}>
                <SelectTrigger className="w-44" aria-label="Filter by folder"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All folders</SelectItem>
                  <SelectItem value="none">No folder</SelectItem>
                  {folders.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
              {folderFilter !== 'all' && folderFilter !== 'none' && (
                <Button variant="ghost" size="sm" onClick={() => void deleteFolder(folderFilter)}>
                  <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden /> Delete folder “{folderFilter}”
                </Button>
              )}
            </div>
          )}

          {filtered.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Nothing here under these filters.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {filtered.map((r) => (
                <Card key={r.bookmark.id}>
                  <CardContent className="flex items-start justify-between gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => navigate(r.to)}
                      className={cn(
                        'min-w-0 flex-1 text-left',
                        'focus-visible:outline-2 focus-visible:outline-ring rounded',
                      )}
                    >
                      <p className="line-clamp-2 text-sm font-medium">{r.title}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="outline">{r.subtitle}</Badge>
                        {r.bookmark.folder && <Badge variant="secondary">{r.bookmark.folder}</Badge>}
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <Select
                        value={r.bookmark.folder ?? 'none'}
                        onValueChange={(v) => void setFolder(r.bookmark.id, !v || v === 'none' ? undefined : v)}
                      >
                        <SelectTrigger className="h-8 w-32 text-xs" aria-label="Move to folder">
                          <SelectValue placeholder="Folder" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No folder</SelectItem>
                          {folders.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => void remove(r.bookmark.id)}
                        aria-label={`Remove "${r.title}" from saved`}
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      <Dialog open={folderDialog} onOpenChange={setFolderDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>New folder</DialogTitle></DialogHeader>
          <Input
            value={newFolder}
            onChange={(e) => setNewFolder(e.target.value)}
            placeholder="e.g. Weak chapters"
            onKeyDown={(e) => { if (e.key === 'Enter') void createFolder(); }}
            aria-label="Folder name"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setFolderDialog(false)}>Cancel</Button>
            <Button onClick={() => void createFolder()} disabled={!newFolder.trim()}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

async function resolve(b: Bookmark): Promise<Resolved | null> {
  switch (b.kind) {
    case 'question':
    case 'pyq':
    case 'mock-question': {
      const q = await db.questions.get(b.refId);
      if (!q) return null;
      const kindLabel = b.kind === 'pyq' ? 'PYQ' : b.kind === 'mock-question' ? 'Mock question' : 'Question';
      return {
        bookmark: b,
        title: q.question,
        subtitle: `${kindLabel} · ${q.chapter}`,
        to: `/practice?chapter=${encodeURIComponent(q.chapter)}`,
      };
    }
    case 'revision': {
      const s: RevisionSheet | undefined = await db.revisionSheets.get(b.refId);
      if (!s) return null;
      return { bookmark: b, title: s.chapter, subtitle: 'Revision sheet', to: `/revision/${s.id}` };
    }
    case 'diagram': {
      const d: Diagram | undefined = await db.diagrams.get(b.refId);
      if (!d) return null;
      return { bookmark: b, title: d.title, subtitle: 'Diagram', to: `/diagrams/${d.id}` };
    }
    case 'flashcard': {
      const c: Flashcard | undefined = await db.flashcards.get(b.refId);
      if (!c) return null;
      return {
        bookmark: b,
        title: c.front,
        subtitle: 'Flashcard',
        to: `/flashcards/${c.deckId}`,
      };
    }
    default:
      return null;
  }
}
