/**
 * Reads an Anki package (.apkg): unzips, decompresses the newest collection
 * database it contains, and pulls out decks, note types, notes and cards.
 * Handles the legacy schema (JSON in `col`) and the current one (separate
 * `notetypes` / `fields` / `templates` / `decks` tables, protobuf templates).
 */
import { unzipSync } from 'fflate';
import { decompress } from 'fzstd';

export interface SqlDb {
  all(sql: string): Record<string, unknown>[];
  close(): void;
}
export type OpenSqlite = (bytes: Uint8Array) => Promise<SqlDb>;

export interface AnkiTemplate { name: string; ord: number; qfmt: string; afmt: string }
export interface AnkiModel { id: string; name: string; fields: string[]; templates: AnkiTemplate[] }
export interface AnkiNote { id: string; guid: string; mid: string; fields: string[]; tags: string }
export interface AnkiCardRow {
  id: string; nid: string; did: string; ord: number; type: number; queue: number;
  due: number; ivl: number; factor: number; reps: number; lapses: number;
}
export interface AnkiCollection {
  /** Collection creation time, seconds. Review `due` values count days from here. */
  crt: number;
  decks: Map<string, string>;
  models: Map<string, AnkiModel>;
  notes: Map<string, AnkiNote>;
  cards: AnkiCardRow[];
}

export class AnkiFormatError extends Error {}

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'bigint' ? Number(v) : d);
const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v));

function utf8(b: Uint8Array): string {
  return new TextDecoder().decode(b);
}

/** Minimal protobuf reader: the length-delimited (string) fields of one message. */
export function protoStrings(buf: Uint8Array): Map<number, string> {
  const out = new Map<number, string>();
  let i = 0;
  const varint = (): number => {
    let result = 0;
    let shift = 0;
    while (i < buf.length) {
      const b = buf[i++]!;
      result += (b & 0x7f) * 2 ** shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return result;
  };
  while (i < buf.length) {
    const tag = varint();
    const field = Math.floor(tag / 8);
    const wire = tag & 7;
    if (wire === 0) varint();
    else if (wire === 1) i += 8;
    else if (wire === 5) i += 4;
    else if (wire === 2) {
      const len = varint();
      if (!out.has(field)) out.set(field, utf8(buf.subarray(i, i + len)));
      i += len;
    } else break;
  }
  return out;
}

function bytesOf(v: unknown): Uint8Array {
  return v instanceof Uint8Array ? v : new Uint8Array(0);
}

function pickCollectionFile(files: Record<string, Uint8Array>): Uint8Array {
  const b = files['collection.anki21b'];
  if (b) return decompress(b);
  const c = files['collection.anki21'] ?? files['collection.anki2'];
  if (c) return c;
  throw new AnkiFormatError('This file has no Anki collection. Export the deck from Anki as "Anki Deck Package (.apkg)".');
}

export function isZip(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

export async function readApkg(bytes: Uint8Array, open: OpenSqlite): Promise<AnkiCollection> {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => /^collection\.anki(2|21|21b)$/.test(f.name) });
  } catch {
    throw new AnkiFormatError('Could not open the file as an Anki package (.apkg).');
  }
  let db: SqlDb;
  try {
    db = await open(pickCollectionFile(files));
  } catch (e) {
    if (e instanceof AnkiFormatError) throw e;
    throw new AnkiFormatError('The Anki collection inside this file could not be read.');
  }
  try {
    return readCollection(db);
  } finally {
    db.close();
  }
}

export function readCollection(db: SqlDb): AnkiCollection {
  const colRow = db.all('SELECT crt, decks, models FROM col')[0];
  if (!colRow) throw new AnkiFormatError('The Anki collection is empty.');
  const modern = db.all("SELECT name FROM sqlite_master WHERE type='table' AND name='notetypes'").length > 0;

  const decks = new Map<string, string>();
  const models = new Map<string, AnkiModel>();

  if (modern) {
    // `NOT INDEXED`: these tables use Anki's custom "unicase" collation, which plain SQLite lacks.
    for (const r of db.all('SELECT id, name FROM decks NOT INDEXED')) {
      decks.set(str(r.id), str(r.name).replace(/\x1f/g, '::'));
    }
    for (const r of db.all('SELECT id, name FROM notetypes NOT INDEXED')) {
      models.set(str(r.id), { id: str(r.id), name: str(r.name), fields: [], templates: [] });
    }
    const fields = db.all('SELECT ntid, ord, name FROM fields NOT INDEXED')
      .sort((a, b) => num(a.ord) - num(b.ord));
    for (const r of fields) models.get(str(r.ntid))?.fields.push(str(r.name));
    const templates = db.all('SELECT ntid, ord, name, config FROM templates NOT INDEXED')
      .sort((a, b) => num(a.ord) - num(b.ord));
    for (const r of templates) {
      const p = protoStrings(bytesOf(r.config));
      models.get(str(r.ntid))?.templates.push({
        name: str(r.name), ord: num(r.ord), qfmt: p.get(1) ?? '', afmt: p.get(2) ?? '',
      });
    }
  } else {
    try {
      const d = JSON.parse(str(colRow.decks)) as Record<string, { name?: string }>;
      for (const [id, v] of Object.entries(d)) decks.set(id, str(v.name));
      const m = JSON.parse(str(colRow.models)) as Record<string, {
        name?: string;
        flds?: { name: string; ord: number }[];
        tmpls?: { name: string; ord: number; qfmt: string; afmt: string }[];
      }>;
      for (const [id, v] of Object.entries(m)) {
        models.set(id, {
          id,
          name: str(v.name),
          fields: [...(v.flds ?? [])].sort((a, b) => a.ord - b.ord).map((f) => f.name),
          templates: [...(v.tmpls ?? [])].sort((a, b) => a.ord - b.ord)
            .map((t) => ({ name: t.name, ord: t.ord, qfmt: t.qfmt, afmt: t.afmt })),
        });
      }
    } catch {
      throw new AnkiFormatError('The Anki collection metadata is unreadable.');
    }
  }

  const notes = new Map<string, AnkiNote>();
  for (const r of db.all('SELECT id, guid, mid, flds, tags FROM notes')) {
    notes.set(str(r.id), {
      id: str(r.id), guid: str(r.guid), mid: str(r.mid), fields: str(r.flds).split('\x1f'), tags: str(r.tags).trim(),
    });
  }

  const cards: AnkiCardRow[] = db.all(
    'SELECT id, nid, did, odid, ord, type, queue, due, odue, ivl, factor, reps, lapses FROM cards',
  ).map((r) => {
    const odid = num(r.odid);
    const odue = num(r.odue);
    return {
      id: str(r.id),
      nid: str(r.nid),
      // Cards sitting in a filtered deck belong to their original deck.
      did: str(odid || r.did),
      ord: num(r.ord),
      type: num(r.type),
      queue: num(r.queue),
      due: odue || num(r.due),
      ivl: num(r.ivl),
      factor: num(r.factor),
      reps: num(r.reps),
      lapses: num(r.lapses),
    };
  });

  return { crt: num(colRow.crt), decks, models, notes, cards };
}
