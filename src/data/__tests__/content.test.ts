import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../syllabus';
import { FLASHCARDS } from '../flashcards';
import { REVISION_SHEETS } from '../revisionSheets';
import { DIAGRAMS } from '../diagrams';

const chapterNames = new Set(CHAPTERS.map((c) => c.chapterName));
const validSubjects = new Set(['physics', 'chemistry', 'botany', 'zoology']);

describe('flashcards seed', () => {
  it('has exactly 120 cards, 10 per chapter', () => {
    expect(FLASHCARDS).toHaveLength(120);
    const byChapter = new Map<string, number>();
    for (const c of FLASHCARDS) byChapter.set(c.chapter ?? '', (byChapter.get(c.chapter ?? '') ?? 0) + 1);
    expect(byChapter.size).toBe(12);
    for (const [chapter, n] of byChapter) expect(n, chapter).toBe(10);
  });

  it('has unique ids and valid metadata', () => {
    const ids = new Set(FLASHCARDS.map((c) => c.id));
    expect(ids.size).toBe(120);
    for (const c of FLASHCARDS) {
      expect(validSubjects.has(c.subject ?? ''), c.id).toBe(true);
      expect(chapterNames.has(c.chapter ?? ''), c.id).toBe(true);
      expect(c.topic && c.topic.length > 0, c.id).toBe(true);
      expect(c.front.length > 0 && c.back.length > 0, c.id).toBe(true);
      // Initial SM-2 state: new, due immediately.
      expect(c.status).toBe('new');
      expect(c.repetitions).toBe(0);
      expect(c.easeFactor).toBe(2.5);
      expect(/^\d{4}-\d{2}-\d{2}$/.test(c.dueDate), c.id).toBe(true);
      expect(c.deckId).toBe(`deck-${CHAPTERS.find((ch) => ch.chapterName === c.chapter)!.chapterId}`);
    }
  });
});

describe('revision sheets seed', () => {
  it('has exactly 12 sheets, one per seeded chapter', () => {
    expect(REVISION_SHEETS).toHaveLength(12);
    const chapters = REVISION_SHEETS.map((s) => s.chapter);
    expect(new Set(chapters).size).toBe(12);
    for (const chapter of chapters) expect(chapterNames.has(chapter), chapter).toBe(true);
  });

  it('every sheet has sections with non-empty bullets', () => {
    for (const s of REVISION_SHEETS) {
      expect(s.sections.length, s.id).toBeGreaterThanOrEqual(3);
      for (const sec of s.sections) {
        expect(sec.heading.length, s.id).toBeGreaterThan(0);
        expect(sec.bullets.length, s.id).toBeGreaterThan(0);
        expect(sec.bullets.every((b) => b.length > 0), s.id).toBe(true);
      }
    }
  });
});

describe('diagrams seed', () => {
  it('has 4 schematic diagrams with valid hotspots', () => {
    expect(DIAGRAMS).toHaveLength(4);
    const ids = new Set(DIAGRAMS.map((d) => d.id));
    expect(ids.size).toBe(4);
    for (const d of DIAGRAMS) {
      expect(d.svg.includes('<svg'), d.id).toBe(true);
      expect(d.explanation.length, d.id).toBeGreaterThan(0);
      expect(d.facts.length, d.id).toBeGreaterThan(0);
      for (const l of d.labels) {
        expect(l.x, d.id).toBeGreaterThanOrEqual(0);
        expect(l.x, d.id).toBeLessThanOrEqual(100);
        expect(l.y, d.id).toBeGreaterThanOrEqual(0);
        expect(l.y, d.id).toBeLessThanOrEqual(100);
        expect(l.text.length, d.id).toBeGreaterThan(0);
      }
    }
  });
});
