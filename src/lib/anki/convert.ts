/**
 * Turns parsed Anki data (a .apkg collection or a plain-text export) into
 * this app's decks and flashcards. Pure: no database access.
 *
 * Card ids are derived from the note guid (or a content hash for text files),
 * so importing the same file twice never duplicates cards.
 */
import type { Deck, Flashcard } from '@/types/content';
import { isMastered } from '../srs';
import { toLocalDateKey } from '../time';
import type { AnkiCardRow, AnkiCollection, AnkiModel, AnkiNote } from './collection';
import {
  clozeNumbers, hasCloze, hashString, htmlToText, parseDelimited, renderCloze, type TextStats,
} from './text';

export interface ImportOptions {
  /** Carry over Anki's intervals, ease and due dates instead of starting cards as new. */
  keepProgress: boolean;
  /** Deck for text files (which don't carry deck names). */
  deckName: string;
  sourceName: string;
  now?: Date;
}

export interface ConvertedImport {
  decks: Deck[];
  cards: Flashcard[];
  skippedEmpty: number;
  /** Cards whose text contained images (shown as "[image]"; media is not imported). */
  imageCards: number;
}

// Hashed: deck ids go into URLs, and names like "NEET::Physics" would read as a URL scheme.
const deckIdFor = (name: string) => `anki-deck-${hashString(name)}`;

// --- template rendering -----------------------------------------------------

interface RenderCtx {
  fields: Record<string, string>;
  tags: string;
  deck: string;
  cardName: string;
  clozeN?: number;
  answer: boolean;
  frontSide?: string;
  stats: TextStats;
}

