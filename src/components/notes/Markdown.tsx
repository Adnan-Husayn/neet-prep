/**
 * Tiny safe markdown renderer for notes (spec Section 16).
 * Supports: headings (#, ##, ###), bold, italic, inline code,
 * ==highlight==, callouts (>! text), bullet lists, numbered lists,
 * and paragraphs. All HTML is escaped — no raw HTML passthrough.
 */
import React from 'react';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Inline formatting on an already-escaped string. */
function inline(s: string): string {
  return s
    .replace(/`([^`]+)`/g, '<code class="md-code">$1</code>')
    .replace(/==([^=]+)==/g, '<mark class="md-mark">$1</mark>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\W)\*([^*\n]+)\*/g, '$1<em>$2</em>');
}

export function renderMarkdownToHtml(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let list: 'ul' | 'ol' | null = null;

  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith('>!')) {
      closeList();
      const text = line.replace(/^>!\s?/, '');
      out.push(`<div class="md-callout">${inline(escapeHtml(text))}</div>`);
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      closeList();
      const level = h[1]!.length;
      out.push(`<h${level} class="md-h${level}">${inline(escapeHtml(h[2]!))}</h${level}>`);
      continue;
    }
    const ul = /^[-*]\s+(.*)$/.exec(line);
    if (ul) {
      if (list !== 'ul') {
        closeList();
        out.push('<ul class="md-ul">');
        list = 'ul';
      }
      out.push(`<li>${inline(escapeHtml(ul[1]!))}</li>`);
      continue;
    }
    const ol = /^\d+[.)]\s+(.*)$/.exec(line);
    if (ol) {
      if (list !== 'ol') {
        closeList();
        out.push('<ol class="md-ol">');
        list = 'ol';
      }
      out.push(`<li>${inline(escapeHtml(ol[1]!))}</li>`);
      continue;
    }
    closeList();
    if (line.trim() === '') continue;
    out.push(`<p class="md-p">${inline(escapeHtml(line))}</p>`);
  }
  closeList();
  return out.join('\n');
}

/** Render markdown as React elements (HTML is escaped inside). */
export function Markdown({ source }: { source: string }): React.ReactElement {
  return (
    <div
      className="md-root"
      dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(source) }}
    />
  );
}
