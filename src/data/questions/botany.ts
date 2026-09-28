/**
 * Seed practice questions — Botany (spec Sections 33–34).
 * All seed questions are labeled "Practice Question" as their source.
 * Never present them as PYQs.
 */

import type { Difficulty, Question, Subject } from '@/types/content';

type Row = [
  id: string,
  unit: string,
  chapter: string,
  topic: string,
  difficulty: Difficulty,
  question: string,
  options: [string, string, string, string],
  correctAnswer: 0 | 1 | 2 | 3,
  explanation: string,
  concept: string,
];

const SUBJECT: Subject = 'botany';

const ROWS: Row[] = [
  // ---- Cell: The Unit of Life (15) ----
  [
    'bot-cell-01', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell theory and types of cells', 'easy',
    'The cell theory was proposed by',
    ['Robert Hooke', 'Schleiden and Schwann', 'Robert Brown', 'Rudolf Virchow'], 1,
    'Schleiden (plants) and Schwann (animals) proposed in 1838–39 that all living things are made of cells.',
    'Cell theory',
  ],
  [
    'bot-cell-02', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'easy',
    'Which organelle is known as the powerhouse of the cell?',
    ['Ribosome', 'Mitochondrion', 'Golgi body', 'Lysosome'], 1,
    'Mitochondria carry out aerobic respiration, releasing energy as ATP.',
    'Mitochondria',
  ],
  [
    'bot-cell-03', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Biomembranes: fluid mosaic model', 'medium',
    'The fluid mosaic model of the plasma membrane was proposed by',
    ['Davson and Danielli', 'Singer and Nicolson', 'Robertson', 'Gorter and Grendel'], 1,
    'Singer and Nicolson (1972) described proteins floating in a fluid lipid bilayer.',
    'Fluid mosaic model',
  ],
  [
    'bot-cell-04', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'easy',
    'The site of protein synthesis in the cell is the',
    ['Ribosome', 'Nucleus', 'Chloroplast', 'Vacuole'], 0,
    'Ribosomes translate mRNA into polypeptide chains.',
    'Ribosomes',
  ],
  // verify: photorespiration was dropped from the rationalized NCERT text, but the
  // NMC NEET-UG 2024 syllabus keeps "Photosynthesis in Higher Plants" with no
  // listed deletions. Inclusion is uncertain, so the question stays in-syllabus
  // with this flag rather than being silently dropped.
  [
    'bot-cell-05', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'medium',
    'Photorespiration involves the cooperation of chloroplasts with',
    ['Peroxisomes and mitochondria', 'Lysosomes only', 'Golgi bodies only', 'Ribosomes and ER'], 0,
    'The photorespiratory C2 cycle shuttles metabolites between chloroplast, peroxisome and mitochondrion.',
    'Photorespiration organelles',
  ],
  [
    'bot-cell-06', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'easy',
    'Which organelle is called the "suicidal bag" of the cell?',
    ['Mitochondrion', 'Lysosome', 'Peroxisome', 'Vacuole'], 1,
    'Lysosomes contain hydrolytic enzymes that digest the cell itself when ruptured.',
    'Lysosomes',
  ],
  [
    'bot-cell-07', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'medium',
    'The nucleolus is the site of',
    ['DNA replication', 'rRNA synthesis', 'Protein transport', 'Lipid synthesis'], 1,
    'Ribosomal RNA is transcribed in the nucleolus and assembled with proteins into ribosomal subunits.',
    'Nucleolus function',
  ],
  [
    'bot-cell-08', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell theory and types of cells', 'easy',
    'The plant cell wall is mainly composed of',
    ['Chitin', 'Cellulose', 'Peptidoglycan', 'Lignin only'], 1,
    'Cellulose microfibrils embedded in a matrix form the primary plant cell wall.',
    'Cell wall composition',
  ],
  [
    'bot-cell-09', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'medium',
    'During mitosis, chromosomes align at the equatorial plate in',
    ['Prophase', 'Metaphase', 'Anaphase', 'Telophase'], 1,
    'Spindle fibres attach to kinetochores and arrange chromosomes along the metaphase plate.',
    'Stages of mitosis',
  ],
  [
    'bot-cell-10', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'easy',
    'DNA replication in the cell cycle occurs during',
    ['G1 phase', 'S phase', 'G2 phase', 'M phase'], 1,
    'The S (synthesis) phase doubles the DNA content before mitosis.',
    'Cell cycle phases',
  ],
  [
    'bot-cell-11', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'medium',
    'Crossing over between homologous chromosomes occurs in',
    ['Leptotene', 'Zygotene', 'Pachytene', 'Diakinesis'], 2,
    'In pachytene of prophase I, non-sister chromatids exchange segments at chiasmata.',
    'Meiosis: crossing over',
  ],
  [
    'bot-cell-12', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'easy',
    'The longest phase of the cell cycle is',
    ['Mitosis', 'Interphase', 'Cytokinesis', 'Meiosis'], 1,
    'Interphase (G1 + S + G2) occupies about 95% of the cell cycle.',
    'Interphase',
  ],
  [
    'bot-cell-13', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'medium',
    'Which structure acts as the microtubule-organising centre of the cell?',
    ['Centrosome', 'Centromere', 'Kinetochore', 'Nucleolus'], 0,
    'The centrosome (with its centrioles in animal cells) nucleates spindle microtubules.',
    'Centrosome',
  ],
  [
    'bot-cell-14', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell theory and types of cells', 'easy',
    'Plasmodesmata in plant cells connect the',
    ['Nuclei of adjacent cells', 'Cytoplasm of adjacent cells', 'Vacuoles of adjacent cells', 'Cell walls only'], 1,
    'These cytoplasmic channels allow transport and communication between neighbouring plant cells.',
    'Plasmodesmata',
  ],
  [
    'bot-cell-15', 'Cell: Structure and Function', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'medium',
    'The chromosome number is halved during',
    ['Mitosis', 'Meiosis', 'Amitosis', 'Cytokinesis'], 1,
    'The reductional division (meiosis I) separates homologous chromosomes, halving the number.',
    'Reductional division',
  ],
];

