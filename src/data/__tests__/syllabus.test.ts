import { describe, expect, it } from 'vitest';
import { CHAPTERS, SYLLABUS } from '../syllabus';

const unitsOf = (subject: string) =>
  SYLLABUS.find((s) => s.subject === subject)!.units.map((u) => u.name);

describe('syllabus structure (NMC NEET UG 2024)', () => {
  it('has unique chapter ids and unique chapter names across all subjects', () => {
    const ids = CHAPTERS.map((c) => c.chapterId);
    const names = CHAPTERS.map((c) => c.chapterName);
    expect(new Set(ids).size).toBe(ids.length);
    // Progress, questions and flashcards are matched by chapter name.
    expect(new Set(names).size).toBe(names.length);
  });

  it('prefixes every chapter id with its subject', () => {
    const prefix = { physics: 'phy-', chemistry: 'che-', botany: 'bot-', zoology: 'zoo-' } as const;
    for (const c of CHAPTERS) {
      expect(c.chapterId.startsWith(prefix[c.subject as keyof typeof prefix]), c.chapterId).toBe(true);
    }
  });

  it('gives every chapter topics with unique names', () => {
    for (const c of CHAPTERS) {
      expect(c.topics.length, c.chapterId).toBeGreaterThan(0);
      const names = c.topics.map((t) => t.name);
      expect(new Set(names).size, c.chapterId).toBe(names.length);
    }
  });

  it('covers all 20 NMC Physics units', () => {
    expect(unitsOf('physics')).toEqual([
      'Physics and Measurement', 'Kinematics', 'Laws of Motion', 'Work, Energy and Power',
      'Rotational Motion', 'Gravitation', 'Properties of Solids and Liquids', 'Thermodynamics',
      'Kinetic Theory of Gases', 'Oscillations and Waves', 'Electrostatics', 'Current Electricity',
      'Magnetic Effects of Current and Magnetism', 'Electromagnetic Induction and Alternating Currents',
      'Electromagnetic Waves', 'Optics', 'Dual Nature of Matter and Radiation', 'Atoms and Nuclei',
      'Electronic Devices', 'Experimental Skills',
    ]);
  });

  it('covers all 20 NMC Chemistry units', () => {
    expect(unitsOf('chemistry')).toEqual([
      'Some Basic Concepts in Chemistry', 'Atomic Structure', 'Chemical Bonding and Molecular Structure',
      'Chemical Thermodynamics', 'Solutions', 'Equilibrium', 'Redox Reactions and Electrochemistry',
      'Chemical Kinetics', 'Classification of Elements and Periodicity in Properties', 'p-Block Elements',
      'd- and f-Block Elements', 'Coordination Compounds',
      'Purification and Characterisation of Organic Compounds', 'Some Basic Principles of Organic Chemistry',
      'Hydrocarbons', 'Organic Compounds Containing Halogens', 'Organic Compounds Containing Oxygen',
      'Organic Compounds Containing Nitrogen', 'Biomolecules', 'Principles Related to Practical Chemistry',
    ]);
  });

  it('covers all 10 NMC Biology units across Botany and Zoology', () => {
    const biology = new Set([...unitsOf('botany'), ...unitsOf('zoology')]);
    for (const unit of [
      'Diversity in Living World', 'Structural Organisation in Animals and Plants',
      'Cell: Structure and Function', // NMC: "Cell Structure and Function"; name kept for seeded data
      'Plant Physiology', 'Human Physiology', 'Reproduction', 'Genetics and Evolution',
      'Biology and Human Welfare', 'Biotechnology and Its Applications', 'Ecology and Environment',
    ]) {
      expect(biology.has(unit), unit).toBe(true);
    }
  });

  it('has exactly one unit entry per unit name within a subject', () => {
    for (const s of SYLLABUS) {
      const names = s.units.map((u) => u.name);
      expect(new Set(names).size, s.subject).toBe(names.length);
    }
  });

  it('flags only the known removals as out of syllabus', () => {
    const flagged = CHAPTERS.flatMap((c) => [
      ...(c.inCurrentSyllabus ? [] : [`chapter:${c.chapterName}`]),
      ...c.topics.filter((t) => c.inCurrentSyllabus && !t.inCurrentSyllabus).map((t) => `topic:${t.name}`),
    ]);
    expect(flagged).toEqual(['topic:Potentiometer', 'chapter:Digestion and Absorption']);
    const digestion = CHAPTERS.find((c) => c.chapterId === 'zoo-digestion')!;
    expect(digestion.topics.every((t) => !t.inCurrentSyllabus)).toBe(true);
  });

  it('keeps Photorespiration in syllabus (listed in the NMC notice)', () => {
    const photosynthesis = CHAPTERS.find((c) => c.chapterId === 'bot-photosynthesis')!;
    expect(photosynthesis.topics.find((t) => t.name === 'Photorespiration')?.inCurrentSyllabus).toBe(true);
  });

  it('keeps the 12 originally seeded chapters (ids, names, units) unchanged', () => {
    const seeded: Array<[string, string, string]> = [
      ['phy-laws-of-motion', 'Laws of Motion', 'Laws of Motion'],
      ['phy-current-electricity', 'Current Electricity', 'Current Electricity'],
      ['phy-ray-optics', 'Ray Optics and Optical Instruments', 'Optics'],
      ['che-chemical-bonding', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure'],
      ['che-chemical-kinetics', 'Chemical Kinetics', 'Chemical Kinetics'],
      ['che-coordination-compounds', 'Coordination Compounds', 'Coordination Compounds'],
      ['bot-cell', 'Cell: The Unit of Life', 'Cell: Structure and Function'],
      ['bot-photosynthesis', 'Photosynthesis in Higher Plants', 'Plant Physiology'],
      ['bot-sexual-reproduction', 'Sexual Reproduction in Flowering Plants', 'Reproduction'],
      ['zoo-digestion', 'Digestion and Absorption', 'Human Physiology'],
      ['zoo-human-reproduction', 'Human Reproduction', 'Human Physiology'],
      ['zoo-evolution', 'Evolution', 'Genetics and Evolution'],
    ];
    for (const [id, name, unit] of seeded) {
      const c = CHAPTERS.find((x) => x.chapterId === id);
      expect(c?.chapterName, id).toBe(name);
      expect(c?.unit, id).toBe(unit);
    }
  });

  it('has 83 chapters: 28 Physics, 23 Chemistry, 17 Botany, 15 Zoology', () => {
    const count = (s: string) => CHAPTERS.filter((c) => c.subject === s).length;
    expect([count('physics'), count('chemistry'), count('botany'), count('zoology')]).toEqual([28, 23, 17, 15]);
  });
});
