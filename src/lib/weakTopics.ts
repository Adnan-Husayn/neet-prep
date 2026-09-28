/**
 * Weak-topic detection (spec Section 19). Pure functions, unit tested.
 *
 * Rules:
 * - Only topics with at least 10 attempts (avoid noise).
 * - Recent attempts (last 30 days) count double.
 * - Weak = weighted accuracy < 65%.
 * - Rank by lowest accuracy, then by PYQ frequency (important chapters first).
 */

import type { Attempt } from '@/types/activity';
import { isChapterInSyllabus, isTopicInSyllabus } from './syllabusFilter';

export interface WeakTopic {
  topic: string;
  chapter: string;
  subject: string;
  attempts: number;
  weightedAccuracy: number; // 0–1
  pyqFrequency: number;
}

interface AttemptWithMeta extends Attempt {
  topic: string;
  chapter: string;
  subject: string;
}

const RECENT_DAYS = 30;
const MIN_ATTEMPTS = 10;
const WEAK_THRESHOLD = 0.65;

export interface DetectWeakTopicsOptions {
  /** Re-include chapters/topics removed from the current NMC syllabus. */
  includeOutOfSyllabus?: boolean;
}

export function detectWeakTopics(
  attempts: AttemptWithMeta[],
  pyqFrequencyByChapter: Map<string, number>,
  now: Date = new Date(),
  opts: DetectWeakTopicsOptions = {},
): WeakTopic[] {
  const recentCutoff = now.getTime() - RECENT_DAYS * 86_400_000;
  const byTopic = new Map<
    string,
    { correct: number; total: number; raw: number; chapter: string; subject: string }
  >();

  for (const a of attempts) {
    if (
      !opts.includeOutOfSyllabus &&
      (!isChapterInSyllabus(a.chapter) || !isTopicInSyllabus(a.chapter, a.topic))
    ) {
      continue;
    }
    const key = `${a.subject}|||${a.chapter}|||${a.topic}`;
    let entry = byTopic.get(key);
    if (!entry) {
      entry = { correct: 0, total: 0, raw: 0, chapter: a.chapter, subject: a.subject };
      byTopic.set(key, entry);
    }
    const weight = new Date(a.timestamp).getTime() >= recentCutoff ? 2 : 1;
    entry.raw += 1;
    entry.total += weight;
    if (a.correct) entry.correct += weight;
  }

  const weak: WeakTopic[] = [];
  for (const [key, entry] of byTopic) {
    // Noise gate uses raw attempts; accuracy uses recency weighting.
    if (entry.raw < MIN_ATTEMPTS) continue;
    const weightedAccuracy = entry.correct / entry.total;
    if (weightedAccuracy >= WEAK_THRESHOLD) continue;
    const [, chapter = '', topic = ''] = key.split('|||');
    weak.push({
      topic,
      chapter,
      subject: entry.subject,
      attempts: entry.total,
      weightedAccuracy,
      pyqFrequency: pyqFrequencyByChapter.get(chapter) ?? 0,
    });
  }

  weak.sort((a, b) => {
    if (a.weightedAccuracy !== b.weightedAccuracy) return a.weightedAccuracy - b.weightedAccuracy;
    return b.pyqFrequency - a.pyqFrequency;
  });
  return weak;
}
