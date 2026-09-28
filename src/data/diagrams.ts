/**
 * Seed diagrams — 4 simple schematic SVGs (spec Section 14).
 * Hand-drawn schematics for study, not copies of textbook figures.
 * Labels double as tap hotspots (x/y in % of the canvas).
 */

import type { Diagram } from '@/types/content';

const WHEATSTONE_SVG = `<svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wheatstone bridge circuit">
  <rect x="10" y="10" width="380" height="240" fill="none" stroke="currentColor" stroke-width="1" opacity="0.15" rx="8"/>
  <line x1="200" y1="30" x2="200" y2="230" stroke="currentColor" stroke-width="2"/>
  <line x1="60" y1="130" x2="340" y2="130" stroke="currentColor" stroke-width="2"/>
  <line x1="200" y1="30" x2="60" y2="130" stroke="currentColor" stroke-width="2"/>
  <line x1="200" y1="30" x2="340" y2="130" stroke="currentColor" stroke-width="2"/>
  <line x1="200" y1="230" x2="60" y2="130" stroke="currentColor" stroke-width="2"/>
  <line x1="200" y1="230" x2="340" y2="130" stroke="currentColor" stroke-width="2"/>
  <rect x="118" y="66" width="34" height="14" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2"/>
  <rect x="248" y="66" width="34" height="14" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2"/>
  <rect x="118" y="180" width="34" height="14" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2"/>
  <rect x="248" y="180" width="34" height="14" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2"/>
  <circle cx="200" cy="130" r="12" fill="none" stroke="currentColor" stroke-width="2"/>
  <text x="200" y="135" text-anchor="middle" font-size="12" fill="currentColor">G</text>
  <circle cx="200" cy="30" r="5" fill="currentColor"/><circle cx="200" cy="230" r="5" fill="currentColor"/>
  <text x="105" y="62" font-size="13" fill="currentColor">P</text>
  <text x="300" y="62" font-size="13" fill="currentColor">Q</text>
  <text x="105" y="210" font-size="13" fill="currentColor">R</text>
  <text x="300" y="210" font-size="13" fill="currentColor">S</text>
  <text x="200" y="252" text-anchor="middle" font-size="12" fill="currentColor">Battery across A–B</text>
</svg>`;

const LENS_SVG = `<svg viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Convex lens ray diagram">
  <rect x="10" y="10" width="380" height="220" fill="none" stroke="currentColor" stroke-width="1" opacity="0.15" rx="8"/>
  <line x1="20" y1="120" x2="380" y2="120" stroke="currentColor" stroke-width="1.5"/>
  <path d="M200,30 Q185,120 200,210 Q215,120 200,30" fill="none" stroke="currentColor" stroke-width="2.5"/>
  <line x1="140" y1="112" x2="140" y2="128" stroke="currentColor" stroke-width="2"/>
  <line x1="260" y1="112" x2="260" y2="128" stroke="currentColor" stroke-width="2"/>
  <text x="140" y="145" text-anchor="middle" font-size="12" fill="currentColor">F</text>
  <text x="260" y="145" text-anchor="middle" font-size="12" fill="currentColor">F</text>
  <line x1="60" y1="120" x2="60" y2="60" stroke="currentColor" stroke-width="3"/>
  <polygon points="60,60 56,68 64,68" fill="currentColor"/>
  <line x1="60" y1="60" x2="200" y2="60" stroke="#e11d48" stroke-width="1.8"/>
  <line x1="200" y1="60" x2="330" y2="120" stroke="#e11d48" stroke-width="1.8"/>
  <line x1="60" y1="60" x2="200" y2="120" stroke="#2563eb" stroke-width="1.8"/>
  <line x1="200" y1="120" x2="330" y2="120" stroke="#2563eb" stroke-width="1.8"/>
  <line x1="60" y1="60" x2="140" y2="120" stroke="#16a34a" stroke-width="1.8"/>
  <line x1="140" y1="120" x2="330" y2="60" stroke="#16a34a" stroke-width="1.8" stroke-dasharray="5,4"/>
  <line x1="330" y1="120" x2="330" y2="180" stroke="currentColor" stroke-width="3"/>
  <polygon points="330,180 326,172 334,172" fill="currentColor"/>
  <text x="330" y="200" text-anchor="middle" font-size="12" fill="currentColor">Image</text>
  <text x="60" y="200" text-anchor="middle" font-size="12" fill="currentColor">Object</text>
</svg>`;

