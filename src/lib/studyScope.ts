/**
 * What a study session covers: one deck, a group of decks (a subject's chapter
 * decks, or "Parent" and everything under "Parent::…"), or all decks — plus the
 * Anki "custom study" tweaks (extra cards today, study ahead, forgotten cards).
 * Scopes travel in the URL so a session can be reloaded or bookmarked.
 */
import type { Deck } from '@/types/content';

export interface StudyScope {
  deckId?: string;
  /** `subject:physics` (the seeded chapter decks of a subject) or `deck:Parent` (a deck and its subdecks). */
  group?: string;
  /** Raise today's new-card / review limit by this many cards. */
  extraNew?: number;
  extraReviews?: number;
  /** Also review cards that fall due within this many days. */
  aheadDays?: number;
  /** Review cards forgotten (answered Again as reviews) in the last N days. */
  forgottenDays?: number;
}

const NUMERIC = ['extraNew', 'extraReviews', 'aheadDays', 'forgottenDays'] as const;

export function scopeFromParams(deckId: string | undefined, p: URLSearchParams): StudyScope {
  const scope: StudyScope = {};
  if (deckId) scope.deckId = deckId;
  const group = p.get('group');
  if (group) scope.group = group;
  for (const k of NUMERIC) {
    const n = Number(p.get(k));
    if (Number.isInteger(n) && n > 0 && n <= 9999) scope[k] = n;
  }
  return scope;
}

export function scopeToQuery(scope: StudyScope): string {
  const p = new URLSearchParams();
  if (scope.group) p.set('group', scope.group);
  for (const k of NUMERIC) if (scope[k]) p.set(k, String(scope[k]));
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Does a deck belong to a group such as `subject:physics` or `deck:NEET::Biology`? */
export function deckInGroup(deck: Pick<Deck, 'name' | 'subject' | 'isDefault'>, group: string): boolean {
  const colon = group.indexOf(':');
  const kind = group.slice(0, colon);
  const value = group.slice(colon + 1);
  if (kind === 'subject') return deck.isDefault && deck.subject === value;
  if (kind === 'deck') return deck.name === value || deck.name.startsWith(`${value}::`);
  return false;
}

/** The decks a scope covers (every deck when it names neither a deck nor a group). */
export function decksInScope(decks: Deck[], scope: StudyScope): Deck[] {
  if (scope.deckId) return decks.filter((d) => d.id === scope.deckId);
  if (scope.group) return decks.filter((d) => deckInGroup(d, scope.group!));
  return decks;
}

export function scopeTitle(decks: Deck[], scope: StudyScope): string {
  if (scope.deckId) return decks.find((d) => d.id === scope.deckId)?.name ?? 'Deck';
  if (scope.group) {
    const value = scope.group.slice(scope.group.indexOf(':') + 1);
    return scope.group.startsWith('subject:') ? value.charAt(0).toUpperCase() + value.slice(1) : value;
  }
  return 'All decks';
}

/** A node of the deck tree built from "Parent::Child" names. */
export interface DeckNode {
  /** Last name segment. */
  label: string;
  /** Full path, e.g. "NEET::Biology". */
  path: string;
  deck?: Deck;
  children: DeckNode[];
}

export function buildDeckTree(decks: Deck[]): DeckNode[] {
  const roots: DeckNode[] = [];
  const index = new Map<string, DeckNode>();
  const sorted = [...decks].sort((a, b) => a.name.localeCompare(b.name));
  for (const deck of sorted) {
    const parts = deck.name.split('::').map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) continue;
    let siblings = roots;
    let path = '';
    parts.forEach((part, i) => {
      path = path ? `${path}::${part}` : part;
      let node = index.get(path);
      if (!node) {
        node = { label: part, path, children: [] };
        index.set(path, node);
        siblings.push(node);
      }
      if (i === parts.length - 1) node.deck = deck;
      siblings = node.children;
    });
  }
  return roots;
}

/** Every deck at or under a node. */
export function nodeDecks(node: DeckNode): Deck[] {
  return [...(node.deck ? [node.deck] : []), ...node.children.flatMap(nodeDecks)];
}
