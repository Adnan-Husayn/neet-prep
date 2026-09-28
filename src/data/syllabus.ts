/**
 * Seed syllabus (spec Section 6): current official NMC NEET-UG syllabus
 * (reduced syllabus in effect from NEET 2024 onward).
 *
 * 3 chapters per subject (12 total) — enough to demo every feature.
 * Content lives in data files, never in components (spec Section 33).
 *
 * Out-of-syllabus marking: chapters/topics removed by the NMC 2024 revision
 * carry `inCurrentSyllabus: false` and are excluded from practice/mock pools,
 * weak-topic detection, recommendations and syllabus progress by default
 * (re-includable via the Study setting "Include out-of-syllabus content").
 * Where NMC inclusion is uncertain, a `// verify` comment is kept and the
 * item stays in-syllabus rather than being silently dropped.
 */

import type { SyllabusSubject, SyllabusTopic } from '@/types/content';

/** Shorthand: every topic is in the current syllabus unless flagged otherwise. */
function T(name: string, inCurrentSyllabus = true): SyllabusTopic {
  return { name, inCurrentSyllabus };
}

export const SYLLABUS: SyllabusSubject[] = [
  {
    subject: 'physics',
    units: [
      {
        name: 'Laws of Motion',
        chapters: [
          {
            id: 'phy-laws-of-motion',
            name: 'Laws of Motion',
            inCurrentSyllabus: true,
            topics: [
              T("Newton's laws of motion"),
              T('Friction: static and kinetic'),
              T('Dynamics of circular motion'),
              T('Impulse and momentum'),
            ],
          },
        ],
      },
      {
        name: 'Current Electricity',
        chapters: [
          {
            id: 'phy-current-electricity',
            name: 'Current Electricity',
            inCurrentSyllabus: true,
            topics: [
              T('Electric current and drift velocity'),
              T("Ohm's law, resistance and resistivity"),
              T("Kirchhoff's laws"),
              T('Wheatstone bridge'),
              // Removed from the NMC NEET-UG 2024 syllabus (Unit 12 Current
              // Electricity deletions: potentiometer — principle and
              // applications, comparing EMF of two cells, internal resistance
              // measurement). Meter bridge is retained.
              T('Potentiometer', false),
            ],
          },
        ],
      },
      {
        name: 'Optics',
        chapters: [
          {
            id: 'phy-ray-optics',
            name: 'Ray Optics and Optical Instruments',
            inCurrentSyllabus: true,
            topics: [
              T('Reflection by mirrors'),
              T('Refraction, lenses and prisms'),
              T('Total internal reflection'),
              T('Optical instruments: microscope and telescope'),
            ],
          },
        ],
      },
    ],
  },
  {
    subject: 'chemistry',
    units: [
      {
        name: 'Chemical Bonding and Molecular Structure',
        chapters: [
          {
            id: 'che-chemical-bonding',
            name: 'Chemical Bonding and Molecular Structure',
            inCurrentSyllabus: true,
            topics: [
              T('Ionic and covalent bonds'),
              T('VSEPR theory and molecular shapes'),
              T('Hybridisation'),
              T('Molecular orbital theory and hydrogen bonding'),
            ],
          },
        ],
      },
      {
        name: 'Chemical Kinetics',
        chapters: [
          {
            id: 'che-chemical-kinetics',
            name: 'Chemical Kinetics',
            inCurrentSyllabus: true,
            topics: [
              T('Rate of reaction and rate law'),
              T('Order, molecularity and integrated rate equations'),
              T('Arrhenius equation and activation energy'),
              T('Catalysis'),
            ],
          },
        ],
      },
      {
        name: 'Coordination Compounds',
        chapters: [
          {
            id: 'che-coordination-compounds',
            name: 'Coordination Compounds',
            inCurrentSyllabus: true,
            topics: [
              T('Nomenclature and isomerism'),
              T('Bonding: valence bond and crystal field theory'),
              T('Colour and magnetic properties'),
              T('Importance and uses of coordination compounds'),
            ],
          },
        ],
      },
    ],
  },
  {
    subject: 'botany',
    units: [
      {
        name: 'Cell: Structure and Function',
        chapters: [
          {
            id: 'bot-cell',
            name: 'Cell: The Unit of Life',
            inCurrentSyllabus: true,
            topics: [
              T('Cell theory and types of cells'),
              T('Cell organelles and their functions'),
              T('Biomembranes: fluid mosaic model'),
              T('Cell division: mitosis and meiosis'),
            ],
          },
        ],
      },
      {
        name: 'Plant Physiology',
        chapters: [
          {
            id: 'bot-photosynthesis',
            name: 'Photosynthesis in Higher Plants',
            inCurrentSyllabus: true,
            topics: [
              T('Light reactions and photophosphorylation'),
              T('Calvin cycle (C3 pathway)'),
              T('C4 pathway and CAM plants'),
              T('Factors affecting photosynthesis'),
            ],
          },
        ],
      },
      {
        name: 'Reproduction',
        chapters: [
          {
            id: 'bot-sexual-reproduction',
            name: 'Sexual Reproduction in Flowering Plants',
            inCurrentSyllabus: true,
            topics: [
              T('Flower structure and male gametophyte'),
              T('Female gametophyte (embryo sac)'),
              T('Pollination and fertilisation'),
              T('Seed and fruit development'),
            ],
          },
        ],
      },
    ],
  },
  {
    subject: 'zoology',
    units: [
      {
        name: 'Human Physiology',
        chapters: [
          {
            id: 'zoo-digestion',
            // Removed from the NMC NEET-UG 2024 syllabus: "Digestion and
            // Absorption" is a deleted chapter (Class 11 Zoology). Kept with
            // its content flagged out-of-syllabus so existing data and the
            // question bank stay intact; excluded from practice/mocks/weak
            // topics/recommendations/progress by default.
            name: 'Digestion and Absorption',
            inCurrentSyllabus: false,
            topics: [
              T('Alimentary canal and digestive glands', false),
              T('Digestion of carbohydrates, proteins and fats', false),
              T('Absorption and assimilation', false),
              T('Disorders of the digestive system', false),
            ],
          },
        ],
      },
      {
        name: 'Human Physiology',
        chapters: [
          {
            id: 'zoo-human-reproduction',
            name: 'Human Reproduction',
            inCurrentSyllabus: true,
            topics: [
              T('Male and female reproductive systems'),
              T('Gametogenesis: spermatogenesis and oogenesis'),
              T('Menstrual cycle'),
              T('Fertilisation, pregnancy and parturition'),
            ],
          },
        ],
      },
      {
        name: 'Genetics and Evolution',
        chapters: [
          {
            id: 'zoo-evolution',
            name: 'Evolution',
            inCurrentSyllabus: true,
            topics: [
              T('Theories of origin of life'),
              T('Evidences of evolution'),
              T('Darwinism and natural selection'),
              T('Human evolution'),
            ],
          },
        ],
      },
    ],
  },
];

/** Flat lookup: chapterId → { subject, unit, chapter }. */
export interface ChapterRef {
  subject: string;
  unit: string;
  chapterId: string;
  chapterName: string;
  /** True when the chapter is in the current NMC NEET-UG syllabus. */
  inCurrentSyllabus: boolean;
  topics: SyllabusTopic[];
}

export const CHAPTERS: ChapterRef[] = SYLLABUS.flatMap((s) =>
  s.units.flatMap((u) =>
    u.chapters.map((c) => ({
      subject: s.subject,
      unit: u.name,
      chapterId: c.id,
      chapterName: c.name,
      inCurrentSyllabus: c.inCurrentSyllabus,
      topics: c.topics,
    })),
  ),
);

export function getChapter(chapterId: string): ChapterRef | undefined {
  return CHAPTERS.find((c) => c.chapterId === chapterId);
}
