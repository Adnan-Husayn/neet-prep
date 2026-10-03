import { readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { describe, expect, it } from 'vitest';
import { parseAnkiFile } from '../anki/importAnki';
import type { OpenSqlite } from '../anki/collection';
import { clozeNumbers, htmlToText, parseDelimited, renderCloze } from '../anki/text';

const open: OpenSqlite = async (bytes) => {
  const SQL = await initSqlJs();
  const db = new SQL.Database(bytes);
  return {
    all(sql) {
      const res = db.exec(sql)[0];
      return res ? res.values.map((v) => Object.fromEntries(res.columns.map((c, i) => [c, v[i]]))) : [];
    },
    close: () => db.close(),
  };
};
const fixture = (n: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${n}`, import.meta.url)));
const NOW = new Date();

describe.each([['anki-modern.apkg', 'current export (zstd, notetypes tables)'], ['anki-legacy.apkg', 'legacy export (JSON models)']])(
  '%s — %s',
  (file) => {
    it('imports decks and cards from a real Anki package', async () => {
      const r = await parseAnkiFile(file, fixture(file), { keepProgress: false, deckName: 'x', now: NOW }, open);
      expect(r.decks.map((d) => d.name).sort()).toEqual(['NEET::Biology', 'NEET::Physics']);
      // 2 basic + 2 cloze + 2 reversed + 1 image basic; the empty-front card is skipped.
      expect(r.cards).toHaveLength(7);
      expect(r.skippedEmpty).toBe(1);
      const bio = r.decks.find((d) => d.name === 'NEET::Biology')!;
      expect(bio.cardIds).toHaveLength(6);
    });

    it('flattens HTML and drops the repeated FrontSide from the answer', async () => {
      const r = await parseAnkiFile(file, fixture(file), { keepProgress: false, deckName: 'x', now: NOW }, open);
      const c = r.cards.find((x) => x.front === 'What is the powerhouse of the cell?')!;
      expect(c.back).toBe('Mitochondria\nmakes ATP & more');
      const f = r.cards.find((x) => x.front === 'Unit of force?')!;
      expect(f.back).toBe('Newton (N)\n1 N = 1 kg m/s²');
    });

    it('makes one card per cloze number, hiding only that deletion', async () => {
      const r = await parseAnkiFile(file, fixture(file), { keepProgress: false, deckName: 'x', now: NOW }, open);
      const c1 = r.cards.find((x) => x.front.startsWith('The [...] makes ATP'))!;
      expect(c1.front).toBe('The [...] makes ATP by [...].');
      expect(c1.back).toContain('The mitochondrion makes ATP by oxidative phosphorylation.');
      expect(c1.back).toContain('Extra info');
      const c2 = r.cards.find((x) => x.front.startsWith('The mitochondrion makes [molecule]'))!;
      expect(c2).toBeTruthy();
    });

    it('creates both directions for "Basic (and reversed card)"', async () => {
      const r = await parseAnkiFile(file, fixture(file), { keepProgress: false, deckName: 'x', now: NOW }, open);
      expect(r.cards.find((x) => x.front === 'Front text')?.back).toBe('Back text');
      expect(r.cards.find((x) => x.front === 'Back text')?.back).toBe('Front text');
    });

    it('replaces pictures with [image] and counts them', async () => {
      const r = await parseAnkiFile(file, fixture(file), { keepProgress: false, deckName: 'x', now: NOW }, open);
      expect(r.cards.find((x) => x.front.startsWith('Image card'))?.front).toBe('Image card [image]');
      expect(r.imageCards).toBe(1);
    });

    it('carries Anki scheduling when asked, and resets it otherwise', async () => {
      const kept = await parseAnkiFile(file, fixture(file), { keepProgress: true, deckName: 'x', now: NOW }, open);
      const review = kept.cards.find((c) => c.status === 'mastered')!;
      expect(review).toMatchObject({ intervalDays: 30, easeFactor: 2.3, repetitions: 9, lapses: 2 });
      // Fixture: collection created 2026-09-29, card due 5 days later (independent of today's date).
      expect(review.dueDate >= '2026-10-03' && review.dueDate <= '2026-10-05').toBe(true);
      const learning = kept.cards.find((c) => c.status === 'learning')!;
      expect(learning.dueAt).toBeTypeOf('number'); // minute-level due time carried over
      expect(learning.step).toBe(0);
      expect(kept.cards.filter((c) => c.status === 'new')).toHaveLength(5);

      const fresh = await parseAnkiFile(file, fixture(file), { keepProgress: false, deckName: 'x', now: NOW }, open);
      expect(fresh.cards.every((c) => c.status === 'new' && c.intervalDays === 0)).toBe(true);
    });

    it('gives the same ids on every import, so re-importing cannot duplicate', async () => {
      const a = await parseAnkiFile(file, fixture(file), { keepProgress: false, deckName: 'x', now: NOW }, open);
      const b = await parseAnkiFile(file, fixture(file), { keepProgress: true, deckName: 'y', now: NOW }, open);
      expect(a.cards.map((c) => c.id).sort()).toEqual(b.cards.map((c) => c.id).sort());
    });
  },
);

describe('plain-text export / CSV', () => {
  const opts = { keepProgress: true, deckName: 'My deck', now: NOW };
  const enc = (s: string) => new TextEncoder().encode(s);

  it('reads a tab-separated Anki export with headers and HTML', async () => {
    const txt = '#separator:tab\n#html:true\n#tags column:3\nQ one<br>line\tA <b>one</b>\ttag1\nQ two\tA two\t\n';
    const r = await parseAnkiFile('deck.txt', enc(txt), opts, open);
    expect(r.decks).toHaveLength(1);
    expect(r.decks[0]!.name).toBe('My deck');
    expect(r.cards.map((c) => [c.front, c.back])).toEqual([['Q one\nline', 'A one'], ['Q two', 'A two']]);
    expect(r.cards.every((c) => c.status === 'new')).toBe(true);
  });

  it('reads deck and guid columns and builds cloze cards from text', async () => {
    const txt = '#separator:comma\n#html:false\n#guid column:1\n#deck column:2\n#tags column:5\ng1,"A::B","{{c1::Heart}} pumps {{c2::blood}}","extra, with comma",t\n';
    const r = await parseAnkiFile('c.csv', enc(txt), opts, open);
    expect(r.decks.map((d) => d.name)).toEqual(['A::B']);
    expect(r.cards.map((c) => c.id)).toEqual(['anki-g1-c1', 'anki-g1-c2']);
    expect(r.cards[0]!.front).toBe('[...] pumps blood');
    expect(r.cards[0]!.back).toBe('Heart pumps blood\n\nextra, with comma');
  });

  it('guesses the separator without headers and handles quoted multi-line fields', async () => {
    const txt = 'Front;Back\n"line1\nline2";"has ""quotes"""\n';
    const r = await parseAnkiFile('x.csv', enc(txt), opts, open);
    expect(r.cards).toHaveLength(2);
    expect(r.cards[1]!.front).toBe('line1\nline2');
    expect(r.cards[1]!.back).toBe('has "quotes"');
  });

  it('is stable across imports and skips rows missing a side', async () => {
    const txt = 'a\tb\nonly front\t\n';
    const one = await parseAnkiFile('x.txt', enc(txt), opts, open);
    const two = await parseAnkiFile('x.txt', enc(txt), opts, open);
    expect(one.cards.map((c) => c.id)).toEqual(two.cards.map((c) => c.id));
    expect(one.cards).toHaveLength(1);
    expect(one.skippedEmpty).toBe(1);
  });

  it('rejects a raw SQLite file and a zip with no collection with a clear message', async () => {
    await expect(parseAnkiFile('c.anki2', enc('SQLite format 3\u0000 padding padding'), opts, open)).rejects.toThrow(/apkg/i);
    const { zipSync } = await import('fflate');
    await expect(parseAnkiFile('x.apkg', zipSync({ 'readme.txt': enc('hi') }), opts, open)).rejects.toThrow(/no Anki collection/i);
  });
});

describe('text helpers', () => {
  it('htmlToText decodes entities, lists and line breaks', () => {
    expect(htmlToText('<div>a&nbsp;b</div><ul><li>x</li><li>y</li></ul>&lt;3 &#233; &#x3b1;')).toBe('a b\n- x\n- y\n<3 é α');
    expect(htmlToText('one<div>two</div><div>three</div>')).toBe('one\ntwo\nthree');
  });
  it('cloze helpers', () => {
    expect(clozeNumbers('{{c2::a}} {{c1::b::hint}} {{c2::c}}')).toEqual([1, 2]);
    expect(renderCloze('{{c1::b::hint}} {{c2::c}}', 1, false)).toBe('[hint] c');
  });
  it('parseDelimited treats a trailing newline and blank lines sensibly', () => {
    expect(parseDelimited('a\tb\n\nc\td\n').rows).toEqual([['a', 'b'], ['c', 'd']]);
  });
});
