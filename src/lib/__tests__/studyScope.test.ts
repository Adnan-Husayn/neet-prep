import { describe, expect, it } from 'vitest';
import type { Deck } from '@/types/content';
import {
  buildDeckTree, deckInGroup, decksInScope, nodeDecks, scopeFromParams, scopeTitle, scopeToQuery,
} from '../studyScope';

const deck = (id: string, name: string, o: Partial<Deck> = {}): Deck => ({
  id, name, description: '', cardIds: [], isDefault: false, createdAt: '', ...o,
});
const DECKS: Deck[] = [
  deck('p1', 'Kinematics', { isDefault: true, subject: 'physics' }),
  deck('p2', 'Optics', { isDefault: true, subject: 'physics' }),
  deck('c1', 'Atoms', { isDefault: true, subject: 'chemistry' }),
  deck('n', 'NEET::Biology::Cell'),
  deck('n2', 'NEET::Biology'),
  deck('n3', 'NEET::Physics'),
  deck('other', 'NEETX'),
  deck('mine', 'Mine'),
];

describe('study scope', () => {
  it('reads and writes the URL parameters, ignoring junk', () => {
    const p = new URLSearchParams('group=subject%3Aphysics&extraNew=15&aheadDays=0&forgottenDays=x&extraReviews=-3');
    expect(scopeFromParams(undefined, p)).toEqual({ group: 'subject:physics', extraNew: 15 });
    expect(scopeFromParams('p1', new URLSearchParams())).toEqual({ deckId: 'p1' });
    expect(scopeToQuery({ group: 'deck:NEET', aheadDays: 3 })).toBe('?group=deck%3ANEET&aheadDays=3');
    expect(scopeToQuery({ deckId: 'x' })).toBe('');
  });

  it('subject groups hold only seeded chapter decks of that subject', () => {
    expect(decksInScope(DECKS, { group: 'subject:physics' }).map((d) => d.id)).toEqual(['p1', 'p2']);
    expect(deckInGroup(deck('x', 'Mine', { subject: 'physics' }), 'subject:physics')).toBe(false);
  });

  it('a deck group is the deck and its subdecks, not look-alike names', () => {
    expect(decksInScope(DECKS, { group: 'deck:NEET::Biology' }).map((d) => d.id)).toEqual(['n', 'n2']);
    expect(decksInScope(DECKS, { group: 'deck:NEET' }).map((d) => d.id)).toEqual(['n', 'n2', 'n3']);
  });

  it('a single deck or no scope', () => {
    expect(decksInScope(DECKS, { deckId: 'mine' }).map((d) => d.id)).toEqual(['mine']);
    expect(decksInScope(DECKS, {})).toHaveLength(DECKS.length);
    expect(scopeTitle(DECKS, { deckId: 'mine' })).toBe('Mine');
    expect(scopeTitle(DECKS, { group: 'subject:physics' })).toBe('Physics');
    expect(scopeTitle(DECKS, { group: 'deck:NEET::Biology' })).toBe('NEET::Biology');
    expect(scopeTitle(DECKS, {})).toBe('All decks');
  });

  it('builds a tree from "::" names, with folders that are not decks themselves', () => {
    const tree = buildDeckTree(DECKS.filter((d) => !d.isDefault));
    expect(tree.map((n) => n.label)).toEqual(['Mine', 'NEET', 'NEETX']);
    const neet = tree.find((n) => n.label === 'NEET')!;
    expect(neet.deck).toBeUndefined();
    expect(neet.children.map((n) => n.label)).toEqual(['Biology', 'Physics']);
    const bio = neet.children[0]!;
    expect(bio.path).toBe('NEET::Biology');
    expect(bio.deck?.id).toBe('n2'); // a deck can also be a parent
    expect(bio.children.map((n) => n.path)).toEqual(['NEET::Biology::Cell']);
    expect(nodeDecks(neet).map((d) => d.id).sort()).toEqual(['n', 'n2', 'n3']);
  });
});
