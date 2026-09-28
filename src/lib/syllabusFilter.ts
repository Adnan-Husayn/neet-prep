/**
 * Out-of-syllabus filtering (spec Section 6): the NMC NEET-UG 2024 revision
 * removed whole chapters (e.g. "Digestion and Absorption") and individual
 * topics (e.g. "Potentiometer"). Those carry `inCurrentSyllabus: false` in
 * `src/data/syllabus.ts` and are excluded from practice/mock pools,
 * weak-topic detection, recommendations and syllabus progress by default.
 *
 * The `includeOutOfSyllabus` Study setting re-includes them everywhere.
 * Unknown chapters/topics (e.g. user-imported content) are treated as
 * in-syllabus — only positively-flagged items are ever excluded.
 */
import type { Question } from '@/types/content';
import { SYLLABUS } from '@/data/syllabus';

const chapterByName = new Map<string, { inCurrentSyllabus: boolean; topics: Map<string, boolean> }>();
for (const s of SYLLABUS) {
  for (const u of s.units) {
    for (const c of u.chapters) {
      chapterByName.set(c.name, {
        inCurrentSyllabus: c.inCurrentSyllabus,
        topics: new Map(c.topics.map((t) => [t.name, t.inCurrentSyllabus])),
      });
    }
  }
}

/** True when the chapter is in the current syllabus (unknown chapters → true). */
export function isChapterInSyllabus(chapterName: string): boolean {
  const entry = chapterByName.get(chapterName);
  return entry ? entry.inCurrentSyllabus : true;
}

/** True when the topic is in the current syllabus (unknown topics → true). */
export function isTopicInSyllabus(chapterName: string, topic: string): boolean {
  const entry = chapterByName.get(chapterName);
  if (!entry) return true;
  if (!entry.inCurrentSyllabus) return false;
  const flag = entry.topics.get(topic);
  return flag ?? true;
}

/** True when a question's chapter and topic are both in the current syllabus. */
export function isQuestionInSyllabus(q: Pick<Question, 'chapter' | 'topic'>): boolean {
  return isChapterInSyllabus(q.chapter) && isTopicInSyllabus(q.chapter, q.topic);
}

/**
 * Filter a question pool by syllabus. When `includeOutOfSyllabus` is true the
 * pool is returned unchanged; otherwise out-of-syllabus questions are dropped.
 */
export function filterQuestionsBySyllabus<T extends Pick<Question, 'chapter' | 'topic'>>(
  questions: T[],
  includeOutOfSyllabus: boolean,
): T[] {
  if (includeOutOfSyllabus) return questions;
  return questions.filter(isQuestionInSyllabus);
}

/** Chapter names (from the seed syllabus) that are out of the current syllabus. */
export function outOfSyllabusChapters(): string[] {
  return [...chapterByName.entries()]
    .filter(([, e]) => !e.inCurrentSyllabus)
    .map(([name]) => name);
}

/** Out-of-syllabus topics keyed by chapter name. */
export function outOfSyllabusTopics(): { chapter: string; topic: string }[] {
  const out: { chapter: string; topic: string }[] = [];
  for (const [chapter, entry] of chapterByName) {
    if (!entry.inCurrentSyllabus) continue;
    for (const [topic, flag] of entry.topics) {
      if (!flag) out.push({ chapter, topic });
    }
  }
  return out;
}
