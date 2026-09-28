/**
 * Seed practice questions — Chemistry (spec Sections 33–34).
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

const SUBJECT: Subject = 'chemistry';

const ROWS: Row[] = [
  // ---- Chemical Bonding and Molecular Structure (15) ----
  [
    'che-cb-01', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'easy',
    'The shape of the methane (CH₄) molecule is',
    ['Square planar', 'Tetrahedral', 'Trigonal pyramidal', 'Linear'], 1,
    'Carbon has four bond pairs and no lone pairs, giving a tetrahedral arrangement (bond angle 109.5°).',
    'VSEPR: four bond pairs',
  ],
  [
    'che-cb-02', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'easy',
    'The shape of the ammonia (NH₃) molecule is',
    ['Tetrahedral', 'Trigonal planar', 'Trigonal pyramidal', 'Linear'], 2,
    'Nitrogen has three bond pairs and one lone pair; the lone pair pushes the bonds down into a pyramidal shape.',
    'VSEPR: lone pair effect',
  ],
  [
    'che-cb-03', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Hybridisation', 'medium',
    'The hybridisation of the carbon atoms in ethene (C₂H₄) is',
    ['sp³', 'sp²', 'sp', 'sp³d'], 1,
    'Each carbon forms three sigma bonds (two C–H, one C–C) and one pi bond, requiring three sp² hybrid orbitals.',
    'Hybridisation and pi bonds',
  ],
  [
    'che-cb-04', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Molecular orbital theory and hydrogen bonding', 'medium',
    'The bond order of the O₂ molecule is',
    ['1', '2', '2.5', '3'], 1,
    'Bond order = (Nb − Na)/2 = (10 − 6)/2 = 2 for O₂.',
    'Bond order from MOT',
  ],
  [
    'che-cb-05', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Molecular orbital theory and hydrogen bonding', 'easy',
    'Hydrogen bonding is strongest in',
    ['HF', 'HCl', 'HBr', 'HI'], 0,
    'Fluorine is the most electronegative, so the H–F···H bond is the strongest hydrogen bond among the hydrogen halides.',
    'Hydrogen bonding strength',
  ],
  [
    'che-cb-06', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'medium',
    'Which of the following has the highest dipole moment?',
    ['NF₃', 'NH₃', 'BF₃', 'CCl₄'], 1,
    'In NH₃ the bond dipoles and the lone-pair dipole reinforce each other; in NF₃ they oppose. BF₃ and CCl₄ are symmetrical and non-polar.',
    'Dipole moment and geometry',
  ],
  [
    'che-cb-07', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Ionic and covalent bonds', 'easy',
    'An ionic bond is generally formed between',
    ['Two non-metals', 'A metal and a non-metal', 'Two metals', 'Two noble gases'], 1,
    'Transfer of electrons from an electropositive metal to an electronegative non-metal gives oppositely charged ions.',
    'Ionic bond formation',
  ],
  [
    'che-cb-08', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'medium',
    'The H–O–H bond angle in a water molecule is approximately',
    ['109.5°', '104.5°', '107°', '120°'], 1,
    'Two lone pairs on oxygen compress the tetrahedral angle from 109.5° to about 104.5°.',
    'Lone pair–bond pair repulsion',
  ],
  [
    'che-cb-09', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Molecular orbital theory and hydrogen bonding', 'hard',
    'Which of the following species is paramagnetic?',
    ['N₂', 'O₂', 'F₂', 'CO'], 1,
    'The MO diagram of O₂ has two unpaired electrons in the π* orbitals, making it paramagnetic.',
    'Paramagnetism from MOT',
  ],
  [
    'che-cb-10', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Hybridisation', 'easy',
    'The number of sigma (σ) bonds in an ethane (C₂H₆) molecule is',
    ['6', '7', '8', '5'], 1,
    'Ethane has one C–C sigma bond and six C–H sigma bonds: 7 sigma bonds in total.',
    'Counting sigma bonds',
  ],
  [
    'che-cb-11', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Hybridisation', 'medium',
    'The hybridisation of xenon in XeF₄ is',
    ['sp³', 'sp³d', 'sp³d²', 'sp³d³'], 2,
    'Xenon has four bond pairs and two lone pairs (six electron domains), requiring sp³d² hybridisation; the molecule is square planar.',
    'Expanded octet hybridisation',
  ],
  [
    'che-cb-12', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Ionic and covalent bonds', 'easy',
    'Lattice energy is expected to be highest for',
    ['NaCl', 'MgO', 'KCl', 'CsCl'], 1,
    'Lattice energy rises with ionic charge and falls with ionic size; Mg²⁺O²⁻ has the highest charge product and small ions.',
    'Lattice energy trends',
  ],
  [
    'che-cb-13', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'VSEPR theory and molecular shapes', 'medium',
    'Which of the following molecules is linear?',
    ['CO₂', 'H₂O', 'SO₂', 'NH₃'], 0,
    'CO₂ has two bond pairs and no lone pairs on carbon, giving a linear O=C=O arrangement (180°).',
    'Linear geometry',
  ],
  [
    'che-cb-14', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Ionic and covalent bonds', 'easy',
    'A coordinate (dative) bond is present in',
    ['NH₄⁺', 'CH₄', 'NaCl', 'H₂'], 0,
    'In NH₄⁺, nitrogen donates its lone pair to H⁺, forming a bond in which both electrons come from one atom.',
    'Coordinate bond',
  ],
  [
    'che-cb-15', 'Chemical Bonding and Molecular Structure', 'Chemical Bonding and Molecular Structure', 'Molecular orbital theory and hydrogen bonding', 'medium',
    'The bond order of carbon monoxide (CO) is',
    ['1', '2', '2.5', '3'], 3,
    'CO is isoelectronic with N₂: bond order = (10 − 4)/2 = 3 (a triple bond).',
    'Bond order of CO',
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
  // ---- Chemical Kinetics (15) ----
  [
    'che-ck-01', 'Chemical Kinetics', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'easy',
    'The unit of the rate constant for a first-order reaction is',
    ['mol L⁻¹ s⁻¹', 's⁻¹', 'L mol⁻¹ s⁻¹', 'mol² L⁻² s⁻¹'], 1,
    'For first order, k = rate/[A], so its unit is (mol L⁻¹ s⁻¹)/(mol L⁻¹) = s⁻¹.',
    'Units of rate constant',
  ],
  [
    'che-ck-02', 'Chemical Kinetics', 'Chemical Kinetics', 'Rate of reaction and rate law', 'medium',
    'For the reaction 2A + B → products, the rate law is rate = k[A]²[B]. The overall order of the reaction is',
    ['1', '2', '3', '4'], 2,
    'Order is the sum of the exponents in the rate law: 2 + 1 = 3.',
    'Order from rate law',
  ],
  [
    'che-ck-03', 'Chemical Kinetics', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'easy',
    'The half-life of a first-order reaction is',
    ['Directly proportional to the initial concentration', 'Independent of the initial concentration', 'Inversely proportional to the initial concentration', 'Equal to 1/k²'], 1,
    't½ = 0.693/k for first order — it does not involve the starting concentration.',
    'First-order half-life',
  ],
  [
    'che-ck-04', 'Chemical Kinetics', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'medium',
    'A first-order reaction is 75% complete in 60 minutes. Its half-life is',
    ['15 min', '30 min', '45 min', '20 min'], 1,
    '75% completion means 25% remains, which is two half-lives (50% → 25%). So 2 × t½ = 60 min, t½ = 30 min.',
    'Fraction remaining and half-life',
  ],
  [
    'che-ck-05', 'Chemical Kinetics', 'Chemical Kinetics', 'Arrhenius equation and activation energy', 'easy',
    'Activation energy is best described as the',
    ['Average kinetic energy of the molecules', 'Minimum energy needed for effective collisions', 'Energy released during the reaction', 'Energy difference between reactants and products'], 1,
    'Only collisions with energy at or above Ea can cross the barrier and form products.',
    'Activation energy concept',
  ],
  [
    'che-ck-06', 'Chemical Kinetics', 'Chemical Kinetics', 'Arrhenius equation and activation energy', 'medium',
    'For most chemical reactions, raising the temperature by 10°C roughly',
    ['Halves the rate', 'Doubles the rate', 'Stops the reaction', 'Makes the reaction instantaneous'], 1,
    'The temperature coefficient of most reactions is about 2: the rate approximately doubles per 10°C rise.',
    'Temperature coefficient',
  ],
  [
    'che-ck-07', 'Chemical Kinetics', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'hard',
    'For a zero-order reaction, a plot of reactant concentration versus time is',
    ['A straight line with negative slope', 'A straight line with positive slope', 'An exponential decay curve', 'A parabola'], 0,
    '[A] = [A]₀ − kt is a linear equation, so concentration falls along a straight line of slope −k.',
    'Zero-order integrated law',
  ],
  [
    'che-ck-08', 'Chemical Kinetics', 'Chemical Kinetics', 'Catalysis', 'easy',
    'A catalyst increases the rate of a reaction by',
    ['Increasing the temperature', 'Lowering the activation energy', 'Increasing the reactant concentration', 'Shifting the equilibrium position'], 1,
    'A catalyst provides an alternative pathway with lower Ea; it is not consumed and does not change the equilibrium.',
    'How catalysts work',
  ],
  [
    'che-ck-09', 'Chemical Kinetics', 'Chemical Kinetics', 'Rate of reaction and rate law', 'medium',
    'The rate constant of a chemical reaction depends on',
    ['The concentration of reactants', 'The temperature', 'The pressure only', 'The volume of the container'], 1,
    'k = Ae^(−Ea/RT): it varies with temperature but not with concentration.',
    'Rate constant and temperature',
  ],
  [
    'che-ck-10', 'Chemical Kinetics', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'easy',
    'Which statement about molecularity is correct?',
    ['It can be zero', 'It is always a whole number', 'It can be fractional', 'It is always equal to the order'], 1,
    'Molecularity counts whole molecules colliding in an elementary step, so it is always a positive integer (1, 2, or 3).',
    'Molecularity vs order',
  ],
  [
    'che-ck-11', 'Chemical Kinetics', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'medium',
    'A first-order reaction has k = 0.0693 s⁻¹. Its half-life is',
    ['1 s', '10 s', '100 s', '0.1 s'], 1,
    't½ = 0.693/k = 0.693/0.0693 = 10 s.',
    'Computing half-life',
  ],
  [
    'che-ck-12', 'Chemical Kinetics', 'Chemical Kinetics', 'Rate of reaction and rate law', 'easy',
    'The reaction H₂ + I₂ → 2HI is experimentally found to be',
    ['First order', 'Second order', 'Third order', 'Zero order'], 1,
    'The rate law is rate = k[H₂][I₂], first order in each reactant, second order overall.',
    'Order of H₂ + I₂ reaction',
  ],
  [
    'che-ck-13', 'Chemical Kinetics', 'Chemical Kinetics', 'Arrhenius equation and activation energy', 'medium',
    'The Arrhenius equation is',
    ['k = Ae^(−Ea/RT)', 'k = Ae^(Ea/RT)', 'k = A + Ea/RT', 'k = Ae^(−RT/Ea)'], 0,
    'It relates the rate constant to temperature: higher T or lower Ea gives a larger k.',
    'Arrhenius equation',
  ],
  [
    'che-ck-14', 'Chemical Kinetics', 'Chemical Kinetics', 'Arrhenius equation and activation energy', 'hard',
    'If the activation energy of a reaction were zero, its rate constant would be',
    ['Equal to the frequency factor A', 'Zero', 'Infinite', 'Negative'], 0,
    'With Ea = 0, k = Ae⁰ = A: every collision is effective, so the rate constant equals the frequency factor.',
    'Limiting case of Arrhenius equation',
  ],
  [
    'che-ck-15', 'Chemical Kinetics', 'Chemical Kinetics', 'Order, molecularity and integrated rate equations', 'medium',
    'The time required for 99.9% completion of a first-order reaction is approximately',
    ['3 half-lives', '5 half-lives', '7 half-lives', '10 half-lives'], 3,
    'After 10 half-lives, (1/2)¹⁰ ≈ 1/1024 ≈ 0.1% remains — i.e. 99.9% complete.',
    'Near-complete reaction time',
  ],
);

ROWS.push(
  // ---- Coordination Compounds (15) ----
  [
    'che-cc-01', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'easy',
    'The IUPAC name of [Co(NH₃)₅Cl]Cl₂ is',
    ['Pentaamminechloridocobalt(II) chloride', 'Pentaamminechloridocobalt(III) chloride', 'Chloridopentaamminecobalt(III) chloride', 'Pentaamminecobalt(III) chloride'], 1,
    'Ligands are named alphabetically (ammine before chlorido); Co is +3 to balance 5×NH₃(0) + Cl(−1) + 2×Cl(−1).',
    'IUPAC naming of complexes',
  ],
  [
    'che-cc-02', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'medium',
    'The coordination number of iron in [Fe(C₂O₄)₃]³⁻ is',
    ['3', '4', '6', '2'], 2,
    'Each oxalate (C₂O₄²⁻) is bidentate, so 3 × 2 = 6 donor atoms surround Fe.',
    'Coordination number',
  ],
  [
    'che-cc-03', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'easy',
    'The ligand ethylenediamine (en) is',
    ['Monodentate', 'Bidentate', 'Tridentate', 'Hexadentate'], 1,
    'en (H₂N–CH₂–CH₂–NH₂) binds through its two nitrogen atoms.',
    'Denticity of ligands',
  ],
  [
    'che-cc-04', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'medium',
    'Which of the following is a chelating ligand?',
    ['NH₃', 'en (ethylenediamine)', 'Cl⁻', 'H₂O'], 1,
    'A chelating ligand binds through two or more donor atoms forming a ring; en forms a five-membered chelate ring.',
    'Chelating ligands',
  ],
  [
    'che-cc-05', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'easy',
    'The oxidation state of cobalt in [Co(NH₃)₆]³⁺ is',
    ['+2', '+3', '+6', '0'], 1,
    'NH₃ is neutral, so x + 0 = +3 gives x = +3.',
    'Oxidation state in complexes',
  ],
  [
    'che-cc-06', 'Coordination Compounds', 'Coordination Compounds', 'Bonding: valence bond and crystal field theory', 'medium',
    'Which of the following complexes is diamagnetic?',
    ['[Ni(CN)₄]²⁻', '[NiCl₄]²⁻', '[Fe(H₂O)₆]³⁺', '[CoF₆]³⁻'], 0,
    'Ni²⁺ (d⁸) with strong-field CN⁻ forms a square-planar dsp² complex with all electrons paired.',
    'Magnetism and geometry',
  ],
  [
    'che-cc-07', 'Coordination Compounds', 'Coordination Compounds', 'Bonding: valence bond and crystal field theory', 'hard',
    'In an octahedral crystal field, the d-orbitals split so that',
    ['eg is lower in energy than t2g', 't2g is lower in energy than eg', 'All five remain degenerate', 'Only dz² is lowered'], 1,
    'The t2g set (dxy, dxz, dyz) points between the ligands and is stabilised; the eg set points at the ligands and is raised by Δo.',
    'Octahedral crystal field splitting',
  ],
  [
    'che-cc-08', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'easy',
    'Linkage isomerism is shown by complexes containing the ligand',
    ['NH₃', 'NO₂⁻ (nitro/nitrito)', 'en', 'H₂O'], 1,
    'NO₂⁻ is ambidentate: it can bind through nitrogen (nitro) or oxygen (nitrito), giving linkage isomers.',
    'Linkage isomerism',
  ],
  [
    'che-cc-09', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'medium',
    'The number of geometrical isomers possible for the square-planar complex [Pt(NH₃)₂Cl₂] is',
    ['1', '2', '3', '4'], 1,
    'The two Cl⁻ ligands can be adjacent (cis) or opposite (trans): two isomers.',
    'Geometrical isomerism',
  ],
  [
    'che-cc-10', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'easy',
    'EDTA is a',
    ['Bidentate ligand', 'Tetradentate ligand', 'Hexadentate ligand', 'Monodentate ligand'], 2,
    'EDTA binds through two nitrogens and four oxygens — six donor atoms.',
    'EDTA denticity',
  ],
  [
    'che-cc-11', 'Coordination Compounds', 'Coordination Compounds', 'Importance and uses of coordination compounds', 'medium',
    'Which complex is more stable, [Co(NH₃)₆]³⁺ or [Co(en)₃]³⁺?',
    ['[Co(NH₃)₆]³⁺', '[Co(en)₃]³⁺', 'Both are equally stable', 'Neither is stable'], 1,
    'Chelating ligands form more stable complexes than similar monodentate ligands — the chelate effect.',
    'Chelate effect',
  ],
  [
    'che-cc-12', 'Coordination Compounds', 'Coordination Compounds', 'Colour and magnetic properties', 'easy',
    'The colour of most transition-metal coordination compounds is due to',
    ['d–d electronic transitions', 'Charge transfer only', 'Ligand vibrations', 'Nuclear transitions'], 0,
    'Absorption of visible light promotes an electron between split d-orbitals (t2g ↔ eg).',
    'Colour of complexes',
  ],
  [
    'che-cc-13', 'Coordination Compounds', 'Coordination Compounds', 'Colour and magnetic properties', 'medium',
    'Which complex has the highest magnetic moment?',
    ['[Fe(H₂O)₆]³⁺', '[Fe(CN)₆]³⁻', '[Co(NH₃)₆]³⁺', '[Ni(CN)₄]²⁻'], 0,
    'Fe³⁺ (d⁵) with weak-field H₂O is high-spin with 5 unpaired electrons: μ = √35 ≈ 5.92 BM, the largest here.',
    'Spin-only magnetic moment',
  ],
  [
    'che-cc-14', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'easy',
    'An example of an ambidentate ligand is',
    ['NH₃', 'SCN⁻', 'EDTA', 'CO'], 1,
    'SCN⁻ can donate through sulphur (thiocyanato) or nitrogen (isothiocyanato).',
    'Ambidentate ligands',
  ],
  [
    'che-cc-15', 'Coordination Compounds', 'Coordination Compounds', 'Nomenclature and isomerism', 'medium',
    'The IUPAC name of K₃[Fe(CN)₆] is',
    ['Potassium hexacyanoferrate(II)', 'Potassium hexacyanidoferrate(III)', 'Tripotassium hexacyanoiron(III)', 'Potassium hexacyanide ferrate'], 1,
    'Fe is +3 (3K⁺ balance [Fe(CN)₆]³⁻); the anionic complex takes the -ate suffix: ferrate(III).',
    'Naming anionic complexes',
  ],
);

export const CHEMISTRY_QUESTIONS: Question[] = buildQuestions();
