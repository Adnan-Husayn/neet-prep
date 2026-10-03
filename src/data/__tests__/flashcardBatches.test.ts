import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../syllabus';
import { FLASHCARDS } from '../flashcards';
import { FLASHCARD_BATCHES } from '../flashcardBatches';

const allBatchCards = FLASHCARD_BATCHES.flatMap((b) => b.cards);
const originalChapters = new Set(FLASHCARDS.map((c) => c.chapter));

describe('flashcard batches', () => {
  it('have strictly increasing seed versions starting after the question upgrade (v3)', () => {
    const versions = FLASHCARD_BATCHES.map((b) => b.version);
    expect(versions[0]).toBeGreaterThanOrEqual(4);
    expect([...versions].sort((a, b) => a - b)).toEqual(versions);
    expect(new Set(versions).size).toBe(versions.length);
  });

  it('give every card a real chapter, matching subject, deck and topic', () => {
    for (const c of allBatchCards) {
      const ch = CHAPTERS.find((x) => x.chapterName === c.chapter);
      expect(ch, c.id).toBeDefined();
      expect(c.subject, c.id).toBe(ch!.subject);
      expect(c.deckId, c.id).toBe(`deck-${ch!.chapterId}`);
      expect(ch!.topics.some((t) => t.name === c.topic), c.id).toBe(true);
      expect(c.status).toBe('new');
    }
  });

  it('have unique ids and never repeat a chapter that already has cards', () => {
    const ids = [...FLASHCARDS, ...allBatchCards].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of allBatchCards) expect(originalChapters.has(c.chapter), c.id).toBe(false);
  });

  it('have exactly 10 cards per chapter, spread over the chapter’s topics, with no duplicate questions', () => {
    const byChapter = new Map<string, typeof allBatchCards>();
    for (const c of allBatchCards) byChapter.set(c.chapter!, [...(byChapter.get(c.chapter!) ?? []), c]);
    for (const [chapter, cards] of byChapter) {
      expect(cards, chapter).toHaveLength(10);
      expect(new Set(cards.map((c) => c.front)).size, chapter).toBe(10);
      const topics = new Set(cards.map((c) => c.topic));
      const available = CHAPTERS.find((x) => x.chapterName === chapter)!.topics.length;
      expect(topics.size, chapter).toBeGreaterThanOrEqual(Math.min(3, available));
    }
  });

  it('are well formed: readable questions and answers, no placeholders', () => {
    for (const c of allBatchCards) {
      expect(c.front.length, c.id).toBeGreaterThanOrEqual(15);
      expect(c.back.length, c.id).toBeGreaterThanOrEqual(4);
      expect(c.back.length, c.id).toBeLessThan(400);
      expect(c.front + c.back, c.id).not.toMatch(/TODO|lorem|\?\?\?|undefined/i);
      expect(c.front.trim(), c.id).toBe(c.front);
      expect(c.back.trim(), c.id).toBe(c.back);
    }
  });
});
