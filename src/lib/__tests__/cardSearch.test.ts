import { describe, expect, it } from 'vitest';
import type { Flashcard } from '@/types/content';
import { compileSearch, SearchSyntaxError } from '../cardSearch';
import { addDaysToKey, toLocalDateKey } from '../time';

const TODAY = toLocalDateKey(new Date());
const DECKS: Record<string, string> = { d1: 'NEET::Physics', d2: 'NEET::Biology::Cell', d3: 'Other' };

function card(id: string, o: Partial<Flashcard> = {}): Flashcard {
  return {
    id, deckId: 'd1', front: `front ${id}`, back: `back ${id}`, easeFactor: 2.5, intervalDays: 0,
    repetitions: 0, dueDate: TODAY, status: 'new', lastReviewedAt: null, ...o,
  };
}
const review = (id: string, o: Partial<Flashcard> = {}) =>
  card(id, { status: 'review', intervalDays: 10, repetitions: 3, dueDate: TODAY, ...o });

const CARDS: Flashcard[] = [
  card('newton', { front: 'Newton’s second law', back: 'F = ma', tags: ['mechanics', 'laws::newton'] }),
  card('mito', { deckId: 'd2', front: 'Powerhouse of the cell', back: 'Mitochondria', tags: ['cell'] }),
  review('old', { deckId: 'd3', intervalDays: 40, easeFactor: 1.9, lapses: 4, dueDate: addDaysToKey(TODAY, -3), leech: true }),
  review('young', { intervalDays: 5, dueDate: addDaysToKey(TODAY, 2), flag: 2, marked: true }),
  card('sus', { suspended: true }),
  card('bury', { buriedUntil: addDaysToKey(TODAY, 1) }),
  card('learn', { status: 'learning', step: 0, dueAt: Date.now() - 1000 }),
];

function search(q: string): string[] {
  const m = compileSearch(q, { todayKey: TODAY, deckName: (id) => DECKS[id] ?? '' });
  return CARDS.filter(m).map((c) => c.id);
}

describe('card search', () => {
  it('an empty query matches everything', () => {
    expect(search('')).toHaveLength(CARDS.length);
    expect(search('   ')).toHaveLength(CARDS.length);
  });

  it('plain words look at front, back and tags; several words must all match', () => {
    expect(search('newton')).toEqual(['newton']);
    expect(search('mitochondria')).toEqual(['mito']);
    expect(search('cell')).toEqual(['mito']);
    expect(search('law newton')).toEqual(['newton']);
    expect(search('law mito')).toEqual([]);
    expect(search('"second law"')).toEqual(['newton']);
    expect(search('POWERHOUSE')).toEqual(['mito']);
  });

  it('front: and back: restrict the field, with wildcards', () => {
    expect(search('front:newton')).toEqual(['newton']);
    expect(search('back:newton')).toEqual([]);
    expect(search('back:F*ma')).toEqual(['newton']);
  });

  it('negation, or, and grouping', () => {
    expect(search('-is:new')).toEqual(['old', 'young', 'learn']);
    expect(search('newton or mito')).toEqual(['newton', 'mito']);
    expect(search('is:review -flag:2')).toEqual(['old']);
    expect(search('(newton or mito) -deck:NEET::Biology')).toEqual(['newton']);
    expect(search('-(is:new or is:learn)')).toEqual(['old', 'young']);
  });

  it('deck: matches a deck and its subdecks, and supports wildcards', () => {
    expect(search('deck:NEET')).toContain('mito');
    expect(search('deck:NEET')).not.toContain('old');
    expect(search('deck:NEET::Biology')).toEqual(['mito']);
    expect(search('deck:neet::physics')).not.toContain('mito');
    expect(search('deck:*Cell')).toEqual(['mito']);
    expect(search('deck:"Other"')).toEqual(['old']);
    expect(search('deck:NEE')).toEqual([]); // not a prefix match on a different name
  });

  it('tag: matches exactly, by parent, by wildcard, or none', () => {
    expect(search('tag:mechanics')).toEqual(['newton']);
    expect(search('tag:laws')).toEqual(['newton']);
    expect(search('tag:laws::newton')).toEqual(['newton']);
    expect(search('tag:me*')).toEqual(['newton']);
    expect(search('tag:mech')).toEqual([]);
    expect(search('tag:none')).toContain('old');
    expect(search('tag:none')).not.toContain('newton');
  });

  it('is: states', () => {
    expect(search('is:new')).toEqual(['newton', 'mito', 'sus', 'bury']);
    expect(search('is:learn')).toEqual(['learn']);
    expect(search('is:review')).toEqual(['old', 'young']);
    expect(search('is:due')).toEqual(['old', 'learn']);
    expect(search('is:suspended')).toEqual(['sus']);
    expect(search('is:buried')).toEqual(['bury']);
    expect(search('is:leech')).toEqual(['old']);
    expect(search('is:marked')).toEqual(['young']);
    expect(search('is:young')).toEqual(['young']);
    expect(search('is:mature')).toEqual(['old']);
  });

  it('flag:', () => {
    expect(search('flag:2')).toEqual(['young']);
    expect(search('flag:0')).toHaveLength(CARDS.length - 1);
  });

  it('prop: compares interval, ease, lapses, reps and days until due', () => {
    expect(search('prop:ivl>=5')).toEqual(['old', 'young']);
    expect(search('prop:ivl>5')).toEqual(['old']);
    expect(search('prop:ease<2')).toEqual(['old']);
    expect(search('prop:lapses>=4')).toEqual(['old']);
    expect(search('prop:reps=0')).toHaveLength(5);
    expect(search('prop:due<0')).toEqual(['old']);
    expect(search('prop:due=2')).toEqual(['young']);
  });

  it('reports mistakes in the query instead of silently matching nothing', () => {
    expect(() => compileSearch('is:wibble', { todayKey: TODAY, deckName: () => '' })).toThrow(SearchSyntaxError);
    expect(() => compileSearch('foo:bar', { todayKey: TODAY, deckName: () => '' })).toThrow(/Unknown search/);
    expect(() => compileSearch('(newton', { todayKey: TODAY, deckName: () => '' })).toThrow(/Missing/);
    expect(() => compileSearch('newton)', { todayKey: TODAY, deckName: () => '' })).toThrow(SearchSyntaxError);
    expect(() => compileSearch('prop:ivl', { todayKey: TODAY, deckName: () => '' })).toThrow(/prop:/);
    expect(() => compileSearch('flag:9', { todayKey: TODAY, deckName: () => '' })).toThrow(/flag/);
    expect(() => compileSearch('or newton', { todayKey: TODAY, deckName: () => '' })).toThrow(SearchSyntaxError);
  });
});
