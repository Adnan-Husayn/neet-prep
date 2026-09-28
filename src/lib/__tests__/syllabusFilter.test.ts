import { describe, expect, it } from 'vitest';
import {
  filterQuestionsBySyllabus,
  isChapterInSyllabus,
  isQuestionInSyllabus,
  isTopicInSyllabus,
  outOfSyllabusChapters,
  outOfSyllabusTopics,
} from '@/lib/syllabusFilter';

describe('syllabusFilter', () => {
  it('flags the NMC-2024-removed chapter and topic', () => {
    expect(isChapterInSyllabus('Digestion and Absorption')).toBe(false);
    expect(isChapterInSyllabus('Current Electricity')).toBe(true);
    expect(isTopicInSyllabus('Current Electricity', 'Potentiometer')).toBe(false);
    expect(isTopicInSyllabus('Current Electricity', 'Wheatstone bridge')).toBe(true);
  });

  it('treats unknown chapters/topics as in-syllabus (never silently drops imports)', () => {
    expect(isChapterInSyllabus('Some Imported Chapter')).toBe(true);
    expect(isTopicInSyllabus('Current Electricity', 'Some Imported Topic')).toBe(true);
    expect(isTopicInSyllabus('Unknown Chapter', 'Whatever')).toBe(true);
  });

  it('lists every out-of-syllabus item', () => {
    expect(outOfSyllabusChapters()).toEqual(['Digestion and Absorption']);
    expect(outOfSyllabusTopics()).toEqual([
      { chapter: 'Current Electricity', topic: 'Potentiometer' },
    ]);
  });

  it('filters question pools, preserving everything when the setting is on', () => {
    const pool = [
      { chapter: 'Digestion and Absorption', topic: 'Absorption and assimilation' },
      { chapter: 'Current Electricity', topic: 'Potentiometer' },
      { chapter: 'Current Electricity', topic: 'Wheatstone bridge' },
      { chapter: 'Evolution', topic: 'Darwinism and natural selection' },
    ];
    const filtered = filterQuestionsBySyllabus(pool, false);
    expect(filtered.map((q) => q.topic)).toEqual([
      'Wheatstone bridge',
      'Darwinism and natural selection',
    ]);
    expect(filterQuestionsBySyllabus(pool, true)).toHaveLength(4);
    expect(isQuestionInSyllabus(pool[0]!)).toBe(false);
    expect(isQuestionInSyllabus(pool[2]!)).toBe(true);
  });
});
