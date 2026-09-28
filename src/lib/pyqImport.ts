/**
 * PYQ JSON import validation (spec Section 9).
 * Pure function: parse + validate rows, report row-level errors,
 * skip `sample: true` rows and duplicate ids. Used by the PYQ Vault
 * import UI (Phase 7) and covered by unit tests here.
 */
import type { Difficulty, PyqImportRow, Question, Subject } from '@/types/content';

export interface PyqRowError {
  /** 1-based row number in the pasted/uploaded array. */
  row: number;
  id: string;
  message: string;
}

export interface PyqImportResult {
  valid: PyqImportRow[];
  errors: PyqRowError[];
  skippedSamples: number;
  skippedDuplicates: number;
}

const SUBJECTS: Subject[] = ['physics', 'chemistry', 'botany', 'zoology'];
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Validate raw parsed JSON for PYQ import.
 * @param data parsed JSON (must be an array of row objects)
 * @param existingIds ids already in the vault — matching rows are reported as duplicate skips
 */
export function validatePyqImport(data: unknown, existingIds: Set<string>): PyqImportResult {
  const result: PyqImportResult = { valid: [], errors: [], skippedSamples: 0, skippedDuplicates: 0 };
  if (!Array.isArray(data)) {
    result.errors.push({ row: 0, id: '(file)', message: 'Import must be a JSON array of question rows.' });
    return result;
  }

  const seenInFile = new Set<string>();

  data.forEach((raw, i) => {
    const row = i + 1;
    if (!isRecord(raw)) {
      result.errors.push({ row, id: `(row ${row})`, message: 'Row must be a JSON object.' });
      return;
    }
    // Sample rows document the format; they are never imported.
    if (raw.sample === true) {
      result.skippedSamples += 1;
      return;
    }

    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    const fail = (message: string) => result.errors.push({ row, id: id || `(row ${row})`, message });

    if (!id) {
      fail('Missing "id" (string).');
      return;
    }
    if (seenInFile.has(id) || existingIds.has(id)) {
      result.skippedDuplicates += 1;
      return;
    }

    if (typeof raw.exam !== 'string' || !raw.exam.trim()) fail('Missing "exam" (string), e.g. "NEET-UG".');
    if (typeof raw.year !== 'number' || !Number.isInteger(raw.year) || raw.year < 1990 || raw.year > 2100)
      fail('"year" must be a valid year number.');
    if (!SUBJECTS.includes(raw.subject as Subject))
      fail(`"subject" must be one of: ${SUBJECTS.join(', ')}.`);
    for (const f of ['unit', 'chapter', 'topic', 'question', 'explanation'] as const) {
      if (typeof raw[f] !== 'string' || !raw[f].trim()) fail(`Missing "${f}" (non-empty string).`);
    }
    if (
      !Array.isArray(raw.options) ||
      raw.options.length !== 4 ||
      raw.options.some((o) => typeof o !== 'string' || !o.trim())
    )
      fail('"options" must be an array of exactly 4 non-empty strings.');
    if (
      typeof raw.correctAnswer !== 'number' ||
      !Number.isInteger(raw.correctAnswer) ||
      raw.correctAnswer < 0 ||
      raw.correctAnswer > 3
    )
      fail('"correctAnswer" must be an integer 0–3.');
    if (!DIFFICULTIES.includes(raw.difficulty as Difficulty))
      fail(`"difficulty" must be one of: ${DIFFICULTIES.join(', ')}.`);
    if (raw.concept !== undefined && typeof raw.concept !== 'string')
      fail('"concept" must be a string when present.');

    const hadError = result.errors.some((e) => e.row === row);
    if (!hadError) {
      seenInFile.add(id);
      result.valid.push(raw as unknown as PyqImportRow);
    }
  });

  return result;
}

/** Convert a validated PYQ row into a Question record for the vault. */
export function pyqRowToQuestion(row: PyqImportRow): Question {
  return {
    id: row.id,
    subject: row.subject,
    unit: row.unit,
    chapter: row.chapter,
    topic: row.topic,
    question: row.question,
    options: row.options,
    correctAnswer: row.correctAnswer,
    explanation: row.explanation,
    concept: row.concept ?? '',
    difficulty: row.difficulty,
    // Exam + year shown prominently in the vault (spec Section 9).
    source: `${row.exam} ${row.year}`,
    isPYQ: true,
    year: row.year,
  };
}
