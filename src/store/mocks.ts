/**
 * Mock test store (spec Section 10): creation, autosave, submission.
 * Scoring and selection are pure functions in src/lib/mockScoring.ts.
 */
import { create } from 'zustand';
import { db } from '@/db/database';
import { NEET_PATTERN } from '@/lib/examPattern';
import { scoreMock, selectMockQuestions, type MockSpec } from '@/lib/mockScoring';
import { filterQuestionsBySyllabus } from '@/lib/syllabusFilter';
import { applyMistakeOutcome } from '@/lib/mistakeOutcomes';
import { recordAttemptAggregate, recordMockAggregate } from '@/lib/aggregates';
import type { Difficulty, Question, Subject } from '@/types/content';
import type { MockTest } from '@/types/mocks';

export const MOCK_SUBJECTS: Subject[] = ['physics', 'chemistry', 'botany', 'zoology'];

export const SUBJECT_LABELS: Record<Subject, string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  botany: 'Botany',
  zoology: 'Zoology',
};

export interface CustomMockForm {
  subjects: Subject[];
  count: number;
  durationMin: number;
  easyPct: number;
  mediumPct: number;
  hardPct: number;
}

interface MocksState {
  mocks: MockTest[];
  loaded: boolean;
  loadMocks: () => Promise<void>;
  /** Bank availability for the setup screen. */
  availability: () => Promise<{ total: number; perSubject: Record<Subject, number>; chapters: { subject: Subject; chapter: string; count: number }[] }>;
  createMock: (
    spec: MockSpec,
    opts: { name: string; durationMin: number },
  ) => Promise<{ ok: true; id: string } | { ok: false; available: number; requested: number }>;
  getMock: (id: string) => Promise<MockTest | undefined>;
  saveProgress: (id: string, progress: Pick<MockTest, 'responses' | 'markedForReview' | 'visited'>) => Promise<void>;
  submitMock: (id: string, timeByQuestionSec: Record<string, number>) => Promise<MockTest | null>;
  abandonMock: (id: string) => Promise<void>;
}

async function nextMockNumber(prefix: string): Promise<number> {
  const count = await db.mocks.filter((m) => m.config.name.startsWith(prefix)).count();
  return count + 1;
}

/** Fetch only the questions needed for a spec (never the whole bank). */
async function fetchPool(spec: MockSpec): Promise<Question[]> {
  const settings = await db.settings.get('settings');
  const includeOut = settings?.includeOutOfSyllabus ?? false;
  const filter = (qs: Question[]) => filterQuestionsBySyllabus(qs, includeOut);
  if (spec.kind === 'full') {
    const per = await Promise.all(MOCK_SUBJECTS.map((s) => db.questions.where('subject').equals(s).toArray()));
    return filter(per.flat());
  }
  if (spec.kind === 'subject') {
    return filter(await db.questions.where('subject').equals(spec.subject).toArray());
  }
  if (spec.kind === 'chapter') {
    return filter(await db.questions.where('[subject+chapter]').equals([spec.subject, spec.chapter]).toArray());
  }
  const per = await Promise.all(spec.subjects.map((s) => db.questions.where('subject').equals(s).toArray()));
  return filter(per.flat());
}

