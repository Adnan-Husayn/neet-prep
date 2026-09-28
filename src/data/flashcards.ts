/**
 * Seed flashcards — 10 per chapter, 120 total (spec Sections 7, 33).
 */

import type { Flashcard, Subject } from '@/types/content';
import { CHAPTERS } from './syllabus';

/** Chapter name → chapter id, so cards land in the right per-chapter deck. */
const DECK_ID_BY_CHAPTER = new Map(CHAPTERS.map((c) => [c.chapterName, `deck-${c.chapterId}`]));

type Row = [
  subject: Subject,
  id: string,
  chapter: string,
  topic: string,
  front: string,
  back: string,
];

const ROWS: Row[] = [
  // ---- Cell: The Unit of Life ----
  ['botany', 'bot-cell-f01', 'Cell: The Unit of Life', 'Cell theory and types of cells', 'Who proposed the cell theory?', 'Schleiden (plants, 1838) and Schwann (animals, 1839).'],
  ['botany', 'bot-cell-f02', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'Which organelle is the powerhouse of the cell, and why?', 'Mitochondrion — it carries out aerobic respiration and produces ATP.'],
  ['botany', 'bot-cell-f03', 'Cell: The Unit of Life', 'Biomembranes: fluid mosaic model', 'Who proposed the fluid mosaic model of the plasma membrane?', 'Singer and Nicolson (1972).'],
  ['botany', 'bot-cell-f04', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'What is the function of ribosomes?', 'Protein synthesis — translating mRNA into polypeptides.'],
  ['botany', 'bot-cell-f05', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'Why are lysosomes called suicidal bags?', 'They contain hydrolytic enzymes that digest the cell itself if ruptured.'],
  ['botany', 'bot-cell-f06', 'Cell: The Unit of Life', 'Cell organelles and their functions', 'What is synthesised in the nucleolus?', 'Ribosomal RNA (rRNA).'],
  ['botany', 'bot-cell-f07', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'In which phase of mitosis do chromosomes align at the equator?', 'Metaphase.'],
  ['botany', 'bot-cell-f08', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'When does DNA replication occur in the cell cycle?', 'S phase of interphase.'],
  ['botany', 'bot-cell-f09', 'Cell: The Unit of Life', 'Cell division: mitosis and meiosis', 'In which stage does crossing over occur?', 'Pachytene of prophase I (meiosis).'],
  ['botany', 'bot-cell-f10', 'Cell: The Unit of Life', 'Cell theory and types of cells', 'What connects the cytoplasm of adjacent plant cells?', 'Plasmodesmata.'],
];

function buildCards(): Flashcard[] {
  return ROWS.map(([subject, id, chapter, topic, front, back]) => ({
    id,
    // One deck per chapter (see buildDecks in lib/seed.ts).
    deckId: DECK_ID_BY_CHAPTER.get(chapter) ?? `deck-${chapter}`,
    subject,
    chapter,
    topic,
    front,
    back,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    // New cards are due immediately.
    dueDate: new Date().toISOString().slice(0, 10),
    status: 'new' as const,
    lastReviewedAt: null,
  }));
}

