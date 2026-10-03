/**
 * Card search with a subset of Anki's search syntax, for the card browser.
 *
 *   word  "a phrase"  front:x  back:x      text in the front / back / tags
 *   -term                                  not
 *   a or b   ( … )                         or / grouping (and is implicit and binds tighter)
 *   deck:Name  deck:A::B  deck:NEET*       a deck and its subdecks, * is a wildcard
 *   tag:name  tag:none                     tags (parent tags match their children)
 *   is:new|learn|review|due|suspended|buried|leech|marked|mastered|young|mature
 *   flag:0-4                               0 = no flag
 *   prop:ivl>=10  prop:ease<2  prop:lapses>3  prop:reps=0  prop:due<0
 *   subject:physics  chapter:optics
 */
import type { Flashcard } from '@/types/content';
import { daysBetween } from './time';
import { cardKind } from './ankiSched';
import { isDue, isHidden } from './srs';

export interface SearchCtx {
  todayKey: string;
  deckName: (deckId: string) => string;
}

export type Matcher = (c: Flashcard) => boolean;

export class SearchSyntaxError extends Error {}

interface Token {
  kind: 'term' | 'open' | 'close' | 'or';
  text: string;
  negated: boolean;
}

function tokenize(input: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i]!;
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === '(' || ch === ')') {
      out.push({ kind: ch === '(' ? 'open' : 'close', text: ch, negated: false });
      i += 1;
      continue;
    }
    let negated = false;
    if (ch === '-' && i + 1 < input.length && !/\s/.test(input[i + 1]!)) {
      negated = true;
      i += 1;
    }
    if (input[i] === '(') {
      // -( … ): negate the group by wrapping it in a negated token we expand later.
      out.push({ kind: 'open', text: '(', negated });
      i += 1;
      continue;
    }
    let text = '';
    while (i < input.length && !/\s/.test(input[i]!) && input[i] !== ')') {
      if (input[i] === '"') {
        i += 1;
        while (i < input.length && input[i] !== '"') { text += input[i]; i += 1; }
        i += 1;
      } else {
        text += input[i];
        i += 1;
      }
    }
    if (text.toLowerCase() === 'or' && !negated) out.push({ kind: 'or', text, negated: false });
    else if (text.toLowerCase() === 'and' && !negated) continue;
    else out.push({ kind: 'term', text, negated });
  }
  return out;
}

