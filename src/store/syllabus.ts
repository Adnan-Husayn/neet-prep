import { create } from 'zustand';
import { db } from '@/db/database';
import { SYLLABUS } from '@/data/syllabus';
import { chapterSignals } from '@/lib/dashboard';
import { computeChapterStatus } from '@/lib/chapterStatus';
import type { ChapterStatus, SyllabusChapter } from '@/types/content';

export interface ChapterViewModel {
  chapter: SyllabusChapter;
  subject: string;
  unit: string;
  attempts: number;
  /** Weighted accuracy 0–1. */
  accuracy: number;
  lastRevisedAt: string | null;
  status: ChapterStatus;
  /** True when a manual override is in effect. */
  overridden: boolean;
  /** False for chapters removed from the current NMC NEET-UG syllabus. */
  inCurrentSyllabus: boolean;
  counts: {
    questions: number;
    pyqs: number;
    flashcards: number;
    diagrams: number;
    notes: number;
  };
}

interface SyllabusState {
  loaded: boolean;
  chapters: ChapterViewModel[];
  load: () => Promise<void>;
  /** Set a manual override, or null to clear it and return to the computed status. */
  setOverride: (chapterId: string, status: ChapterStatus | null) => Promise<void>;
}

export const useSyllabus = create<SyllabusState>()((set, get) => ({
  loaded: false,
  chapters: [],

  load: async () => {
    try {
      const [attempts, questions, flashcards, diagrams, notes, revisionLogs, overrides] = await Promise.all([
        db.attempts.toArray(),
        db.questions.toArray(),
        db.flashcards.toArray(),
        db.diagrams.toArray(),
        db.notes.toArray(),
        db.revisionLogs.toArray(),
        db.chapterStatusOverrides.toArray(),
      ]);

      const qById = new Map(questions.map((q) => [q.id, q]));
      const joined = attempts
        .map((a) => {
          const q = qById.get(a.questionId);
          return q ? { correct: a.correct, timestamp: a.timestamp, chapter: q.chapter, subject: q.subject } : null;
        })
        .filter((a): a is NonNullable<typeof a> => a !== null);

      const lastRevisedByChapter = new Map<string, string>();
      for (const r of revisionLogs) {
        const prev = lastRevisedByChapter.get(r.chapter);
        if (!prev || r.timestamp > prev) lastRevisedByChapter.set(r.chapter, r.timestamp);
      }

      const now = new Date();
      const signals = new Map(
        chapterSignals(joined, lastRevisedByChapter, now).map((s) => [s.chapter, s]),
      );
      const overrideByChapter = new Map(overrides.map((o) => [o.chapterId, o.status]));

      const countBy = <T,>(rows: T[], key: (r: T) => string | undefined): Map<string, number> => {
        const m = new Map<string, number>();
        for (const r of rows) {
          const k = key(r);
          if (k) m.set(k, (m.get(k) ?? 0) + 1);
        }
        return m;
      };
      const questionCount = countBy(questions.filter((q) => !q.isPYQ), (q) => q.chapter);
      const pyqCount = countBy(questions.filter((q) => q.isPYQ), (q) => q.chapter);
      const flashcardCount = countBy(flashcards, (c) => c.chapter);
      const diagramCount = countBy(diagrams, (d) => d.subCategory);
      const noteCount = countBy(notes, (n) => n.chapter);

      const chapters: ChapterViewModel[] = [];
      for (const subj of SYLLABUS) {
        for (const unit of subj.units) {
          for (const chapter of unit.chapters) {
            const sig = signals.get(chapter.name);
            const attemptsN = sig?.attempts ?? 0;
            const accuracy = sig?.accuracy ?? 0;
            const lastRevisedAt = sig?.lastRevisedAt ?? null;
            const override = overrideByChapter.get(chapter.id) ?? null;
            chapters.push({
              chapter,
              subject: subj.subject,
              unit: unit.name,
              attempts: attemptsN,
              accuracy,
              lastRevisedAt,
              status: override ?? computeChapterStatus({ attempts: attemptsN, accuracy, lastRevisedAt }, now),
              overridden: override !== null,
              inCurrentSyllabus: chapter.inCurrentSyllabus,
              counts: {
                questions: questionCount.get(chapter.name) ?? 0,
                pyqs: pyqCount.get(chapter.name) ?? 0,
                flashcards: flashcardCount.get(chapter.name) ?? 0,
                diagrams: diagramCount.get(chapter.name) ?? 0,
                notes: noteCount.get(chapter.name) ?? 0,
              },
            });
          }
        }
      }

      set({ loaded: true, chapters });
    } catch {
      set({ loaded: true });
    }
  },

  setOverride: async (chapterId, status) => {
    if (status === null) {
      await db.chapterStatusOverrides.delete(chapterId);
    } else {
      await db.chapterStatusOverrides.put({
        chapterId,
        status,
        updatedAt: new Date().toISOString(),
      });
    }
    await get().load();
  },
}));