const CELL_SVG = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plant cell schematic">
  <rect x="10" y="10" width="380" height="280" fill="none" stroke="currentColor" stroke-width="1" opacity="0.15" rx="8"/>
  <rect x="60" y="50" width="280" height="200" rx="40" fill="none" stroke="currentColor" stroke-width="2.5"/>
  <rect x="70" y="60" width="260" height="180" rx="32" fill="none" stroke="currentColor" stroke-width="1" opacity="0.5"/>
  <ellipse cx="200" cy="150" rx="45" ry="35" fill="none" stroke="currentColor" stroke-width="2"/>
  <circle cx="200" cy="150" r="12" fill="none" stroke="currentColor" stroke-width="1.5"/>
  <ellipse cx="300" cy="100" rx="28" ry="16" fill="none" stroke="#16a34a" stroke-width="2"/>
  <ellipse cx="110" cy="200" rx="22" ry="30" fill="none" stroke="currentColor" stroke-width="2"/>
  <circle cx="290" cy="200" r="10" fill="none" stroke="currentColor" stroke-width="1.5"/>
  <circle cx="130" cy="100" r="6" fill="currentColor" opacity="0.6"/>
  <circle cx="250" cy="210" r="6" fill="currentColor" opacity="0.6"/>
  <text x="200" y="285" text-anchor="middle" font-size="12" fill="currentColor">Nucleus</text>
  <text x="300" y="72" text-anchor="middle" font-size="12" fill="#16a34a">Chloroplast</text>
  <text x="110" y="248" text-anchor="middle" font-size="12" fill="currentColor">Vacuole</text>
  <text x="200" y="40" text-anchor="middle" font-size="12" fill="currentColor">Cell wall + membrane</text>
</svg>`;

const FLOWER_SVG = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Longitudinal section of a flower">
  <rect x="10" y="10" width="380" height="280" fill="none" stroke="currentColor" stroke-width="1" opacity="0.15" rx="8"/>
  <line x1="200" y1="290" x2="200" y2="200" stroke="#16a34a" stroke-width="6"/>
  <ellipse cx="200" cy="190" rx="30" ry="40" fill="none" stroke="currentColor" stroke-width="2.5"/>
  <circle cx="200" cy="195" r="12" fill="none" stroke="#e11d48" stroke-width="2"/>
  <line x1="200" y1="150" x2="200" y2="90" stroke="currentColor" stroke-width="2.5"/>
  <circle cx="200" cy="82" r="10" fill="none" stroke="currentColor" stroke-width="2"/>
  <ellipse cx="120" cy="120" rx="12" ry="22" fill="none" stroke="currentColor" stroke-width="2"/>
  <ellipse cx="280" cy="120" rx="12" ry="22" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M120,98 Q90,60 60,55 Q95,70 112,95" fill="none" stroke="#e11d48" stroke-width="2"/>
  <path d="M280,98 Q310,60 340,55 Q305,70 288,95" fill="none" stroke="#e11d48" stroke-width="2"/>
  <path d="M150,190 Q110,230 70,235 Q115,225 145,200" fill="none" stroke="#16a34a" stroke-width="2.5"/>
  <path d="M250,190 Q290,230 330,235 Q285,225 255,200" fill="none" stroke="#16a34a" stroke-width="2.5"/>
  <text x="200" y="285" text-anchor="middle" font-size="12" fill="currentColor">Ovary (ovules inside)</text>
  <text x="200" y="60" text-anchor="middle" font-size="12" fill="currentColor">Stigma</text>
  <text x="330" y="150" font-size="12" fill="currentColor">Anther</text>
  <text x="70" y="260" font-size="12" fill="#16a34a">Sepal</text>
  <text x="60" y="45" font-size="12" fill="#e11d48">Petal</text>
</svg>`;

