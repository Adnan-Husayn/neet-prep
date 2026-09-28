/**
 * Import-fixture tests: the JSON files in data/pyq/ exercise the real
 * validator exactly the way a user pasting them into the importer would.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validatePyqImport } from '../pyqImport';

function loadFixture(name: string): unknown {
  const path = resolve(__dirname, '../../../data/pyq', name);
  return JSON.parse(readFileSync(path, 'utf-8'));
}

describe('data/pyq import fixtures', () => {
  it('test-valid.json imports cleanly: 5 valid rows, no errors', () => {
    const result = validatePyqImport(loadFixture('test-valid.json'), new Set());
    expect(result.valid).toHaveLength(5);
    expect(result.errors).toHaveLength(0);
    expect(result.skippedSamples).toBe(0);
    expect(result.skippedDuplicates).toBe(0);
  });

  it('test-invalid.json reports every deliberate error and skips the duplicate', () => {
    const result = validatePyqImport(loadFixture('test-invalid.json'), new Set());
    expect(result.valid).toHaveLength(1); // first of the duplicated-id pair
    expect(result.errors).toHaveLength(6);
    expect(result.skippedDuplicates).toBe(1);
    const rows = result.errors.map((e) => e.row).sort((a, b) => a - b);
    expect(rows).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