ROWS.push(
  // ---- Photosynthesis in Higher Plants ----
  ['botany', 'bot-phs-f01', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'Where do the light reactions occur?', 'In the thylakoid membranes (grana) of the chloroplast.'],
  ['botany', 'bot-phs-f02', 'Photosynthesis in Higher Plants', 'Calvin cycle (C3 pathway)', 'What is the primary CO₂ acceptor in C3 plants?', 'Ribulose bisphosphate (RuBP).'],
  ['botany', 'bot-phs-f03', 'Photosynthesis in Higher Plants', 'Calvin cycle (C3 pathway)', 'Where does the Calvin cycle occur?', 'In the stroma of the chloroplast.'],
  ['botany', 'bot-phs-f04', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'Which pigment is the reaction centre?', 'Chlorophyll a (P680 in PSII, P700 in PSI).'],
  ['botany', 'bot-phs-f05', 'Photosynthesis in Higher Plants', 'C4 pathway and CAM plants', 'What is the first stable product of the C4 pathway?', 'Oxaloacetic acid (OAA).'],
  ['botany', 'bot-phs-f06', 'Photosynthesis in Higher Plants', 'C4 pathway and CAM plants', 'What is Kranz anatomy?', 'Wreath-like bundle-sheath cells around vascular bundles, seen in C4 leaves.'],
  ['botany', 'bot-phs-f07', 'Photosynthesis in Higher Plants', 'Factors affecting photosynthesis', 'Who proposed the law of limiting factors?', 'Blackman (1905).'],
  ['botany', 'bot-phs-f08', 'Photosynthesis in Higher Plants', 'Calvin cycle (C3 pathway)', 'How much ATP and NADPH fix one CO₂ in the Calvin cycle?', '3 ATP and 2 NADPH.'],
  ['botany', 'bot-phs-f09', 'Photosynthesis in Higher Plants', 'Light reactions and photophosphorylation', 'Where does the oxygen evolved in photosynthesis come from?', 'Photolysis of water at PSII.'],
  ['botany', 'bot-phs-f10', 'Photosynthesis in Higher Plants', 'C4 pathway and CAM plants', 'How do CAM plants conserve water?', 'They open stomata at night, fixing CO₂ into malic acid.'],
  // ---- Sexual Reproduction in Flowering Plants ----
  ['botany', 'bot-srf-f01', 'Sexual Reproduction in Flowering Plants', 'Flower structure and male gametophyte', 'What is the male gametophyte of angiosperms?', 'The pollen grain (vegetative + generative cells).'],
  ['botany', 'bot-srf-f02', 'Sexual Reproduction in Flowering Plants', 'Female gametophyte (embryo sac)', 'What is the female gametophyte of angiosperms?', 'The 7-celled, 8-nucleate embryo sac.'],
  ['botany', 'bot-srf-f03', 'Sexual Reproduction in Flowering Plants', 'Pollination and fertilisation', 'What is double fertilisation?', 'Syngamy (egg + male gamete) plus triple fusion (polar nuclei + male gamete).'],
  ['botany', 'bot-srf-f04', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'What is the ploidy of the primary endosperm nucleus?', 'Triploid (3n).'],
  ['botany', 'bot-srf-f05', 'Sexual Reproduction in Flowering Plants', 'Pollination and fertilisation', 'What is anemophily?', 'Pollination by wind.'],
  ['botany', 'bot-srf-f06', 'Sexual Reproduction in Flowering Plants', 'Female gametophyte (embryo sac)', 'Where is the filiform apparatus found?', 'In the synergids — it guides the pollen tube.'],
  ['botany', 'bot-srf-f07', 'Sexual Reproduction in Flowering Plants', 'Flower structure and male gametophyte', 'What is the function of the tapetum?', 'It nourishes developing pollen grains.'],
  ['botany', 'bot-srf-f08', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'What is perisperm?', 'Persistent nucellus in the seed (e.g. black pepper).'],
  ['botany', 'bot-srf-f09', 'Sexual Reproduction in Flowering Plants', 'Seed and fruit development', 'What is parthenocarpy?', 'Fruit development without fertilisation (e.g. banana).'],
  ['botany', 'bot-srf-f10', 'Sexual Reproduction in Flowering Plants', 'Pollination and fertilisation', 'Through which opening does the pollen tube usually enter the ovule?', 'The micropyle.'],
  // ---- Laws of Motion ----
  ['physics', 'phy-lom-f01', 'Laws of Motion', "Newton's laws of motion", 'State Newton\'s second law.', 'F = ma: the rate of change of momentum is proportional to the applied force.'],
  ['physics', 'phy-lom-f02', 'Laws of Motion', 'Friction: static and kinetic', 'In which direction does kinetic friction act?', 'Opposite to the relative motion of the surfaces.'],
  ['physics', 'phy-lom-f03', 'Laws of Motion', 'Impulse and momentum', 'What is impulse equal to?', 'The change in momentum (F × t).'],
  ['physics', 'phy-lom-f04', 'Laws of Motion', 'Dynamics of circular motion', 'What provides the centripetal force for a car on a flat turn?', 'Static friction between the tyres and the road.'],
  ['physics', 'phy-lom-f05', 'Laws of Motion', "Newton's laws of motion", 'What is the apparent weight in a lift accelerating upward?', 'N = m(g + a) — you feel heavier.'],
  ['physics', 'phy-lom-f06', 'Laws of Motion', "Newton's laws of motion", 'Give the acceleration of an Atwood machine (m1 > m2).', 'a = (m1 − m2)g / (m1 + m2).'],
  ['physics', 'phy-lom-f07', 'Laws of Motion', 'Impulse and momentum', 'State the law of conservation of linear momentum.', 'If no external force acts, total momentum of a system remains constant.'],
  ['physics', 'phy-lom-f08', 'Laws of Motion', 'Friction: static and kinetic', 'How does kinetic friction depend on contact area?', 'It is independent of the area of contact.'],
  ['physics', 'phy-lom-f09', 'Laws of Motion', 'Dynamics of circular motion', 'What is the banking condition for a road (no friction)?', 'tan θ = v² / (rg).'],
  ['physics', 'phy-lom-f10', 'Laws of Motion', "Newton's laws of motion", 'When is a pseudo force needed?', 'When analysing motion from a non-inertial (accelerated) frame.'],
  // ---- Current Electricity ----
  ['physics', 'phy-ce-f01', 'Current Electricity', "Ohm's law, resistance and resistivity", 'State Ohm\'s law.', 'V = IR, at constant temperature.'],
  ['physics', 'phy-ce-f02', 'Current Electricity', "Ohm's law, resistance and resistivity", 'How does resistance change if length doubles and radius halves?', 'It becomes 8 times (R = ρL/A).'],
  ['physics', 'phy-ce-f03', 'Current Electricity', "Kirchhoff's laws", 'What does Kirchhoff\'s junction rule conserve?', 'Charge: current in = current out.'],
  ['physics', 'phy-ce-f04', 'Current Electricity', "Kirchhoff's laws", 'What does Kirchhoff\'s loop rule conserve?', 'Energy: net potential change around a loop is zero.'],
  ['physics', 'phy-ce-f05', 'Current Electricity', 'Wheatstone bridge and potentiometer', 'What is the balance condition of a Wheatstone bridge?', 'P/Q = R/S — no current through the galvanometer.'],
  // verify: potentiometer was dropped from the NMC 2024 syllabus (meter bridge retained instead) — confirm before keeping.
  ['physics', 'phy-ce-f06', 'Current Electricity', 'Wheatstone bridge and potentiometer', 'Why is a potentiometer better than a voltmeter for emf?', 'At null point it draws no current, so it measures true emf.'],
  ['physics', 'phy-ce-f07', 'Current Electricity', "Ohm's law, resistance and resistivity", 'Give the terminal voltage of a cell.', 'V = E − Ir.'],
  ['physics', 'phy-ce-f08', 'Current Electricity', 'Electric current and drift velocity', 'Give the relation for drift velocity.', 'vd = I / (neA).'],
  ['physics', 'phy-ce-f09', 'Current Electricity', "Ohm's law, resistance and resistivity", 'What is the SI unit of resistivity?', 'Ohm-metre (Ω·m).'],
  ['physics', 'phy-ce-f10', 'Current Electricity', "Ohm's law, resistance and resistivity", 'In a series combination, what stays the same?', 'The current through each resistor.'],
  // ---- Ray Optics and Optical Instruments ----
  ['physics', 'phy-ro-f01', 'Ray Optics and Optical Instruments', 'Reflection by mirrors', 'Where is the image when an object is at C of a concave mirror?', 'Real, inverted, same size, at C.'],
  ['physics', 'phy-ro-f02', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'How is speed of light in a medium related to μ?', 'v = c / μ.'],
  ['physics', 'phy-ro-f03', 'Ray Optics and Optical Instruments', 'Total internal reflection', 'State the two conditions for total internal reflection.', 'Denser → rarer medium, and angle of incidence > critical angle.'],
  ['physics', 'phy-ro-f04', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'State the lens formula.', '1/v − 1/u = 1/f.'],
  ['physics', 'phy-ro-f05', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'How do you find the power of a lens from f in cm?', 'P = 100 / f(cm), in dioptres.'],
  ['physics', 'phy-ro-f06', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'How is myopia corrected?', 'With a concave (diverging) lens.'],
  ['physics', 'phy-ro-f07', 'Ray Optics and Optical Instruments', 'Optical instruments: microscope and telescope', 'What is the magnifying power of an astronomical telescope in normal adjustment?', 'm = −fo / fe.'],
  ['physics', 'phy-ro-f08', 'Ray Optics and Optical Instruments', 'Total internal reflection', 'On what principle does an optical fibre work?', 'Total internal reflection.'],
  ['physics', 'phy-ro-f09', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'Why does a prism disperse white light?', 'Refractive index depends on wavelength (μviolet > μred).'],
  ['physics', 'phy-ro-f10', 'Ray Optics and Optical Instruments', 'Reflection by mirrors', 'What is the relation between f and R for a spherical mirror?', 'R = 2f.'],
);

