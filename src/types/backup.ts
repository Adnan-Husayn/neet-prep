/**
 * Backup file format (spec Section 30). Every export carries a
 * `schemaVersion` so older backups stay importable after updates.
 */

export const BACKUP_SCHEMA_VERSION = 3;

export interface BackupFile {
  schemaVersion: number;
  exportedAt: string;
  username: string;
  data: {
    settings?: unknown[];
    questions?: unknown[];
    attempts?: unknown[];
    studySessions?: unknown[];
    revisionLogs?: unknown[];
    mocks?: unknown[];
    flashcards?: unknown[];
    reviewLog?: unknown[];
    decks?: unknown[];
    notes?: unknown[];
    mistakes?: unknown[];
    bookmarks?: unknown[];
    plannerTasks?: unknown[];
    goals?: unknown[];
    diagrams?: unknown[];
    dailyStats?: unknown[];
    streak?: unknown[];
    achievements?: unknown[];
    chapterStatusOverrides?: unknown[];
    revisionSheets?: unknown[];
  };
}