export const useMocks = create<MocksState>()((set) => ({
  mocks: [],
  loaded: false,

  async loadMocks() {
    const mocks = await db.mocks.orderBy('createdAt').reverse().toArray();
    set({ mocks, loaded: true });
  },

  async availability() {
    const settings = await db.settings.get('settings');
    const includeOut = settings?.includeOutOfSyllabus ?? false;
    const counts = await Promise.all(
      MOCK_SUBJECTS.map(async (s) => {
        const qs = await db.questions.where('subject').equals(s).toArray();
        return { subject: s, count: filterQuestionsBySyllabus(qs, includeOut).length };
      }),
    );
    const perSubject = Object.fromEntries(counts.map((c) => [c.subject, c.count])) as Record<Subject, number>;
    const total = counts.reduce((a, c) => a + c.count, 0);
    // Chapter counts: one pass over the small per-subject sets is fine here
    // because this only runs on the setup screen.
    const chapters: { subject: Subject; chapter: string; count: number }[] = [];
    for (const s of MOCK_SUBJECTS) {
      const qs = filterQuestionsBySyllabus(
        await db.questions.where('subject').equals(s).toArray(),
        includeOut,
      );
      const byChapter = new Map<string, number>();
      for (const q of qs) byChapter.set(q.chapter, (byChapter.get(q.chapter) ?? 0) + 1);
      for (const [chapter, count] of byChapter) chapters.push({ subject: s, chapter, count });
    }
    chapters.sort((a, b) => a.subject.localeCompare(b.subject) || a.chapter.localeCompare(b.chapter));
    return { total, perSubject, chapters };
  },

  async createMock(spec, opts) {
    const pool = await fetchPool(spec);
    const selection = selectMockQuestions(pool, spec, NEET_PATTERN);
    if (!selection.ok) return { ok: false, available: selection.available, requested: selection.requested };

    const byId = new Map(pool.map((q) => [q.id, q]));
    const ordered = selection.questionIds.map((id) => byId.get(id)).filter((q): q is Question => !!q);
    const subjects = [...new Set(ordered.map((q) => q.subject))];
    // Section order for the exam interface: Physics, Chemistry, Botany, Zoology.
    const questionIds = MOCK_SUBJECTS.flatMap((s) => ordered.filter((q) => q.subject === s).map((q) => q.id));

    const now = Date.now();
    const mock: MockTest = {
      id: crypto.randomUUID(),
      config: {
        type: spec.kind,
        name: opts.name,
        questionIds,
        durationSec: opts.durationMin * 60,
        marksCorrect: NEET_PATTERN.marksCorrect,
        marksIncorrect: NEET_PATTERN.marksIncorrect,
        subjects,
      },
      responses: {},
      markedForReview: [],
      visited: [],
      startedAt: new Date(now).toISOString(),
      endsAt: now + opts.durationMin * 60 * 1000,
      status: 'in-progress',
      result: null,
      createdAt: new Date(now).toISOString(),
    };
    await db.mocks.add(mock);
    const mocks = await db.mocks.orderBy('createdAt').reverse().toArray();
    set({ mocks, loaded: true });
    return { ok: true, id: mock.id };
  },

  async getMock(id) {
    return db.mocks.get(id);
  },

  async saveProgress(id, progress) {
    await db.mocks.update(id, progress);
  },

  async submitMock(id, timeByQuestionSec) {
    const mock = await db.mocks.get(id);
    if (!mock || mock.status !== 'in-progress') return null;
    const questions = await db.questions.bulkGet(mock.config.questionIds);
    const byId = new Map<string, Question>();
    for (const q of questions) if (q) byId.set(q.id, q);
    const ordered = mock.config.questionIds.map((qid) => byId.get(qid)).filter((q): q is Question => !!q);

    const timeUsedSec = Math.max(0, (Date.now() - new Date(mock.startedAt).getTime()) / 1000);
    const result = scoreMock(ordered, mock.responses, NEET_PATTERN, new Date().toISOString(), timeUsedSec);

    // Record one attempt per question (mode 'mock') and auto-add mistakes,
    // exactly like practice sessions do.
    const nowIso = new Date().toISOString();
    for (const q of ordered) {
      const sel = mock.responses[q.id] ?? null;
      const correct = sel !== null && sel === q.correctAnswer;
      await db.attempts.add({
        id: crypto.randomUUID(),
        questionId: q.id,
        selectedAnswer: sel,
        correct,
        timeSpentSec: Math.max(0, Math.round(timeByQuestionSec[q.id] ?? 0)),
        mode: 'mock',
        mockId: id,
        timestamp: nowIso,
      });
      await recordAttemptAggregate(correct, nowIso);
      await applyMistakeOutcome(q.id, correct, sel, q.correctAnswer, 'mock');
    }
    await recordMockAggregate(nowIso);

    const updated: MockTest = { ...mock, status: 'completed', result };
    await db.mocks.put(updated);
    const mocks = await db.mocks.orderBy('createdAt').reverse().toArray();
    set({ mocks, loaded: true });
    return updated;
  },

  async abandonMock(id) {
    await db.mocks.update(id, { status: 'abandoned' });
    const mocks = await db.mocks.orderBy('createdAt').reverse().toArray();
    set({ mocks, loaded: true });
  },
}));

export async function suggestMockName(kind: MockSpec['kind'], subject?: Subject): Promise<string> {
  if (kind === 'full') return `NEET Mock #${await nextMockNumber('NEET Mock #')}`;
  if (kind === 'subject' && subject) {
    const label = SUBJECT_LABELS[subject];
    return `${label} Mock #${await nextMockNumber(`${label} Mock #`)}`;
  }
  if (kind === 'chapter') return `Chapter Mock #${await nextMockNumber('Chapter Mock #')}`;
  return `Custom Mock #${await nextMockNumber('Custom Mock #')}`;
}

export function defaultCustomForm(): CustomMockForm {
  return { subjects: [...MOCK_SUBJECTS], count: 30, durationMin: 30, easyPct: 20, mediumPct: 60, hardPct: 20 };
}

/** Normalise difficulty percentages so they sum to 100. */
export function normaliseMix(form: CustomMockForm): Record<Difficulty, number> {
  const total = form.easyPct + form.mediumPct + form.hardPct;
  if (total <= 0) return { easy: 34, medium: 33, hard: 33 };
  const round = (v: number) => Math.round((v / total) * 100);
  const easy = round(form.easyPct);
  const medium = round(form.mediumPct);
  return { easy, medium, hard: 100 - easy - medium };
}