ROWS.push(
  // ---- Chemical Bonding and Molecular Structure ----
  ['chemistry', 'che-cb-f01', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'What is the shape of CH₄?', 'Tetrahedral (109.5°).'],
  ['chemistry', 'che-cb-f02', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'Why is NH₃ pyramidal?', 'One lone pair on nitrogen pushes the three bond pairs down.'],
  ['chemistry', 'che-cb-f03', 'Chemical Bonding and Molecular Structure', 'Hybridisation', 'What is the hybridisation of carbon in ethene?', 'sp².'],
  ['chemistry', 'che-cb-f04', 'Chemical Bonding and Molecular Structure', 'Molecular orbital theory and hydrogen bonding', 'How is bond order calculated?', '(Nb − Na) / 2.'],
  ['chemistry', 'che-cb-f05', 'Chemical Bonding and Molecular Structure', 'Molecular orbital theory and hydrogen bonding', 'In which hydrogen halide is H-bonding strongest?', 'HF.'],
  ['chemistry', 'che-cb-f06', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'What is the bond angle in water?', 'About 104.5°.'],
  ['chemistry', 'che-cb-f07', 'Chemical Bonding and Molecular Structure', 'Hybridisation', 'How many sigma bonds are in ethane?', '7 (one C–C, six C–H).'],
  ['chemistry', 'che-cb-f08', 'Chemical Bonding and Molecular Structure', 'Hybridisation', 'What is the hybridisation of Xe in XeF₄?', 'sp³d² (square planar).'],
  ['chemistry', 'che-cb-f09', 'Chemical Bonding and Molecular Structure', 'Ionic and covalent bonds', 'What is a coordinate bond?', 'A bond in which both shared electrons come from one atom.'],
  ['chemistry', 'che-cb-f10', 'Chemical Bonding and Molecular Structure', 'Molecular orbital theory and hydrogen bonding', 'What is the bond order of CO?', '3 (isoelectronic with N₂).'],
  // ---- Chemical Kinetics ----
  ['chemistry', 'che-ck-f01', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'What is the unit of k for a first-order reaction?', 's⁻¹.'],
  ['chemistry', 'che-ck-f02', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'What is the half-life formula for first order?', 't½ = 0.693 / k.'],
  ['chemistry', 'che-ck-f03', 'Chemical Kinetics', 'Arrhenius equation and activation energy', 'What is activation energy?', 'The minimum energy needed for effective collisions.'],
  ['chemistry', 'che-ck-f04', 'Chemical Kinetics', 'Catalysis', 'How does a catalyst speed up a reaction?', 'It provides an alternative path with lower activation energy.'],
  ['chemistry', 'che-ck-f05', 'Chemical Kinetics', 'Arrhenius equation and activation energy', 'State the Arrhenius equation.', 'k = Ae^(−Ea/RT).'],
  ['chemistry', 'che-ck-f06', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'What does the integrated law for zero order look like?', '[A] = [A]₀ − kt (linear fall).'],
  ['chemistry', 'che-ck-f07', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'Can molecularity be fractional or zero?', 'No — it is always a positive whole number.'],
  ['chemistry', 'che-ck-f08', 'Chemical Kinetics', 'Rate of reaction and rate law', 'On what does the rate constant depend?', 'Temperature (k = Ae^(−Ea/RT)).'],
  ['chemistry', 'che-ck-f09', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'After how many half-lives is a first-order reaction ~99.9% complete?', 'About 10.'],
  ['chemistry', 'che-ck-f10', 'Chemical Kinetics', 'Rate of reaction and rate law', 'What is the order of rate = k[A]²[B]?', '3.'],
  // ---- Coordination Compounds ----
  ['chemistry', 'che-cc-f01', 'Coordination Compounds', 'Nomenclature and isomerism', 'What is the oxidation state of Co in [Co(NH₃)₆]³⁺?', '+3.'],
  ['chemistry', 'che-cc-f02', 'Coordination Compounds', 'Nomenclature and isomerism', 'What is the denticity of ethylenediamine (en)?', 'Bidentate.'],
  ['chemistry', 'che-cc-f03', 'Coordination Compounds', 'Nomenclature and isomerism', 'What is the denticity of EDTA?', 'Hexadentate.'],
  ['chemistry', 'che-cc-f04', 'Coordination Compounds', 'Nomenclature and isomerism', 'Give an example of an ambidentate ligand.', 'SCN⁻ (or NO₂⁻).'],
  ['chemistry', 'che-cc-f05', 'Coordination Compounds', 'Nomenclature and isomerism', 'How many geometrical isomers does [Pt(NH₃)₂Cl₂] have?', '2 (cis and trans).'],
  ['chemistry', 'che-cc-f06', 'Coordination Compounds', 'Bonding: valence bond and crystal field theory', 'In octahedral splitting, which set is lower: t2g or eg?', 't2g is lower; eg is raised.'],
  ['chemistry', 'che-cc-f07', 'Coordination Compounds', 'Colour and magnetic properties', 'Why are transition metal complexes coloured?', 'd–d electronic transitions absorb visible light.'],
  ['chemistry', 'che-cc-f08', 'Coordination Compounds', 'Nomenclature and isomerism', 'What is the chelate effect?', 'Chelating ligands form more stable complexes than similar monodentate ones.'],
  ['chemistry', 'che-cc-f09', 'Coordination Compounds', 'Nomenclature and isomerism', 'What is the coordination number of Fe in [Fe(C₂O₄)₃]³⁻?', '6.'],
  ['chemistry', 'che-cc-f10', 'Coordination Compounds', 'Colour and magnetic properties', 'How is the spin-only magnetic moment calculated?', 'μ = √(n(n+2)) BM, n = unpaired electrons.'],
  // ---- Digestion and Absorption ----
  ['zoology', 'zoo-dig-f01', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'Where is bile produced?', 'In the liver (stored in the gall bladder).'],
  ['zoology', 'zoo-dig-f02', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'What does pepsin digest?', 'Proteins, in the acidic stomach.'],
  ['zoology', 'zoo-dig-f03', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'What activates trypsinogen?', 'Enterokinase of the intestinal mucosa.'],
  ['zoology', 'zoo-dig-f04', 'Digestion and Absorption', 'Absorption and assimilation', 'Where does most absorption occur?', 'In the ileum, via villi and microvilli.'],
  ['zoology', 'zoo-dig-f05', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'What is the dental formula of an adult human?', '2123/2123 (32 teeth).'],
  ['zoology', 'zoo-dig-f06', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'Which hormone stimulates HCl secretion?', 'Gastrin.'],
  ['zoology', 'zoo-dig-f07', 'Digestion and Absorption', 'Absorption and assimilation', 'How are absorbed fats transported?', 'As chylomicrons through the lacteals.'],
  ['zoology', 'zoo-dig-f08', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'What is the largest gland in the human body?', 'The liver.'],
  ['zoology', 'zoo-dig-f09', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'What is succus entericus?', 'Intestinal juice.'],
  ['zoology', 'zoo-dig-f10', 'Digestion and Absorption', 'Disorders of the digestive system', 'What causes jaundice?', 'Accumulation of bilirubin.'],
  // ---- Human Reproduction ----
  ['zoology', 'zoo-hrp-f01', 'Human Reproduction', 'Male and female reproductive systems', 'Where does spermatogenesis occur?', 'In the seminiferous tubules.'],
  ['zoology', 'zoo-hrp-f02', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'Where does fertilisation normally occur?', 'In the ampulla of the fallopian tube.'],
  ['zoology', 'zoo-hrp-f03', 'Human Reproduction', 'Menstrual cycle', 'What does the corpus luteum secrete?', 'Progesterone.'],
  ['zoology', 'zoo-hrp-f04', 'Human Reproduction', 'Menstrual cycle', 'When does ovulation occur in a 28-day cycle?', 'Around day 14.'],
  ['zoology', 'zoo-hrp-f05', 'Human Reproduction', 'Gametogenesis: spermatogenesis and oogenesis', 'What is the function of the acrosome?', 'It releases enzymes to penetrate the egg coverings.'],
  ['zoology', 'zoo-hrp-f06', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'What does the placenta do?', 'Exchanges materials between mother and foetus.'],
  ['zoology', 'zoo-hrp-f07', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'Which hormone induces parturition?', 'Oxytocin.'],
  ['zoology', 'zoo-hrp-f08', 'Human Reproduction', 'Gametogenesis: spermatogenesis and oogenesis', 'What do Sertoli cells do?', 'Nourish developing sperms.'],
  ['zoology', 'zoo-hrp-f09', 'Human Reproduction', 'Male and female reproductive systems', 'What do Leydig cells secrete?', 'Testosterone.'],
  ['zoology', 'zoo-hrp-f10', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'Where does the blastocyst implant?', 'In the endometrium of the uterus.'],
  // ---- Evolution ----
  ['zoology', 'zoo-evo-f01', 'Evolution', 'Darwinism and natural selection', 'Who proposed the theory of natural selection?', 'Darwin (with Wallace).'],
  ['zoology', 'zoo-evo-f02', 'Evolution', 'Evidences of evolution', 'What do homologous organs indicate?', 'Common ancestry (divergent evolution).'],
  ['zoology', 'zoo-evo-f03', 'Evolution', 'Evidences of evolution', 'What do analogous organs exemplify?', 'Convergent evolution.'],
  ['zoology', 'zoo-evo-f04', 'Evolution', 'Theories of origin of life', 'What did Lamarck propose?', 'Inheritance of acquired characters.'],
  ['zoology', 'zoo-evo-f05', 'Evolution', 'Darwinism and natural selection', 'What does the Hardy–Weinberg principle state?', 'Allele frequencies stay constant without evolutionary influences.'],
  ['zoology', 'zoo-evo-f06', 'Evolution', 'Human evolution', 'Which hominid first made tools?', 'Homo habilis.'],
  ['zoology', 'zoo-evo-f07', 'Evolution', 'Evidences of evolution', 'What is Archaeopteryx a link between?', 'Reptiles and birds.'],
  ['zoology', 'zoo-evo-f08', 'Evolution', 'Darwinism and natural selection', 'Give an example of adaptive radiation.', "Darwin's finches."],
  ['zoology', 'zoo-evo-f09', 'Evolution', 'Theories of origin of life', 'What did the Miller–Urey experiment show?', 'Amino acids can form from simple gases under early-Earth conditions.'],
  ['zoology', 'zoo-evo-f10', 'Evolution', 'Darwinism and natural selection', 'What does industrial melanism demonstrate?', 'Natural selection in peppered moths.'],
);

export const FLASHCARDS: Flashcard[] = buildCards();