export const DIAGRAMS: Diagram[] = [
  {
    id: 'dgm-wheatstone',
    title: 'Wheatstone Bridge',
    category: 'physics',
    subCategory: 'Current Electricity',
    svg: WHEATSTONE_SVG,
    labels: [
      { id: 'p', x: 26, y: 22, text: 'P — known resistance' },
      { id: 'q', x: 75, y: 22, text: 'Q — known resistance' },
      { id: 'r', x: 26, y: 78, text: 'R — known resistance' },
      { id: 's', x: 75, y: 78, text: 'S — unknown resistance' },
      { id: 'g', x: 50, y: 50, text: 'Galvanometer — zero current at balance' },
    ],
    explanation:
      'Four resistances form a diamond. When P/Q = R/S, the midpoints are at equal potential and no current flows through the galvanometer — the bridge is balanced.',
    facts: [
      'Balance condition: P/Q = R/S.',
      'Used to measure an unknown resistance S precisely.',
      // verify: potentiometer dropped from NMC 2024 syllabus — confirm before keeping this cross-reference.
      'The potentiometer works on a similar null-point idea.',
    ],
    linkedQuestionIds: ['phy-ce-07'],
    isUserImport: false,
  },
  {
    id: 'dgm-convex-lens',
    title: 'Image by a Convex Lens',
    category: 'physics',
    subCategory: 'Ray Optics',
    svg: LENS_SVG,
    labels: [
      { id: 'f1', x: 35, y: 58, text: 'F — focal point' },
      { id: 'f2', x: 65, y: 58, text: "F — focal point (image side)" },
      { id: 'obj', x: 15, y: 80, text: 'Object beyond 2F' },
      { id: 'img', x: 82, y: 80, text: 'Real, inverted, diminished image between F and 2F' },
    ],
    explanation:
      'An object beyond 2F forms a real, inverted, diminished image between F and 2F on the other side. The three principal rays (parallel, central, focal) locate it.',
    facts: [
      'Lens formula: 1/v − 1/u = 1/f.',
      'Object at 2F gives a same-size image at 2F.',
      'Object inside F gives a virtual, erect, magnified image.',
    ],
    linkedQuestionIds: ['phy-ro-05'],
    isUserImport: false,
  },
  {
    id: 'dgm-plant-cell',
    title: 'Plant Cell (Schematic)',
    category: 'biology',
    subCategory: 'Cell: The Unit of Life',
    svg: CELL_SVG,
    labels: [
      { id: 'nucleus', x: 50, y: 50, text: 'Nucleus — contains DNA, controls the cell' },
      { id: 'chloroplast', x: 75, y: 33, text: 'Chloroplast — site of photosynthesis' },
      { id: 'vacuole', x: 27, y: 67, text: 'Large central vacuole — storage and turgor' },
      { id: 'wall', x: 50, y: 13, text: 'Cell wall (cellulose) + plasma membrane' },
    ],
    explanation:
      'A simplified plant cell: rigid cellulose wall outside the membrane, a large central vacuole, chloroplasts for photosynthesis, and a nucleus directing activities.',
    facts: [
      'Cell wall is mainly cellulose.',
      'Plasmodesmata connect adjacent cytoplasms.',
      'Chloroplasts, vacuole and wall distinguish plant cells from animal cells.',
    ],
    linkedQuestionIds: ['bot-cell-02', 'bot-cell-08'],
    isUserImport: false,
  },
  {
    id: 'dgm-flower-ls',
    title: 'L.S. of a Flower',
    category: 'biology',
    subCategory: 'Sexual Reproduction in Flowering Plants',
    svg: FLOWER_SVG,
    labels: [
      { id: 'stigma', x: 50, y: 20, text: 'Stigma — receives pollen' },
      { id: 'anther', x: 82, y: 50, text: 'Anther — produces pollen grains' },
      { id: 'ovary', x: 50, y: 95, text: 'Ovary — contains ovules' },
      { id: 'petal', x: 15, y: 15, text: 'Petals — attract pollinators' },
      { id: 'sepal', x: 17, y: 87, text: 'Sepals — protect the bud' },
    ],
    explanation:
      'A longitudinal section shows the reproductive parts: stamens (anther + filament) produce pollen; the carpel (stigma, style, ovary) receives it and houses the ovules.',
    facts: [
      'Male gametophyte: pollen grain. Female gametophyte: embryo sac.',
      'Double fertilisation is unique to angiosperms.',
      'After fertilisation the ovary becomes the fruit and ovules become seeds.',
    ],
    linkedQuestionIds: ['bot-srf-01', 'bot-srf-02'],
    isUserImport: false,
  },
];
