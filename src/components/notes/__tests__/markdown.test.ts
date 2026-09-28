import { describe, expect, it } from 'vitest';
import { renderMarkdownToHtml } from '../Markdown';

describe('markdown renderer', () => {
  it('renders headings, bold, italic, code', () => {
    const html = renderMarkdownToHtml('# Title\n## Sub\n**bold** and *italic* and `code`');
    expect(html).toContain('<h1 class="md-h1">Title</h1>');
    expect(html).toContain('<h2 class="md-h2">Sub</h2>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code class="md-code">code</code>');
  });

  it('renders highlights and callouts', () => {
    const html = renderMarkdownToHtml('==key point==\n>! remember this');
    expect(html).toContain('<mark class="md-mark">key point</mark>');
    expect(html).toContain('<div class="md-callout">remember this</div>');
  });

  it('renders lists', () => {
    const html = renderMarkdownToHtml('- a\n- b\n1. one\n2. two');
    expect(html).toContain('<ul class="md-ul">');
    expect(html).toContain('<ol class="md-ol">');
    expect(html).toContain('<li>a</li>');
  });

  it('escapes raw HTML', () => {
    const html = renderMarkdownToHtml('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
