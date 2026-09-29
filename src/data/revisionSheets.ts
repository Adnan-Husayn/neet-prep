/**
 * Seed revision sheets — one per chapter (spec Sections 7, 33).
 * Concise NCERT-based formula/concept summaries.
 */

import type { RevisionSheet, Subject } from '@/types/content';

type Section = { heading: string; kind: 'formulas' | 'traps' | 'facts' | 'concepts'; bullets: string[] };
type Row = [id: string, subject: Subject, chapter: string, title: string, sections: Section[]];

/** Diagrams embedded alongside a chapter's revision sheet. */
const DIAGRAM_IDS_BY_CHAPTER: Record<string, string[]> = {
  'Current Electricity': ['dgm-wheatstone'],
  'Ray Optics and Optical Instruments': ['dgm-convex-lens'],
  'Cell: The Unit of Life': ['dgm-plant-cell'],
  'Sexual Reproduction in Flowering Plants': ['dgm-flower-ls'],
};

const ROWS: Row[] = [  [
    'rs-laws-of-motion', 'physics', 'Laws of Motion', 'Laws of Motion — Quick Revision',
    [
      {
        heading: "Newton's laws",
        kind: "formulas",
        bullets: [
          'First law: a body keeps its state of rest/uniform motion unless acted on (law of inertia).',
          'Second law: F = ma; also F = dp/dt.',
          'Third law: every action has an equal and opposite reaction (act on different bodies).',
        ],
      },
      {
        heading: 'Friction',
        kind: 'traps',
        bullets: [
          'Static friction self-adjusts up to limiting value fs,max = μs·N.',
          'Kinetic friction fk = μk·N, opposes relative motion, independent of contact area.',
          'μs > μk generally.',
        ],
      },
      {
        heading: 'Circular motion & applications',
        kind: 'formulas',
        bullets: [
          'Centripetal force F = mv²/r, directed toward the centre.',
          'Banking without friction: tan θ = v²/(rg).',
          'Incline with friction: a = g(sin θ − μk cos θ).',
          'Atwood machine: a = (m1 − m2)g/(m1 + m2).',
        ],
      },
      {
        heading: 'Impulse & momentum',
        kind: 'formulas',
        bullets: [
          'Impulse J = F·t = Δp; SI unit N·s.',
          'Conservation: with no external force, total momentum is constant.',
          'Gun recoil: M·V = m·v.',
        ],
      },
    ],
  ],
  [
    'rs-current-electricity', 'physics', 'Current Electricity', 'Current Electricity — Quick Revision',
    [
      {
        heading: 'Basics',
        kind: 'formulas',
        bullets: [
          "Ohm's law: V = IR (at constant temperature).",
          'Resistance R = ρL/A; resistivity unit Ω·m.',
          'Drift velocity vd = I/(neA), of order 10⁻⁴ m/s.',
          'Power: P = VI = I²R = V²/R.',
        ],
      },
      {
        heading: "Kirchhoff's laws",
        kind: "formulas",
        bullets: [
          'Junction rule: ΣI = 0 (conservation of charge).',
          'Loop rule: ΣV = 0 around a closed loop (conservation of energy).',
        ],
      },
      {
        heading: 'Combinations',
        kind: 'formulas',
        bullets: [
          'Series: same current; Rs = R1 + R2 + …',
          'Parallel: same voltage; 1/Rp = 1/R1 + 1/R2 + …',
          'Doubling L and halving r makes resistance 8×.',
        ],
      },
      {
        heading: 'Bridge, potentiometer, cell',
        kind: 'traps',
        bullets: [
          'Wheatstone balance: P/Q = R/S (no current through galvanometer).',
          // verify: potentiometer dropped from NMC 2024 syllabus (meter bridge retained) — confirm before keeping.
          'Potentiometer measures true emf — draws no current at null point.',
          'Terminal voltage V = E − Ir; I = E/(R + r).',
        ],
      },
    ],
  ],
  [
    'rs-ray-optics', 'physics', 'Ray Optics and Optical Instruments', 'Ray Optics — Quick Revision',
    [
      {
        heading: 'Reflection',
        kind: 'formulas',
        bullets: [
          'Mirror formula: 1/v + 1/u = 1/f; R = 2f.',
          'Object at C of concave mirror → real, inverted, same-size image at C.',
          'Cartesian sign convention: distances in front of mirror are negative.',
        ],
      },
      {
        heading: 'Refraction',
        kind: 'formulas',
        bullets: [
          'Snell\'s law: μ1 sin i = μ2 sin r; speed v = c/μ.',
          'Lens formula: 1/v − 1/u = 1/f; power P = 100/f(cm) dioptre.',
          'Lenses in contact: powers add (P = P1 + P2).',
          'Normal shift through slab: t(1 − 1/μ).',
        ],
      },
      {
        heading: 'TIR & prism',
        kind: 'traps',
        bullets: [
          'TIR: denser → rarer, i > C where sin C = 1/μ.',
          'Optical fibre works on TIR.',
          'Prism minimum deviation: δm = 2 sin⁻¹(μ sin(A/2)) − A.',
          'Dispersion happens because μ depends on wavelength.',
        ],
      },
      {
        heading: 'Instruments & defects',
        kind: 'facts',
        bullets: [
          'Simple microscope: virtual, erect, magnified image.',
          'Astronomical telescope (normal adjustment): m = −fo/fe.',
          'Myopia → concave lens; hypermetropia → convex lens.',
        ],
      },
    ],
  ],
  [
    'rs-chemical-bonding', 'chemistry', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding — Quick Revision',
    [
      {
        heading: 'VSEPR shapes',
        kind: 'facts',
        bullets: [
          'CH₄: tetrahedral, 109.5° (4 bond pairs).',
          'NH₃: trigonal pyramidal (3 bond pairs + 1 lone pair).',
          'H₂O: bent, ~104.5° (2 bond pairs + 2 lone pairs).',
          'CO₂: linear; XeF₄: square planar.',
        ],
      },
      {
        heading: 'Hybridisation',
        kind: 'traps',
        bullets: [
          'sp³: tetrahedral (CH₄, ethane C).',
          'sp²: trigonal planar (ethene C).',
          'sp: linear (ethyne C).',
          'sp³d²: octahedral electron geometry (XeF₄, SF₆).',
        ],
      },
      {
        heading: 'MOT & bond order',
        kind: 'formulas',
        bullets: [
          'Bond order = (Nb − Na)/2.',
          'O₂: bond order 2, paramagnetic (2 unpaired π* electrons).',
          'N₂ and CO: bond order 3.',
          'Higher bond order → shorter, stronger bond.',
        ],
      },
      {
        heading: 'Polarity & H-bonding',
        kind: 'facts',
        bullets: [
          'H-bonding strongest in HF (most electronegative F).',
          'NH₃ has higher dipole moment than NF₃ (lone pair reinforces).',
          'Lattice energy ∝ charge product, ∝ 1/size (MgO > NaCl).',
        ],
      },
    ],
  ],
  [
    'rs-chemical-kinetics', 'chemistry', 'Chemical Kinetics', 'Chemical Kinetics — Quick Revision',
    [
      {
        heading: 'Rate & order',
        kind: 'traps',
        bullets: [
          'Rate law exponents give the order; sum = overall order.',
          'Order is experimental; molecularity is theoretical (whole number).',
          'Units of k: (mol L⁻¹)^(1−n) s⁻¹ for order n.',
          'First order: k has unit s⁻¹.',
        ],
      },
      {
        heading: 'Integrated laws',
        kind: 'formulas',
        bullets: [
          'Zero order: [A] = [A]₀ − kt (linear fall).',
          'First order: t = (2.303/k) log([A]₀/[A]).',
          'First-order t½ = 0.693/k — independent of [A]₀.',
          '75% complete = 2 half-lives; 99.9% ≈ 10 half-lives.',
        ],
      },
      {
        heading: 'Temperature & Arrhenius',
        kind: 'formulas',
        bullets: [
          'k = Ae^(−Ea/RT).',
          'Rate roughly doubles per 10°C rise.',
          'Ea = minimum energy for effective collisions.',
          'If Ea = 0, k = A (frequency factor).',
        ],
      },
      {
        heading: 'Catalysis',
        kind: 'facts',
        bullets: [
          'Catalyst lowers Ea via an alternative pathway.',
          'Not consumed; does not shift equilibrium.',
        ],
      },
    ],
  ],
  [
    'rs-coordination-compounds', 'chemistry', 'Coordination Compounds', 'Coordination Compounds — Quick Revision',
    [
      {
        heading: 'Basics & naming',
        kind: 'facts',
        bullets: [
          'Ligands named alphabetically before the metal; anionic complex gets -ate.',
          'en = bidentate, EDTA = hexadentate, SCN⁻/NO₂⁻ = ambidentate.',
          'Coordination number = number of donor atoms (e.g. 6 in [Fe(C₂O₄)₃]³⁻).',
        ],
      },
      {
        heading: 'Isomerism',
        kind: 'traps',
        bullets: [
          'Ionisation, linkage (NO₂⁻ nitro/nitrito), coordination, solvate.',
          '[Pt(NH₃)₂Cl₂]: 2 geometrical isomers (cis/trans).',
        ],
      },
      {
        heading: 'Bonding & magnetism',
        kind: 'concepts',
        bullets: [
          'Octahedral splitting: t2g (lower) vs eg (higher), gap = Δo.',
          'Strong-field ligands → low spin, pairing; e.g. [Ni(CN)₄]²⁻ is diamagnetic square planar.',
          'Spin-only μ = √(n(n+2)) BM.',
          '[Fe(H₂O)₆]³⁺: 5 unpaired, μ ≈ 5.92 BM.',
        ],
      },
      {
        heading: 'Colour & stability',
        kind: 'facts',
        bullets: [
          'Colour mainly from d–d transitions.',
          'Chelate effect: chelating ligands give more stable complexes.',
        ],
      },
    ],
  ],
  [
    'rs-cell', 'botany', 'Cell: The Unit of Life', 'Cell: The Unit of Life — Quick Revision',
    [
      {
        heading: 'Cell theory & types',
        kind: 'facts',
        bullets: [
          'Schleiden & Schwann (1838–39); Virchow added "omnis cellula e cellula".',
          'Plant cells: wall (cellulose), chloroplasts, large vacuole; plasmodesmata connect cytoplasms.',
        ],
      },
      {
        heading: 'Organelles',
        kind: 'facts',
        bullets: [
          'Mitochondria: ATP (powerhouse). Ribosomes: protein synthesis.',
          'Lysosomes: hydrolytic "suicidal bags". Nucleolus: rRNA synthesis.',
          'Fluid mosaic model: Singer & Nicolson (1972).',
          'Centrosome: microtubule-organising centre.',
        ],
      },
      {
        heading: 'Cell cycle',
        kind: 'facts',
        bullets: [
          'Interphase (G1, S, G2) is the longest phase; DNA replicates in S.',
          'Mitosis: PMAT — chromosomes align at equator in metaphase.',
        ],
      },
      {
        heading: 'Meiosis',
        kind: 'traps',
        bullets: [
          'Reductional division halves chromosome number.',
          'Crossing over in pachytene (prophase I) creates variation.',
        ],
      },
    ],
  ],
  [
    'rs-photosynthesis', 'botany', 'Photosynthesis in Higher Plants', 'Photosynthesis — Quick Revision',
    [
      {
        heading: 'Where & who',
        kind: 'facts',
        bullets: [
          'Site: chloroplast. Light reactions: thylakoid membranes. Calvin cycle: stroma.',
          'Reaction centres: chlorophyll a (P680, P700).',
          'Law of limiting factors: Blackman.',
        ],
      },
      {
        heading: 'Light reactions',
        kind: 'concepts',
        bullets: [
          'Non-cyclic photophosphorylation gives ATP + NADPH.',
          'O₂ comes from photolysis of water at PSII.',
          'Chemiosmosis: proton gradient across thylakoid drives ATP synthase.',
        ],
      },
      {
        heading: 'Calvin (C3) cycle',
        kind: 'traps',
        bullets: [
          'CO₂ acceptor: RuBP; enzyme: RuBisCO.',
          'Cost per CO₂: 3 ATP + 2 NADPH.',
        ],
      },
      {
        heading: 'C4 & CAM',
        kind: 'traps',
        bullets: [
          'C4 first product: oxaloacetate (OAA); Kranz anatomy in leaves.',
          'CAM: stomata open at night, CO₂ stored as malic acid.',
          // Photorespiration is cut from the rationalized NCERT but still listed in the NMC NEET (UG) 2024 syllabus (Unit 4), so it stays.
          'Photorespiration spans chloroplast, peroxisome, mitochondrion.',
        ],
      },
    ],
  ],
  [
    'rs-sexual-reproduction', 'botany', 'Sexual Reproduction in Flowering Plants', 'Sexual Reproduction in Flowering Plants — Quick Revision',
    [
      {
        heading: 'Gametophytes',
        kind: 'facts',
        bullets: [
          'Male: pollen grain (vegetative + generative cell).',
          'Female: embryo sac — 7 cells, 8 nuclei.',
          'Tapetum nourishes developing pollen.',
          'Filiform apparatus in synergids guides the pollen tube.',
        ],
      },
      {
        heading: 'Pollination & fertilisation',
        kind: 'traps',
        bullets: [
          'Anemophily = wind pollination.',
          'Geitonogamy: between flowers of the same plant.',
          'Double fertilisation: syngamy + triple fusion (unique to angiosperms).',
          'Pollen tube usually enters via the micropyle.',
        ],
      },
      {
        heading: 'Seeds & fruits',
        kind: 'facts',
        bullets: [
          'Primary endosperm nucleus: triploid (3n); endosperm generally triploid.',
          'Perisperm = persistent nucellus (black pepper).',
          'Parthenocarpy: fruit without fertilisation (banana).',
          'Mango edible part: mesocarp. Vivipary: Rhizophora.',
        ],
      },
    ],
  ],
  [
    'rs-digestion', 'zoology', 'Digestion and Absorption', 'Digestion and Absorption — Quick Revision',
    [
      {
        heading: 'Alimentary canal & glands',
        kind: 'facts',
        bullets: [
          'Dental formula adult: 2123/2123 (32 teeth); enamel is the hardest body substance.',
          'Liver: largest gland, produces bile (stored in gall bladder).',
          // verify: Brunner's glands detail — confirm it survives in the rationalized NCERT before keeping.
          "Brunner's glands (duodenum) secrete protective alkaline mucus.",
        ],
      },
      {
        heading: 'Digestion',
        kind: 'concepts',
        bullets: [
          'Mouth: salivary amylase on starch. Stomach: pepsin on proteins at pH ~1.5–2.',
          'Trypsinogen → trypsin by enterokinase.',
          'Gastrin stimulates HCl secretion.',
          'Succus entericus = intestinal juice.',
        ],
      },
      {
        heading: 'Absorption',
        kind: 'facts',
        bullets: [
          'Main site: ileum (villi + microvilli).',
          'Carbohydrates → monosaccharides; fats → chylomicrons via lacteals.',
        ],
      },
      {
        heading: 'Disorders',
        kind: 'facts',
        bullets: [
          'Jaundice: bilirubin accumulation.',
        ],
      },
    ],
  ],
  [
    'rs-human-reproduction', 'zoology', 'Human Reproduction', 'Human Reproduction — Quick Revision',
    [
      {
        heading: 'Gametogenesis',
        kind: 'traps',
        bullets: [
          'Spermatogenesis in seminiferous tubules; Sertoli cells nourish, Leydig cells secrete testosterone.',
          'Oogenesis: meiosis I completes just before ovulation.',
          'Acrosome enzymes penetrate egg coverings.',
        ],
      },
      {
        heading: 'Cycle & fertilisation',
        kind: 'concepts',
        bullets: [
          'Ovulation ~day 14 of a 28-day cycle (LH surge).',
          'Fertilisation in the ampulla of the fallopian tube.',
          'Zygote: 46 chromosomes.',
        ],
      },
      {
        heading: 'Pregnancy & birth',
        kind: 'facts',
        bullets: [
          'Corpus luteum secretes progesterone.',
          'hCG from placenta (trophoblast) — basis of pregnancy tests.',
          'Placenta exchanges materials; blastocyst implants in endometrium.',
          'Parturition induced by oxytocin. Menarche = first menstruation.',
        ],
      },
    ],
  ],
  [
    'rs-evolution', 'zoology', 'Evolution', 'Evolution — Quick Revision',
    [
      {
        heading: 'Theories',
        kind: 'concepts',
        bullets: [
          'Darwin & Wallace: natural selection (Origin of Species, 1859).',
          'Lamarck: inheritance of acquired characters.',
          'Miller–Urey: amino acids from simple gases under early-Earth conditions.',
          'First cells ~2000 million years ago.',
        ],
      },
      {
        heading: 'Evidences',
        kind: 'facts',
        bullets: [
          'Homologous organs → common ancestry (divergent evolution).',
          'Analogous organs → convergent evolution.',
          'Archaeopteryx: reptile–bird link. Appendix: vestigial organ.',
          'Palaeontology = study of fossils.',
        ],
      },
      {
        heading: 'Population & human evolution',
        kind: 'facts',
        bullets: [
          'Hardy–Weinberg: allele frequencies constant without evolutionary forces.',
          'Industrial melanism: natural selection in peppered moths.',
          "Darwin's finches: adaptive radiation.",
          'Homo habilis: first tool-maker; Neanderthal cranial capacity ~1400 cc.',
        ],
      },
    ],
  ],
];

export const REVISION_SHEETS: RevisionSheet[] = ROWS.map(
  ([id, subject, chapter, title, sections]) => ({
    id, subject, chapter, title, sections,
    diagramIds: DIAGRAM_IDS_BY_CHAPTER[chapter] ?? [],
  }),
);
