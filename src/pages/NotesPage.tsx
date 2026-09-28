import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { db } from '@/db/database';
import { Markdown } from '@/components/notes/Markdown';
import { cn } from '@/lib/utils';
import { markSearchIndexDirty } from '@/lib/searchIndex';
import { ArrowLeft, NotebookPen, Pin, PinOff, Plus, Search, Trash2 } from 'lucide-react';
import type { Note } from '@/types/notes';
import type { MockTest } from '@/types/mocks';
import { SUBJECT_LABELS, type Subject } from '@/types/content';

const SUBJECTS = Object.keys(SUBJECT_LABELS) as Subject[];

/**
 * Notes hub (spec Section 16): markdown notes with preview, highlighting
 * (==text==), callouts (>!), tags, pinning, full-text search, and links to
 * subjects, chapters, topics, questions, or mocks.
 */
export default function NotesPage() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [mocks, setMocks] = useState<MockTest[]>([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  async function refresh(selectId?: string | null) {
    const ns = await db.notes.orderBy('updatedAt').reverse().toArray();
    setNotes(ns);
    if (selectId !== undefined) setSelectedId(selectId);
    markSearchIndexDirty();
  }

  useEffect(() => {
    void (async () => {
      const [ns, ms] = await Promise.all([
        db.notes.orderBy('updatedAt').reverse().toArray(),
        db.mocks.orderBy('createdAt').reverse().toArray(),
      ]);
      setNotes(ns);
      setMocks(ms);
      // Deep link from the command palette: ?new=1 starts a fresh note.
      if (searchParams.get('new') === '1') {
        const now = new Date().toISOString();
        const id = crypto.randomUUID();
        await db.notes.add({
          id, title: 'Untitled note', bodyMarkdown: '', tags: [],
          pinned: false, createdAt: now, updatedAt: now,
        });
        const fresh = await db.notes.orderBy('updatedAt').reverse().toArray();
        setNotes(fresh);
        setSelectedId(id);
        setEditing(true);
        setSearchParams({}, { replace: true });
      }
      // Deep link from the command palette: ?note=<id> selects that note.
      const noteId = searchParams.get('note');
      if (noteId && ns.some((n) => n.id === noteId)) {
        setSelectedId(noteId);
        setSearchParams({}, { replace: true });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (notes ?? []).filter((n) => {
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.bodyMarkdown.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) =>
      a.pinned === b.pinned ? b.updatedAt.localeCompare(a.updatedAt) : a.pinned ? -1 : 1,
    );
  }, [notes, query]);

  const selected = notes?.find((n) => n.id === selectedId) ?? null;

  async function createNote() {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await db.notes.add({
      id, title: 'Untitled note', bodyMarkdown: '', tags: [],
      pinned: false, createdAt: now, updatedAt: now,
    });
    await refresh(id);
    setEditing(true);
  }

  async function deleteNote(id: string) {
    await db.notes.delete(id);
    if (selectedId === id) {
      setSelectedId(null);
      setEditing(false);
    }
    await refresh();
  }

  async function togglePin(note: Note) {
    await db.notes.update(note.id, { pinned: !note.pinned, updatedAt: new Date().toISOString() });
    await refresh();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Markdown notes linked to your syllabus — pin the important ones, search everything.
          </p>
        </div>
        <Button onClick={() => void createNote()}>
          <Plus className="mr-2 h-4 w-4" aria-hidden /> New note
        </Button>
      </div>

      {notes === null ? (
        <Skeleton className="h-64 w-full" aria-hidden />
      ) : (
        <div className="grid gap-4 md:grid-cols-[320px_1fr]">
          <div>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes…"
                className="pl-9"
                aria-label="Search notes"
              />
            </div>
            {filtered.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
                  <NotebookPen className="h-8 w-8 text-muted-foreground" aria-hidden />
                  <p className="text-sm text-muted-foreground">
                    {notes.length === 0 ? 'No notes yet. Start one — it takes seconds.' : 'No notes match your search.'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {filtered.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => { setSelectedId(n.id); setEditing(false); }}
                    className={cn(
                      'block w-full rounded-xl border bg-card p-3 text-left transition hover:shadow-sm',
                      'focus-visible:outline-2 focus-visible:outline-ring',
                      selectedId === n.id && 'border-primary',
                    )}
                    aria-pressed={selectedId === n.id}
                  >
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      {n.pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Pinned" />}
                      <span className="truncate">{n.title || 'Untitled note'}</span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {n.bodyMarkdown || 'Empty note'}
                    </p>
                    {n.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {n.tags.slice(0, 4).map((t) => (
                          <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                        ))}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            {!selected ? (
              <Card>
                <CardContent className="py-16 text-center text-sm text-muted-foreground">
                  Select a note to read it, or create a new one.
                </CardContent>
              </Card>
            ) : editing ? (
              <NoteEditor
                note={selected}
                mocks={mocks}
                onDone={async () => { setEditing(false); await refresh(selected.id); }}
                onDelete={() => void deleteNote(selected.id)}
              />
            ) : (
              <Card>
                <CardContent className="p-6">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold">{selected.title || 'Untitled note'}</h2>
                      <NoteLinks note={selected} />
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" size="icon" onClick={() => void togglePin(selected)} aria-label={selected.pinned ? 'Unpin note' : 'Pin note'} aria-pressed={selected.pinned}>
                        {selected.pinned ? <PinOff className="h-4 w-4" aria-hidden /> : <Pin className="h-4 w-4" aria-hidden />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => void deleteNote(selected.id)} aria-label="Delete note">
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button size="sm" onClick={() => setEditing(true)}>Edit</Button>
                    </div>
                  </div>
                  {selected.tags.length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {selected.tags.map((t) => <Badge key={t} variant="secondary">{t}</Badge>)}
                    </div>
                  )}
                  {selected.bodyMarkdown ? (
                    <Markdown source={selected.bodyMarkdown} />
                  ) : (
                    <p className="text-sm text-muted-foreground">Empty note.</p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NoteLinks({ note }: { note: Note }) {
  const parts: string[] = [];
  if (note.subject) parts.push(SUBJECT_LABELS[note.subject as Subject] ?? note.subject);
  if (note.chapter) parts.push(note.chapter);
  if (note.topic) parts.push(note.topic);
  if (note.questionId) parts.push('Linked question');
  if (note.mockId) parts.push('Linked mock');
  if (parts.length === 0) return null;
  return <p className="mt-1 text-xs text-muted-foreground">{parts.join(' · ')}</p>;
}

function NoteEditor({ note, mocks, onDone, onDelete }: {
  note: Note;
  mocks: MockTest[];
  onDone: () => Promise<void>;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.bodyMarkdown);
  const [tags, setTags] = useState(note.tags.join(', '));
  const [subject, setSubject] = useState<string>(note.subject ?? '');
  const [chapter, setChapter] = useState(note.chapter ?? '');
  const [topic, setTopic] = useState(note.topic ?? '');
  const [mockId, setMockId] = useState<string>(note.mockId ?? '');
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function save() {
    await db.notes.update(note.id, {
      title: title.trim() || 'Untitled note',
      bodyMarkdown: body,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      subject: subject || undefined,
      chapter: chapter.trim() || undefined,
      topic: topic.trim() || undefined,
      mockId: mockId || undefined,
      updatedAt: new Date().toISOString(),
    });
    await onDone();
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => void onDone()}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Back
          </Button>
          <div className="flex gap-1 rounded-lg border p-1" role="group" aria-label="Editor mode">
            <Button variant={!preview ? 'secondary' : 'ghost'} size="sm" onClick={() => setPreview(false)} aria-pressed={!preview}>Write</Button>
            <Button variant={preview ? 'secondary' : 'ghost'} size="sm" onClick={() => setPreview(true)} aria-pressed={preview}>Preview</Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note-title">Title</Label>
          <Input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note-body">Body (markdown)</Label>
          {preview ? (
            <div className="min-h-48 rounded-lg border bg-muted/30 p-4">
              {body ? <Markdown source={body} /> : <p className="text-sm text-muted-foreground">Nothing to preview.</p>}
            </div>
          ) : (
            <Textarea
              id="note-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              placeholder={"# Heading\n\n**bold**, *italic*, `code`, ==highlight==\n\n>! callout for the must-remember line\n\n- bullet list"}
              className="font-mono text-sm"
            />
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="note-tags">Tags (comma separated)</Label>
            <Input id="note-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. thermodynamics, traps" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-subject">Subject</Label>
            <Select value={subject} onValueChange={(v) => setSubject(v ?? "")}>
              <SelectTrigger id="note-subject"><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>
                {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{SUBJECT_LABELS[s]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-chapter">Chapter</Label>
            <Input id="note-chapter" value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="Optional" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-topic">Topic</Label>
            <Input id="note-topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Optional" />
          </div>
        </div>

        {mocks.length > 0 && (
          <div className="space-y-1.5">
            <Label htmlFor="note-mock">Linked mock</Label>
            <Select value={mockId} onValueChange={(v) => setMockId(v ?? "")}>
              <SelectTrigger id="note-mock"><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>
                {mocks.map((m) => <SelectItem key={m.id} value={m.id}>{m.config.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2">
          {confirmDelete ? (
            <div className="flex gap-2">
              <Button variant="destructive" size="sm" onClick={onDelete}>Confirm delete</Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Keep</Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="mr-2 h-4 w-4" aria-hidden /> Delete
            </Button>
          )}
          <Button onClick={() => void save()}>Save note</Button>
        </div>
      </CardContent>
    </Card>
  );
}
