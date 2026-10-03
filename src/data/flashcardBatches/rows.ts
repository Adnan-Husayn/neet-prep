import type { Flashcard } from '@/types/content';
import { CHAPTERS } from '../syllabus';

/**
 * Compact flashcard row: chapter id, index into that chapter's syllabus topics,
 * question side, answer side. Ids are generated (`fc-<chapterId>-NN`, in row
 * order), so a row's position within its chapter must not change once shipped.
 */
export type CardRow = [chapterId: string, topicIndex: number, front: string, back: string];

const CHAPTER_BY_ID = new Map(CHAPTERS.map((c) => [c.chapterId, c]));

export function buildBatch(rows: CardRow[]): Flashcard[] {
  const perChapter = new Map<string, number>();
  const today = new Date().toISOString().slice(0, 10);
  return rows.map(([chapterId, topicIndex, front, back]) => {
    const chapter = CHAPTER_BY_ID.get(chapterId);
    if (!chapter) throw new Error(`Unknown chapter id in flashcard batch: ${chapterId}`);
    const topic = chapter.topics[topicIndex];
    if (!topic) throw new Error(`Chapter ${chapterId} has no topic index ${topicIndex}`);
    const n = (perChapter.get(chapterId) ?? 0) + 1;
    perChapter.set(chapterId, n);
    return {
      id: `fc-${chapterId}-${String(n).padStart(2, '0')}`,
      deckId: `deck-${chapterId}`,
      subject: chapter.subject as Flashcard['subject'],
      chapter: chapter.chapterName,
      topic: topic.name,
      front,
      back,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueDate: today,
      status: 'new' as const,
      lastReviewedAt: null,
    };
  });
}
