/**
 * Seed syllabus (spec Section 6): current official NMC NEET-UG syllabus
 * (reduced syllabus in effect from NEET 2024 onward).
 *
 * 3 chapters per subject (12 total) — enough to demo every feature.
 * Content lives in data files, never in components (spec Section 33).
 */

import type { SyllabusSubject } from '@/types/content';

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
            topics: [
              "Newton's laws of motion",
              'Friction: static and kinetic',
              'Dynamics of circular motion',
              'Impulse and momentum',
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
            topics: [
              'Electric current and drift velocity',
              "Ohm's law, resistance and resistivity",
              "Kirchhoff's laws",
              // verify: potentiometer dropped from NMC 2024 syllabus (meter bridge retained) — confirm topic list.
              'Wheatstone bridge and potentiometer',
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
            topics: [
              'Reflection by mirrors',
              'Refraction, lenses and prisms',
              'Total internal reflection',
              'Optical instruments: microscope and telescope',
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
            topics: [
              'Ionic and covalent bonds',
              'VSEPR theory and molecular shapes',
              'Hybridisation',
              'Molecular orbital theory and hydrogen bonding',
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
            topics: [
              'Rate of reaction and rate law',
              'Order, molecularity and integrated rate equations',
              'Arrhenius equation and activation energy',
              'Catalysis',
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
            topics: [
              'Nomenclature and isomerism',
              'Bonding: valence bond and crystal field theory',
              'Colour and magnetic properties',
              'Importance and uses of coordination compounds',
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
            topics: [
              'Cell theory and types of cells',
              'Cell organelles and their functions',
              'Biomembranes: fluid mosaic model',
              'Cell division: mitosis and meiosis',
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
            topics: [
              'Light reactions and photophosphorylation',
              'Calvin cycle (C3 pathway)',
              'C4 pathway and CAM plants',
              'Factors affecting photosynthesis',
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
            topics: [
              'Flower structure and male gametophyte',
              'Female gametophyte (embryo sac)',
              'Pollination and fertilisation',
              'Seed and fruit development',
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
            // verify: Digestion and Absorption was removed from the reduced
            // NMC NEET-UG syllabus (2024 onward). Kept for completeness per
            // spec Section 6; questions still practise NCERT Class 11 biology.
            name: 'Digestion and Absorption',
            topics: [
              'Alimentary canal and digestive glands',
              'Digestion of carbohydrates, proteins and fats',
              'Absorption and assimilation',
              'Disorders of the digestive system',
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
            topics: [
              'Male and female reproductive systems',
              'Gametogenesis: spermatogenesis and oogenesis',
              'Menstrual cycle',
              'Fertilisation, pregnancy and parturition',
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
            topics: [
              'Theories of origin of life',
              'Evidences of evolution',
              'Darwinism and natural selection',
              'Human evolution',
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
  topics: string[];
}

export const CHAPTERS: ChapterRef[] = SYLLABUS.flatMap((s) =>
  s.units.flatMap((u) =>
    u.chapters.map((c) => ({
      subject: s.subject,
      unit: u.name,
      chapterId: c.id,
      chapterName: c.name,
      topics: c.topics,
    })),
  ),
);

export function getChapter(chapterId: string): ChapterRef | undefined {
  return CHAPTERS.find((c) => c.chapterId === chapterId);
}
