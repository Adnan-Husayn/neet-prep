/** Text helpers for the Anki importer: HTML → plain text, cloze, delimited files. */

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  hellip: '…', rarr: '→', larr: '←', harr: '↔', deg: '°', plusmn: '±', times: '×', divide: '÷',
  sup1: '¹', sup2: '²', sup3: '³', frac12: '½', frac14: '¼', frac34: '¾', middot: '·', bull: '•',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', copy: '©', reg: '®', trade: '™', infin: '∞',
  ne: '≠', le: '≤', ge: '≥', asymp: '≈', radic: '√', sum: '∑', minus: '−', uarr: '↑', darr: '↓',
  rArr: '⇒', hArr: '⇔', sect: '§', para: '¶', permil: '‰', prime: '′', Prime: '″', ohm: 'Ω',
  micro: 'µ', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', omega: 'ω', Omega: 'Ω',
  lambda: 'λ', mu: 'μ', pi: 'π', theta: 'θ', sigma: 'σ', rho: 'ρ', tau: 'τ', phi: 'φ', epsilon: 'ε',
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e] ?? m;
  });
}

export interface TextStats { images: number }

/** Flatten Anki field HTML into the plain text the flashcard UI shows. */
export function htmlToText(html: string, stats?: TextStats): string {
  let s = html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/\[sound:[^\]]*\]/g, '')
    .replace(/<img\b[^>]*>/gi, () => {
      if (stats) stats.images += 1;
      return '[image]';
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\u0001- ')
    .replace(/<\/?(div|p|li|tr|h[1-6]|ul|ol|table)\b[^>]*>/gi, '\u0001')
    .replace(/<[^>]+>/g, '');
  // Block boundaries collapse to one line break; <br> stays as written.
  s = decodeEntities(s).replace(/\u0001+/g, '\n');
  return s
    .split('\n')
    .map((l) => l.replace(/[ \t\u00a0]+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const CLOZE_RE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;

export function hasCloze(s: string): boolean {
  return /\{\{c\d+::/.test(s);
}

/** Highest-numbered cloze deletions present, e.g. [1, 2, 4]. */
export function clozeNumbers(s: string): number[] {
  const set = new Set<number>();
  for (const m of s.matchAll(CLOZE_RE)) set.add(Number(m[1]));
  return [...set].sort((a, b) => a - b);
}

/** Render one cloze card: question hides deletion `n` as [...], answer reveals it. */
export function renderCloze(s: string, n: number, answer: boolean): string {
  return s.replace(CLOZE_RE, (_m, num: string, text: string, hint?: string) => {
    if (Number(num) !== n) return text;
    return answer ? text : `[${hint ?? '...'}]`;
  });
}

const SEPARATORS: Record<string, string> = { tab: '\t', semicolon: ';', comma: ',', pipe: '|', space: ' ', colon: ':' };

export interface DelimitedFile {
  rows: string[][];
  headers: Record<string, string>;
}

/** Parse Anki's plain-text export / CSV (optional `#key:value` header lines, quoted fields). */
export function parseDelimited(text: string): DelimitedFile {
  const src = text.replace(/^﻿/, '');
  const headers: Record<string, string> = {};
  const lines = src.split(/\r?\n/);
  let start = 0;
  while (start < lines.length && lines[start]!.startsWith('#')) {
    const m = lines[start]!.match(/^#([^:]+):(.*)$/);
    if (m) headers[m[1]!.trim().toLowerCase()] = m[2]!.trim();
    start += 1;
  }
  const body = lines.slice(start).join('\n');

  let sep = SEPARATORS[headers.separator ?? ''] ?? (headers.separator?.length === 1 ? headers.separator : undefined);
  if (!sep) {
    const sample = body.split('\n').slice(0, 20).join('\n');
    const count = (ch: string) => sample.split(ch).length - 1;
    sep = count('\t') > 0 ? '\t' : count(';') > count(',') ? ';' : ',';
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let wasQuoted = false;
  const pushField = () => { row.push(field); field = ''; wasQuoted = false; };
  const pushRow = () => {
    pushField();
    if (!(row.length === 1 && row[0] === '' && !wasQuoted)) rows.push(row);
    row = [];
  };
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i]!;
    if (quoted) {
      if (ch === '"') {
        if (body[i + 1] === '"') { field += '"'; i += 1; } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === '') {
      quoted = true;
      wasQuoted = true;
    } else if (ch === sep) pushField();
    else if (ch === '\n') pushRow();
    else if (ch === '\r') { /* CRLF */ }
    else field += ch;
  }
  if (field !== '' || row.length > 0) pushRow();
  return { rows, headers };
}

/** Small stable string hash (cyrb53) for ids of imported text cards. */
export function hashString(s: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
