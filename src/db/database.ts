import Dexie, { type Table } from 'dexie';
import type { Achievement } from '@/types/achievements';
import type { Attempt, DailyStat, RevisionLog, StreakState, StudySession } from '@/types/activity';
import type { AuthRecord } from '@/types/auth';
import type { BackupFile } from '@/types/backup';
import type {
  ChapterStatusOverride,
  Deck,
  Diagram,
  Flashcard,
  Question,
  ReviewLogEntry,
  RevisionSheet,
} from '@/types/content';
import type { MockTest } from '@/types/mocks';
import type { Bookmark, Mistake, Note } from '@/types/notes';
import type { Goal, PlannerTask } from '@/types/planner';
import type { AppSettings } from '@/types/settings';

/**
 * IndexedDB database (spec Sections 1, 31, 32).
 *
 * v1 (Phase 2): auth + settings.
 * v2 (Phase 3): full content/activity schema with indexes for common queries
 * (spec Section 39: indexed Dexie queries, never load everything to filter).
 * v3: reviewLog (flashcard answer history).
 */
export class NeetPrepDatabase extends Dexie {
  auth!: Table<AuthRecord, string>;
  settings!: Table<AppSettings, string>;

  questions!: Table<Question, string>;
  attempts!: Table<Attempt, string>;
  studySessions!: Table<StudySession, string>;
  revisionLogs!: Table<RevisionLog, string>;
  dailyStats!: Table<DailyStat, string>;
  streak!: Table<StreakState, string>;

  mocks!: Table<MockTest, string>;

  decks!: Table<Deck, string>;
  flashcards!: Table<Flashcard, string>;
  reviewLog!: Table<ReviewLogEntry, string>;
  revisionSheets!: Table<RevisionSheet, string>;
  diagrams!: Table<Diagram, string>;

  notes!: Table<Note, string>;
  mistakes!: Table<Mistake, string>;
  bookmarks!: Table<Bookmark, string>;

  plannerTasks!: Table<PlannerTask, string>;
  goals!: Table<Goal, string>;

  achievements!: Table<Achievement, string>;
  chapterStatusOverrides!: Table<ChapterStatusOverride, string>;

  constructor() {
    super('neet-prep');
    this.version(1).stores({
      auth: 'id',
      settings: 'id',
    });
    this.version(2).stores({
      auth: 'id',
      settings: 'id',
      questions: 'id, subject, chapter, topic, difficulty, isPYQ, year, source, [subject+chapter], [isPYQ+subject]',
      attempts: 'id, questionId, timestamp, mode, correct, mockId, [questionId+timestamp]',
      studySessions: 'id, startedAt, subject',
      revisionLogs: 'id, chapter, timestamp',
      dailyStats: 'date',
      streak: 'id',
      mocks: 'id, status, createdAt',
      decks: 'id',
      flashcards: 'id, deckId, dueDate, status, [deckId+status]',
      revisionSheets: 'id, subject, chapter',
      diagrams: 'id, category',
      notes: 'id, updatedAt, pinned, [subject+chapter]',
      mistakes: 'id, questionId, resolved, timestamp, category',
      bookmarks: 'id, kind, refId, createdAt, [kind+refId]',
      plannerTasks: 'id, date, status',
      goals: 'id',
      achievements: 'id',
      chapterStatusOverrides: 'chapterId',
    });
    // v3: per-answer flashcard history (daily limits, statistics, undo).
    this.version(3).stores({
      reviewLog: 'id, cardId, deckId, day, ts',
    });
  }
}

export const db = new NeetPrepDatabase();

/** Re-exported for the backup/restore feature (Phase 15). */
export type { BackupFile };
