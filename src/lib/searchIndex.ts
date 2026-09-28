/**
 * Global search index (spec Section 22). Lazily built with MiniSearch on
 * first palette open so startup stays fast; cached for the session and
 * rebuilt only when content changes (see markSearchIndexDirty).
 */
import MiniSearch from 'minisearch';
import { db } from '@/db/database';
import { SYLLABUS } from '@/data/syllabus';
import { SUBJECT_LABELS } from '@/types/content';

export type SearchDocType =
  | 'question'
  | 'pyq'
  | 'chapter'
  | 'note'
  | 'flashcard'
  | 'diagram'
  | 'mistake'
  | 'revision';

export interface SearchDoc {
  /** Unique across types: `${type}:${sourceId}`. */
  id: string;
  type: SearchDocType;
  title: string;
  text: string;
  subject?: string;
  chapter?: string;
  route: string;
}

export const SEARCH_TYPE_LABEL: Record<SearchDocType, string> = {
  question: 'Practice questions',
  pyq: 'PYQs',
  chapter: 'Chapters',
  note: 'Notes',
  flashcard: 'Flashcards',
  diagram: 'Diagrams',
  mistake: 'Mistakes',
  revision: 'Revision sheets',
};

/** Keep result titles short for the palette rows. */
function snippet(text: string, max = 90): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function subjectLabel(subject?: string): string | undefined {
  if (!subject) return undefined;
  return SUBJECT_LABELS[subject as keyof typeof SUBJECT_LABELS] ?? subject;
}

async function collectDocs(): Promise<SearchDoc[]> {
  const docs: SearchDoc[] = [];
  const [questions, notes, flashcards, decks, diagrams, mistakes, revisionSheets] = await Promise.all([
    db.questions.toArray(),
    db.notes.toArray(),
    db.flashcards.toArray(),
    db.decks.toArray(),
    db.diagrams.toArray(),
    db.mistakes.toArray(),
    db.revisionSheets.toArray(),
  ]);
  const qById = new Map(questions.map((q) => [q.id, q]));
  const deckById = new Map(decks.map((d) => [d.id, d]));

  for (const q of questions) {
    const type: SearchDocType = q.isPYQ ? 'pyq' : 'question';
    docs.push({
      id: `${type}:${q.id}`,
      type,
      title: snippet(q.question, 110),
      text: [q.question, ...q.options, q.explanation, q.concept, q.topic, q.chapter].join(' '),
      subject: q.subject,
      chapter: q.chapter,
      route: q.isPYQ ? '/pyq' : '/practice?tab=bank',
    });
  }

  for (const s of SYLLABUS) {
    for (const u of s.units) {
      for (const c of u.chapters) {
        const topics = c.topics.map((t) => (typeof t === 'string' ? t : t.name)).join(' ');
        docs.push({
          id: `chapter:${c.id}`,
          type: 'chapter',
          title: c.name,
          text: [c.name, u.name, s.subject, topics].join(' '),
          subject: s.subject,
          chapter: c.name,
          route: `/syllabus/${c.id}`,
        });
      }
    }
  }

  for (const n of notes) {
    docs.push({
      id: `note:${n.id}`,
      type: 'note',
      title: n.title || 'Untitled note',
      text: [n.title, n.bodyMarkdown, n.tags.join(' ')].join(' '),
      subject: n.subject,
      chapter: n.chapter,
      route: `/notes?note=${n.id}`,
    });
  }

  for (const f of flashcards) {
    const deck = deckById.get(f.deckId);
    docs.push({
      id: `flashcard:${f.id}`,
      type: 'flashcard',
      title: snippet(f.front, 110),
      text: [f.front, f.back, deck?.name ?? ''].join(' '),
      subject: f.subject,
      route: '/flashcards',
    });
  }

  for (const d of diagrams) {
    const labels = (d.labels ?? []).map((l) => l.text).join(' ');
    docs.push({
      id: `diagram:${d.id}`,
      type: 'diagram',
      title: d.title,
      text: [d.title, d.subCategory ?? '', labels].join(' '),
      subject: subjectLabel(d.category),
      route: '/diagrams',
    });
  }

  for (const m of mistakes) {
    const q = qById.get(m.questionId);
    docs.push({
      id: `mistake:${m.id}`,
      type: 'mistake',
      title: q ? snippet(q.question, 110) : 'Mistake',
      text: [q?.question ?? '', q?.explanation ?? '', m.note, m.category ?? ''].join(' '),
      subject: q?.subject,
      chapter: q?.chapter,
      route: '/mistakes',
    });
  }

  for (const r of revisionSheets) {
    const body = r.sections.map((s) => [s.heading, ...s.bullets].join(' ')).join(' ');
    docs.push({
      id: `revision:${r.id}`,
      type: 'revision',
      title: r.title,
      text: [r.title, r.chapter, body].join(' '),
      subject: r.subject,
      chapter: r.chapter,
      route: '/revision',
    });
  }

  return docs;
}

let cached: Promise<MiniSearch<SearchDoc>> | null = null;
let dirty = true;

/** Call after notes/flashcards/mistakes change so the next open rebuilds. */
export function markSearchIndexDirty(): void {
  dirty = true;
}

export function getSearchIndex(): Promise<MiniSearch<SearchDoc>> {
  if (!cached || dirty) {
    dirty = false;
    cached = (async () => {
      const mini = new MiniSearch<SearchDoc>({
        fields: ['title', 'text', 'chapter', 'subject'],
        storeFields: ['id', 'type', 'title', 'subject', 'chapter', 'route'],
        searchOptions: {
          boost: { title: 2.5, chapter: 1.5 },
          prefix: true,
          fuzzy: 0.2,
          combineWith: 'AND',
        },
      });
      mini.addAll(await collectDocs());
      return mini;
    })();
  }
  return cached;
}

export interface GroupedResults {
  type: SearchDocType;
  label: string;
  items: Array<SearchDoc & { score: number }>;
}

const TYPE_ORDER: SearchDocType[] = [
  'chapter',
  'question',
  'pyq',
  'revision',
  'flashcard',
  'diagram',
  'mistake',
  'note',
];

/** Search and group hits by type, at most `perType` rows each. */
export async function searchAll(query: string, perType = 5): Promise<GroupedResults[]> {
  const q = query.trim();
  if (!q) return [];
  const mini = await getSearchIndex();
  const hits = mini.search(q);
  const byType = new Map<SearchDocType, Array<SearchDoc & { score: number }>>();
  for (const h of hits) {
    const doc = h as unknown as SearchDoc & { score: number };
    const list = byType.get(doc.type) ?? [];
    if (list.length < perType) list.push(doc);
    byType.set(doc.type, list);
  }
  return TYPE_ORDER.filter((t) => byType.has(t)).map((t) => ({
    type: t,
    label: SEARCH_TYPE_LABEL[t],
    items: byType.get(t)!,
  }));
}

/** Total indexed documents (for the palette footer / tests). */
export async function searchDocCount(): Promise<number> {
  const mini = await getSearchIndex();
  return mini.documentCount;
}