/** Render a card template to plain text; `hasContent` is false when every field it used was empty. */
export function renderTemplate(tpl: string, ctx: RenderCtx): { text: string; hasContent: boolean } {
  let s = tpl.replace(/\{\{!.*?\}\}/gs, '');
  const section = /\{\{([#^])\s*([^}]+?)\s*\}\}((?:(?!\{\{[#^])[\s\S])*?)\{\{\/\s*\2\s*\}\}/;
  for (let guard = 0; guard < 50; guard += 1) {
    const before = s;
    s = s.replace(new RegExp(section.source, 'g'), (_m, kind: string, name: string, body: string) => {
      const present = htmlToText(ctx.fields[name] ?? '').length > 0;
      return (kind === '#') === present ? body : '';
    });
    if (s === before) break;
  }
  let hasContent = false;
  s = s.replace(/\{\{([^{}]+?)\}\}/g, (_m, token: string) => {
    const parts = token.split(':').map((p) => p.trim());
    const name = parts[parts.length - 1] ?? '';
    const filters = parts.slice(0, -1);
    switch (name) {
      case 'FrontSide': return ctx.frontSide ?? '';
      case 'Tags': return ctx.tags;
      case 'Deck': return ctx.deck;
      case 'Subdeck': return ctx.deck.split('::').pop() ?? ctx.deck;
      case 'Card': return ctx.cardName;
      case 'Type': return '';
      default: break;
    }
    if (filters.includes('type') || filters.includes('hint')) return '';
    const raw = ctx.fields[name] ?? '';
    const value = filters.includes('cloze') && ctx.clozeN !== undefined
      ? renderCloze(raw, ctx.clozeN, ctx.answer)
      : raw;
    if (htmlToText(value).length > 0) hasContent = true;
    return value;
  });
  // Text only after substitution, so field HTML and template HTML are flattened once.
  const text = htmlToText(s.replace(/<hr[^>]*id=["']?answer["']?[^>]*>/gi, '\n'), ctx.stats);
  return { text, hasContent };
}

function fieldMap(model: AnkiModel, note: AnkiNote): Record<string, string> {
  const out: Record<string, string> = {};
  model.fields.forEach((f, i) => { out[f] = note.fields[i] ?? ''; });
  return out;
}

// --- scheduling -------------------------------------------------------------

type Sched = Partial<Flashcard> & Pick<Flashcard, 'easeFactor' | 'intervalDays' | 'repetitions' | 'dueDate' | 'status'>;

function newSched(todayKey: string, position?: number): Sched {
  return { easeFactor: 2.5, intervalDays: 0, repetitions: 0, dueDate: todayKey, status: 'new', ...(position !== undefined ? { position } : {}) };
}

/** Map an Anki card's scheduling onto ours. */
export function mapScheduling(row: AnkiCardRow, crt: number, todayKey: string): Sched {
  const dayDue = (d: number) => new Date((crt + d * 86400) * 1000);
  const ease = row.factor >= 1300 ? Math.round(row.factor) / 1000 : 2.5;
  if (row.type === 0) return newSched(todayKey, row.due);
  if (row.type === 2) {
    const intervalDays = Math.max(1, row.ivl);
    return {
      easeFactor: ease,
      intervalDays,
      repetitions: row.reps,
      lapses: row.lapses,
      dueDate: toLocalDateKey(dayDue(row.due)),
      status: isMastered(intervalDays) ? 'mastered' : 'review',
    };
  }
  // type 1 = learning, 3 = relearning. queue 1: `due` is epoch seconds; otherwise a day number.
  const dueAt = row.queue === 1 ? row.due * 1000 : dayDue(row.due).getTime();
  const relearning = row.type === 3;
  return {
    easeFactor: relearning ? ease : 2.5,
    intervalDays: relearning ? Math.max(1, row.ivl) : 0,
    repetitions: row.reps,
    lapses: row.lapses,
    dueDate: toLocalDateKey(new Date(dueAt)),
    dueAt,
    step: 0,
    ...(relearning ? { relearning: true } : {}),
    status: 'learning',
  };
}

// --- collections (.apkg) ----------------------------------------------------

export function convertCollection(col: AnkiCollection, opts: ImportOptions): ConvertedImport {
  const now = opts.now ?? new Date();
  const todayKey = toLocalDateKey(now);
  const stats: TextStats = { images: 0 };
  const cards: Flashcard[] = [];
  const usedDecks = new Map<string, string[]>();
  let skippedEmpty = 0;
  let imageCards = 0;

  for (const row of col.cards) {
    const note = col.notes.get(row.nid);
    const model = note ? col.models.get(note.mid) : undefined;
    if (!note || !model) { skippedEmpty += 1; continue; }
    const first = model.templates[0];
    const isCloze = !!first && /\{\{cloze:/.test(first.qfmt);
    const tpl = isCloze ? first : model.templates.find((t) => t.ord === row.ord) ?? model.templates[row.ord];
    if (!tpl) { skippedEmpty += 1; continue; }

    const deckName = col.decks.get(row.did) || 'Imported from Anki';
    const before = stats.images;
    const base = {
      fields: fieldMap(model, note), tags: note.tags, deck: deckName, cardName: tpl.name,
      clozeN: isCloze ? row.ord + 1 : undefined, stats,
    };
    const q = renderTemplate(tpl.qfmt, { ...base, answer: false });
    if (!q.hasContent || !q.text) { skippedEmpty += 1; continue; }
    // The answer shows under the question, so drop the repeated {{FrontSide}}.
    const a = renderTemplate(tpl.afmt, { ...base, answer: true, frontSide: '' });
    const back = a.text || q.text;
    if (stats.images > before) imageCards += 1;

    const sched: Sched = opts.keepProgress ? mapScheduling(row, col.crt, todayKey) : newSched(todayKey, row.due);
    const id = `anki-${note.guid || note.id}-${row.ord}`;
    cards.push({
      id,
      noteId: `anki-${note.guid || note.id}`,
      deckId: deckIdFor(deckName),
      front: q.text,
      back,
      lastReviewedAt: opts.keepProgress && row.reps > 0 ? now.toISOString() : null,
      ...sched,
    });
    const ids = usedDecks.get(deckName) ?? [];
    ids.push(id);
    usedDecks.set(deckName, ids);
  }

  const decks: Deck[] = [...usedDecks].map(([name, cardIds]) => ({
    id: deckIdFor(name),
    name,
    description: `Imported from Anki (${opts.sourceName})`,
    cardIds,
    isDefault: false,
    createdAt: now.toISOString(),
  }));
  return { decks, cards, skippedEmpty, imageCards };
}

// --- plain-text export / CSV -------------------------------------------------

export function convertText(text: string, opts: ImportOptions): ConvertedImport {
  const now = opts.now ?? new Date();
  const todayKey = toLocalDateKey(now);
  const { rows, headers } = parseDelimited(text);
  const html = headers.html === 'true';
  const col = (key: string): number | undefined => {
    const n = Number(headers[`${key} column`]);
    return Number.isInteger(n) && n > 0 ? n - 1 : undefined;
  };
  const special = new Set([col('tags'), col('deck'), col('notetype'), col('guid')].filter((n): n is number => n !== undefined));
  const deckCol = col('deck');
  const guidCol = col('guid');
  const stats: TextStats = { images: 0 };
  const flat = (s: string) => (html ? htmlToText(s, stats) : s.trim());

  const cards: Flashcard[] = [];
  const usedDecks = new Map<string, string[]>();
  const seen = new Set<string>();
  let skippedEmpty = 0;
  let imageCards = 0;

  rows.forEach((row, rowIndex) => {
    const fields = row.filter((_v, i) => !special.has(i));
    const deckName = (deckCol !== undefined ? row[deckCol]?.trim() : '') || opts.deckName;
    const noteKey = (guidCol !== undefined ? row[guidCol] : '') || hashString(`${deckName}\u0000${fields.join('\u001f')}`);
    const before = stats.images;

    const pairs: { key: string; front: string; back: string }[] = [];
    const rawFront = fields[0] ?? '';
    if (hasCloze(rawFront)) {
      const extra = fields.slice(1).map(flat).filter(Boolean).join('\n\n');
      for (const n of clozeNumbers(rawFront)) {
        const answer = flat(renderCloze(rawFront, n, true));
        pairs.push({
          key: `${noteKey}-c${n}`,
          front: flat(renderCloze(rawFront, n, false)),
          back: extra ? `${answer}\n\n${extra}` : answer,
        });
      }
    } else {
      pairs.push({
        key: `${noteKey}-0`,
        front: flat(rawFront),
        back: fields.slice(1).map(flat).filter(Boolean).join('\n\n'),
      });
    }

    for (const p of pairs) {
      const id = `anki-${p.key}`;
      if (!p.front || !p.back) { skippedEmpty += 1; continue; }
      if (seen.has(id)) continue;
      seen.add(id);
      cards.push({
        id, noteId: `anki-${noteKey}`, deckId: deckIdFor(deckName), front: p.front, back: p.back, lastReviewedAt: null,
        ...newSched(todayKey, rowIndex),
      });
      const ids = usedDecks.get(deckName) ?? [];
      ids.push(id);
      usedDecks.set(deckName, ids);
    }
    if (stats.images > before) imageCards += 1;
  });

  const decks: Deck[] = [...usedDecks].map(([name, cardIds]) => ({
    id: deckIdFor(name),
    name,
    description: `Imported from Anki (${opts.sourceName})`,
    cardIds,
    isDefault: false,
    createdAt: now.toISOString(),
  }));
  return { decks, cards, skippedEmpty, imageCards };
}