function wildcard(pattern: string): RegExp {
  const esc = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${esc}$`, 'i');
}

const lower = (s: string) => s.toLowerCase();

function textMatcher(value: string, fields: (c: Flashcard) => string[]): Matcher {
  if (value.includes('*')) {
    const re = new RegExp(value.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*'), 'i');
    return (c) => fields(c).some((f) => re.test(f));
  }
  const v = lower(value);
  return (c) => fields(c).some((f) => lower(f).includes(v));
}

const OPS: Record<string, (a: number, b: number) => boolean> = {
  '=': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b,
  '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
};

function propMatcher(spec: string, ctx: SearchCtx): Matcher {
  const m = spec.match(/^(ivl|ease|lapses|reps|due)(<=|>=|!=|=|<|>)(-?\d+(?:\.\d+)?)$/i);
  if (!m) throw new SearchSyntaxError(`Cannot read "prop:${spec}". Try prop:ivl>=10 or prop:ease<2.`);
  const [, name, op, raw] = m;
  const cmp = OPS[op!]!;
  const n = Number(raw);
  const value = (c: Flashcard): number | null => {
    switch (name!.toLowerCase()) {
      case 'ivl': return cardKind(c) === 'review' ? c.intervalDays : null;
      case 'ease': return c.status === 'new' ? null : c.easeFactor;
      case 'lapses': return c.lapses ?? 0;
      case 'reps': return c.repetitions;
      default: return c.status === 'new' ? null : daysBetween(ctx.todayKey, c.dueDate);
    }
  };
  return (c) => {
    const v = value(c);
    return v !== null && cmp(v, n);
  };
}

function fieldMatcher(field: string, value: string, ctx: SearchCtx): Matcher {
  const v = lower(value);
  switch (field) {
    case 'deck': {
      const re = value.includes('*') ? wildcard(value) : null;
      return (c) => {
        const name = ctx.deckName(c.deckId);
        if (re) return re.test(name);
        const n = lower(name);
        return n === v || n.startsWith(`${v}::`);
      };
    }
    case 'tag': {
      if (v === 'none') return (c) => !c.tags || c.tags.length === 0;
      const re = value.includes('*') ? wildcard(value) : null;
      return (c) => (c.tags ?? []).some((t) => (re ? re.test(t) : lower(t) === v || lower(t).startsWith(`${v}::`)));
    }
    case 'is':
      switch (v) {
        case 'new': return (c) => cardKind(c) === 'new';
        case 'learn': return (c) => ['learning', 'relearning'].includes(cardKind(c));
        case 'review': return (c) => ['review', 'relearning'].includes(cardKind(c));
        case 'due':
          return (c) => {
            const k = cardKind(c);
            if (k === 'new' || isHidden(c, ctx.todayKey)) return false;
            return k === 'learning' || k === 'relearning' ? (c.dueAt ?? 0) <= Date.now() + 20 * 60_000 : isDue(c, ctx.todayKey);
          };
        case 'suspended': return (c) => c.suspended === true;
        case 'buried': return (c) => !!c.buriedUntil && c.buriedUntil > ctx.todayKey;
        case 'leech': return (c) => c.leech === true;
        case 'marked': return (c) => c.marked === true;
        case 'mastered': return (c) => c.status === 'mastered';
        case 'young': return (c) => cardKind(c) === 'review' && c.intervalDays < 21;
        case 'mature': return (c) => cardKind(c) === 'review' && c.intervalDays >= 21;
        default: throw new SearchSyntaxError(`Unknown "is:${value}". Try is:new, is:due, is:suspended, is:leech …`);
      }
    case 'flag': {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n > 4) throw new SearchSyntaxError('flag: takes 0 (none) to 4.');
      return (c) => (c.flag ?? 0) === n;
    }
    case 'prop': return propMatcher(value, ctx);
    case 'front': return textMatcher(value, (c) => [c.front]);
    case 'back': return textMatcher(value, (c) => [c.back]);
    case 'subject': return (c) => lower(c.subject ?? '') === v;
    case 'chapter': return textMatcher(value, (c) => [c.chapter ?? '']);
    default:
      throw new SearchSyntaxError(`Unknown search "${field}:". Try deck:, tag:, is:, flag:, prop:, front:, back:.`);
  }
}

function termMatcher(text: string, ctx: SearchCtx): Matcher {
  const colon = text.indexOf(':');
  if (colon > 0 && /^[a-z]+$/i.test(text.slice(0, colon))) {
    return fieldMatcher(lower(text.slice(0, colon)), text.slice(colon + 1), ctx);
  }
  return textMatcher(text, (c) => [c.front, c.back, ...(c.tags ?? [])]);
}

/** Compile a query. An empty query matches every card; a bad one throws SearchSyntaxError. */
export function compileSearch(query: string, ctx: SearchCtx): Matcher {
  const tokens = tokenize(query);
  let pos = 0;

  function parseOr(): Matcher {
    const parts = [parseAnd()];
    while (tokens[pos]?.kind === 'or') {
      pos += 1;
      parts.push(parseAnd());
    }
    return parts.length === 1 ? parts[0]! : (c) => parts.some((p) => p(c));
  }

  function parseAnd(): Matcher {
    const parts: Matcher[] = [];
    while (pos < tokens.length && tokens[pos]!.kind !== 'or' && tokens[pos]!.kind !== 'close') {
      parts.push(parseUnary());
    }
    if (parts.length === 0) throw new SearchSyntaxError('Missing search term next to "or".');
    return parts.length === 1 ? parts[0]! : (c) => parts.every((p) => p(c));
  }

  function parseUnary(): Matcher {
    const t = tokens[pos]!;
    pos += 1;
    let m: Matcher;
    if (t.kind === 'open') {
      m = parseOr();
      if (tokens[pos]?.kind !== 'close') throw new SearchSyntaxError('Missing ")".');
      pos += 1;
    } else {
      m = termMatcher(t.text, ctx);
    }
    return t.negated ? (c) => !m(c) : m;
  }

  if (tokens.length === 0) return () => true;
  const matcher = parseOr();
  if (pos < tokens.length) throw new SearchSyntaxError('Unexpected ")".');
  return matcher;
}