function buildQuestions(): Question[] {
  return ROWS.map(
    ([id, unit, chapter, topic, difficulty, question, options, correctAnswer, explanation, concept]) => ({
      id, subject: SUBJECT, unit, chapter, topic, question, options,
      correctAnswer, explanation, concept, difficulty,
      source: 'Practice Question', isPYQ: false,
    }),
  );
}

ROWS.push(
  // ---- Photosynthesis in Higher Plants (15) ----
  [
    'bot-phs-01', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'easy',
    'The site of photosynthesis in a plant cell is the',
    ['Mitochondrion', 'Chloroplast', 'Nucleus', 'Peroxisome'], 1,
    'Chlorophyll and the photosynthetic machinery are housed in the chloroplast.',
    'Site of photosynthesis',
  ],
  [
    'bot-phs-02', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Calvin cycle (C3 pathway)', 'medium',
    'The primary CO₂ acceptor in C3 plants is',
    ['Phosphoenolpyruvate', 'Ribulose bisphosphate (RuBP)', 'Oxaloacetate', 'Malate'], 1,
    'RuBP (a 5-carbon compound) is carboxylated by RuBisCO to begin the Calvin cycle.',
    'CO₂ acceptor in C3',
  ],
  [
    'bot-phs-03', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'easy',
    'The light reactions of photosynthesis take place in the',
    ['Stroma', 'Thylakoid membranes', 'Outer membrane', 'Cytoplasm'], 1,
    'Photosystems and the electron transport chain sit in the thylakoid membranes of the grana.',
    'Location of light reactions',
  ],
  [
    'bot-phs-04', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Calvin cycle (C3 pathway)', 'medium',
    'The Calvin (dark) reactions occur in the',
    ['Grana', 'Stroma', 'Thylakoid lumen', 'Intermembrane space'], 1,
    'The stromal enzymes, including RuBisCO, fix CO₂ into sugar.',
    'Location of Calvin cycle',
  ],
  [
    'bot-phs-05', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'easy',
    'Which pigment forms the reaction centre of the photosystems?',
    ['Chlorophyll a', 'Chlorophyll b', 'Carotenoid', 'Xanthophyll'], 0,
    'P680 and P700 are special pairs of chlorophyll a molecules where charge separation occurs.',
    'Reaction centre pigment',
  ],
  [
    'bot-phs-06', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'C4 pathway and CAM plants', 'medium',
    'The first stable product of CO₂ fixation in the C4 pathway is',
    ['Phosphoglycerate', 'Oxaloacetic acid', 'Malic acid', 'Pyruvate'], 1,
    'PEP carboxylase fixes CO₂ into the 4-carbon oxaloacetate in mesophyll cells.',
    'C4 first product',
  ],
  [
    'bot-phs-07', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'C4 pathway and CAM plants', 'easy',
    'Kranz anatomy is characteristic of',
    ['C3 plants', 'C4 plants', 'CAM plants', 'Algae'], 1,
    'C4 leaves show a wreath-like arrangement of bundle-sheath cells around the vascular bundles.',
    'Kranz anatomy',
  ],
  [
    'bot-phs-08', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Calvin cycle (C3 pathway)', 'medium',
    'The first stable product of CO₂ fixation in the Calvin cycle is',
    ['3-phosphoglycerate (3-PGA)', 'Phosphoenolpyruvate (PEP)', 'Oxaloacetate (OAA)', 'Malate'], 0,
    'Carboxylation of RuBP by RuBisCO yields two molecules of 3-PGA, the first stable product identified by Calvin.',
    'First stable product of the Calvin cycle',
  ],
  [
    'bot-phs-09', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Factors affecting photosynthesis', 'easy',
    'The law of limiting factors in photosynthesis was proposed by',
    ['Blackman', 'Emerson', 'Hill', 'Calvin'], 0,
    'Blackman (1905) stated that the rate is limited by the factor in shortest supply.',
    'Law of limiting factors',
  ],
  [
    'bot-phs-10', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'medium',
    'Both ATP and NADPH are produced during',
    ['Cyclic photophosphorylation', 'Non-cyclic photophosphorylation', 'The Calvin cycle', 'Photorespiration'], 1,
    'Non-cyclic electron flow from PSII to PSI generates ATP (photophosphorylation) and reduces NADP⁺ to NADPH.',
    'Non-cyclic photophosphorylation',
  ],
  [
    'bot-phs-11', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'C4 pathway and CAM plants', 'easy',
    'CAM plants are adapted to dry conditions because they',
    ['Open stomata at night and fix CO₂ into malic acid', 'Never open their stomata', 'Lack chlorophyll', 'Perform only respiration'], 0,
    'Night-time CO₂ uptake as malic acid minimises daytime water loss through transpiration.',
    'CAM adaptation',
  ],
  [
    'bot-phs-12', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Calvin cycle (C3 pathway)', 'medium',
    'To fix one molecule of CO₂ in the Calvin cycle, the plant uses',
    ['2 ATP and 2 NADPH', '3 ATP and 2 NADPH', '3 ATP and 3 NADPH', '2 ATP and 3 NADPH'], 1,
    'Reduction of 3-PGA to G3P consumes 1 ATP + 1 NADPH per molecule (2 per CO₂), plus 1 ATP for RuBP regeneration: 3 ATP + 2 NADPH.',
    'Energy cost of Calvin cycle',
  ],
  [
    'bot-phs-13', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'easy',
    'Chlorophyll absorbs light maximally in the',
    ['Green and yellow regions', 'Red and blue regions', 'Infrared region', 'Ultraviolet region only'], 1,
    'The absorption peaks of chlorophyll a are around 430 nm (blue) and 662 nm (red); green is mostly reflected.',
    'Absorption spectrum',
  ],
  [
    'bot-phs-14', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'medium',
    'The oxygen evolved during photosynthesis comes from',
    ['Carbon dioxide', 'Water', 'Glucose', 'Air'], 1,
    'Photolysis of water at PSII releases O₂, protons and electrons.',
    'Photolysis of water',
  ],
  [
    'bot-phs-15', 'Plant Physiology', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'hard',
    'In chemiosmosis within the chloroplast, ATP synthesis is driven by',
    ['A proton gradient across the thylakoid membrane', 'Direct light energy on ATP synthase', 'NADPH hydrolysis', 'Oxygen concentration'], 0,
    'Protons pumped into the thylakoid lumen flow back through ATP synthase, powering ATP formation.',
    'Chemiosmosis',
  ],
);

