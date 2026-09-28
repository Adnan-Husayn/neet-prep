# PYQ Vault — Import Guide

The PYQ Vault ships **empty by design**. This app never generates, recalls, or
reconstructs official NEET questions. To practise with real previous-year
questions, import them yourself from an official source (NTA papers, NCERT
exemplars, or question banks you own) using the JSON format below.

## How to import

1. Copy `template.json` and replace the sample rows with real questions.
2. In the app, go to **PYQ Vault → Import**, paste or upload your JSON, and review.
3. The importer validates every row and reports row-level errors without
   importing anything until all rows you keep are valid.
4. Rows whose `id` already exists in your vault are skipped as duplicates
   (reported, not imported twice).

## JSON format

A JSON array of rows. Every row needs these fields:

| Field | Type | Rules |
|---|---|---|
| `id` | string | Unique across your vault, e.g. `"pyq-2024-phy-001"`. Duplicate ids are skipped. |
| `exam` | string | e.g. `"NEET-UG"`. Shown prominently in the vault. |
| `year` | number | e.g. `2024`. Used for year filters and analytics. |
| `subject` | string | `physics` \| `chemistry` \| `botany` \| `zoology` |
| `unit` | string | Unit name, e.g. `"Laws of Motion"`. |
| `chapter` | string | Chapter name, e.g. `"Laws of Motion"`. |
| `topic` | string | Topic name, e.g. `"Friction: static and kinetic"`. |
| `question` | string | The question text (plain text). |
| `options` | string[4] | Exactly 4 non-empty options. |
| `correctAnswer` | 0–3 | Index of the correct option. |
| `explanation` | string | Why the answer is correct. |
| `difficulty` | string | `easy` \| `medium` \| `hard` |
| `concept` | string | Optional short concept tag. |
| `sample` | boolean | Optional. Rows with `"sample": true` are **never imported** — they exist only to document the format. |

## Row-level errors

The importer checks each row and tells you exactly which row failed and why:
missing fields, wrong types, fewer or more than 4 options, `correctAnswer`
outside 0–3, unknown subject/difficulty, or a duplicate `id`.

## A note on honesty

Only import questions you have the right to use. Imported PYQs are displayed
with their **exam and year shown prominently**, and they are always kept
separate from the app's built-in Practice Questions in filters and analytics.

## Test data (for developers, not for studying)

These two files exist only to exercise the importer. They are **test data** —
deliberately fake, never shown to students, and not part of the app:

- `test-valid.json` — 5 clearly fake placeholder entries (unicorns, Martian
  cats, fictional compounds) that are all *valid* rows and import cleanly.
  Paste this into the importer to verify a successful import end to end.
- `test-invalid.json` — 8 rows with deliberate errors (missing id,
  `correctAnswer` out of range, 3 options instead of 4, unknown subject,
  year as a string, missing explanation, a duplicated id) to verify the
  row-level error reporting and duplicate skipping.