ROWS.push(
  // ---- Sexual Reproduction in Flowering Plants (15) ----
  [
    'bot-srf-01', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Flower structure and male gametophyte', 'easy',
    'The male gametophyte of angiosperms is the',
    ['Pollen grain', 'Anther', 'Ovule', 'Embryo sac'], 0,
    'The pollen grain (with vegetative and generative cells) is the reduced male gametophyte.',
    'Male gametophyte',
  ],
  [
    'bot-srf-02', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Female gametophyte (embryo sac)', 'easy',
    'The female gametophyte of angiosperms is the',
    ['Ovule', 'Embryo sac', 'Nucellus', 'Integument'], 1,
    'The 7-celled, 8-nucleate embryo sac is the female gametophyte.',
    'Female gametophyte',
  ],
  [
    'bot-srf-03', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Female gametophyte (embryo sac)', 'medium',
    'A typical angiosperm embryo sac at maturity contains',
    ['7 cells and 7 nuclei', '7 cells and 8 nuclei', '8 cells and 8 nuclei', '8 cells and 7 nuclei'], 1,
    'It has the egg apparatus (3 cells), 3 antipodals, and one central cell with 2 polar nuclei: 7 cells, 8 nuclei.',
    'Embryo sac structure',
  ],
  [
    'bot-srf-04', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Pollination and fertilisation', 'easy',
    'Double fertilisation is a characteristic feature of',
    ['Gymnosperms', 'Angiosperms', 'Pteridophytes', 'Bryophytes'], 1,
    'One male gamete fuses with the egg (syngamy) and the other with the polar nuclei (triple fusion).',
    'Double fertilisation',
  ],
  [
    'bot-srf-05', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'medium',
    'The primary endosperm nucleus in angiosperms is',
    ['Haploid', 'Diploid', 'Triploid', 'Tetraploid'], 2,
    'Triple fusion (2 polar nuclei + 1 male gamete) gives a 3n nucleus that develops into endosperm.',
    'Triple fusion',
  ],
  [
    'bot-srf-06', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Pollination and fertilisation', 'easy',
    'Pollination carried out by wind is called',
    ['Entomophily', 'Anemophily', 'Hydrophily', 'Zoophily'], 1,
    'Anemophilous flowers are typically small, inconspicuous and produce large amounts of light pollen.',
    'Agents of pollination',
  ],
  [
    'bot-srf-07', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Female gametophyte (embryo sac)', 'medium',
    'The filiform apparatus is present in the',
    ['Antipodal cells', 'Synergids', 'Egg cell', 'Central cell'], 1,
    'These finger-like wall ingrowths in the synergids guide the pollen tube toward the egg.',
    'Synergids',
  ],
  [
    'bot-srf-08', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'easy',
    'In a mango fruit, the edible fleshy part is the',
    ['Epicarp', 'Mesocarp', 'Endocarp', 'Seed coat'], 1,
    'Mango is a drupe: the juicy mesocarp is eaten while the stony endocarp encloses the seed.',
    'Fruit morphology',
  ],
  [
    'bot-srf-09', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'medium',
    'Perisperm is the',
    ['Outer seed coat', 'Persistent nucellus in the seed', 'Fleshy part of fruit', 'Endosperm of gymnosperms'], 1,
    'In seeds like black pepper and beet, remnants of the nucellus persist as perisperm.',
    'Perisperm',
  ],
  [
    'bot-srf-10', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'easy',
    'Vivipary (seeds germinating while still on the parent plant) is seen in',
    ['Rhizophora (mangrove)', 'Wheat', 'Pea', 'Coconut'], 0,
    'Mangrove plants like Rhizophora show viviparous germination suited to marshy habitats.',
    'Vivipary',
  ],
  [
    'bot-srf-11', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Flower structure and male gametophyte', 'medium',
    'The tapetum in the anther',
    ['Forms the pollen wall', 'Nourishes the developing pollen grains', 'Produces the endothecium', 'Forms the ovule'], 1,
    'This innermost anther wall layer supplies nutrients and sporopollenin precursors to microspores.',
    'Tapetum function',
  ],
  [
    'bot-srf-12', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Pollination and fertilisation', 'easy',
    'Geitonogamy is the transfer of pollen',
    ['Between flowers of different plants', 'Between flowers of the same plant', 'From anther to stigma of the same flower only', 'By water'], 1,
    'It is functionally cross-pollination but genetically self-pollination, since the flowers share a genotype.',
    'Types of pollination',
  ],
  [
    'bot-srf-13', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'medium',
    'The endosperm of angiosperms is generally',
    ['Haploid', 'Diploid', 'Triploid', 'Polyploid (4n)'], 2,
    'It develops from the triploid primary endosperm nucleus formed by triple fusion.',
    'Endosperm ploidy',
  ],
  [
    'bot-srf-14', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'easy',
    'Parthenocarpy refers to the development of',
    ['Seeds without fertilisation', 'Fruits without fertilisation', 'Flowers without pollination', 'Embryos from nucellus'], 1,
    'Parthenocarpic fruits (e.g. banana) are seedless because no fertilisation occurred.',
    'Parthenocarpy',
  ],
  [
    'bot-srf-15', 'Reproduction', 'Sexual Reproduction in Flowering Plants', 'Pollination and fertilisation', 'medium',
    'In angiosperms, the pollen tube usually enters the ovule through the',
    ['Chalaza', 'Micropyle', 'Integument', 'Funicle'], 1,
    'Micropylar entry (porogamy) is the most common route of the pollen tube.',
    'Pollen tube entry',
  ],
);

export const BOTANY_QUESTIONS: Question[] = buildQuestions();
