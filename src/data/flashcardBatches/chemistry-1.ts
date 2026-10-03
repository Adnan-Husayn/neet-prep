/**
 * Flashcards, batch 3 — Chemistry: physical and inorganic chapters (10 chapters, 10 cards each).
 * Written by Claude from NCERT-level knowledge; not reviewed by a subject teacher.
 */
import { buildBatch, type CardRow } from './rows';

const ROWS: CardRow[] = [
  // ---- Some Basic Concepts in Chemistry ----
  ['che-basic-concepts', 0, 'State the main postulates of Dalton’s atomic theory.', 'Matter consists of indivisible atoms; atoms of one element are identical; atoms of different elements differ; atoms combine in small whole-number ratios; atoms are neither created nor destroyed in reactions. (Isotopes and subatomic particles later showed atoms are divisible.)'],
  ['che-basic-concepts', 1, 'How does a compound differ from a mixture?', 'A compound has a fixed composition and its constituents cannot be separated physically; a mixture has variable composition and can be separated by physical methods.'],
  ['che-basic-concepts', 2, 'List the laws of chemical combination.', 'Conservation of mass (Lavoisier), definite proportions (Proust), multiple proportions (Dalton), reciprocal proportions (Richter), and Gay-Lussac’s law of gaseous volumes.'],
  ['che-basic-concepts', 2, 'Give an example of the law of multiple proportions.', 'Carbon forms CO and CO₂: for a fixed 12 g of carbon the oxygen masses are 16 g and 32 g, in the ratio 1 : 2.'],
  ['che-basic-concepts', 2, 'State Gay-Lussac’s law and Avogadro’s law.', 'Gases react in simple whole-number volume ratios (at the same T and P). Equal volumes of gases at the same T and P contain equal numbers of molecules.'],
  ['che-basic-concepts', 3, 'Define the mole and Avogadro’s number.', 'One mole is the amount of substance containing as many entities as 12 g of carbon-12 has atoms: 6.022 × 10²³ (Avogadro’s number).'],
  ['che-basic-concepts', 3, 'What is the molar volume of an ideal gas?', '22.4 L mol⁻¹ at STP (273.15 K, 1 atm) and 22.7 L mol⁻¹ at STP defined as 1 bar.'],
  ['che-basic-concepts', 3, 'How are the atomic mass unit and molar mass related?', '1 u = 1.66 × 10⁻²⁴ g. The molar mass in g mol⁻¹ is numerically equal to the atomic or molecular mass in u.'],
  ['che-basic-concepts', 4, 'How do you get the molecular formula from the empirical formula?', 'Molecular formula = (empirical formula)ₙ, where n = molar mass ÷ empirical formula mass.'],
  ['che-basic-concepts', 5, 'What is a limiting reagent?', 'The reactant that is completely consumed first; it decides how much product forms.'],

  // ---- Atomic Structure ----
  ['che-atomic-structure', 0, 'Relate the energy, frequency and wavelength of radiation.', 'E = hν = hc/λ, with c = νλ; wavenumber = 1/λ. Photons of a given frequency carry fixed energy.'],
  ['che-atomic-structure', 1, 'Give the Bohr radius and energy formulas for hydrogen-like species.', 'rₙ = 0.529 n²/Z Å and Eₙ = −2.18 × 10⁻¹⁸ Z²/n² J (= −13.6 Z²/n² eV).'],
  ['che-atomic-structure', 2, 'Write the de Broglie relation.', 'λ = h/mv = h/p: every moving particle has an associated wavelength, noticeable only for very small masses.'],
  ['che-atomic-structure', 2, 'State Heisenberg’s uncertainty principle.', 'It is impossible to know simultaneously the exact position and momentum of an electron: Δx · Δp ≥ h/4π.'],
  ['che-atomic-structure', 3, 'How many radial and angular nodes does an orbital have?', 'Radial nodes = n − l − 1; angular nodes = l; total nodes = n − 1.'],
  ['che-atomic-structure', 4, 'What do the four quantum numbers describe and what values can they take?', 'n (size and energy): 1, 2, 3 …; l (shape): 0 to n − 1; mₗ (orientation): −l to +l; mₛ (spin): +½ or −½.'],
  ['che-atomic-structure', 4, 'How many orbitals are in a subshell and how many electrons in a shell?', 'A subshell holds 2l + 1 orbitals (s 1, p 3, d 5, f 7). A shell n holds at most 2n² electrons.'],
  ['che-atomic-structure', 5, 'State the Aufbau principle and Pauli’s exclusion principle.', 'Aufbau: orbitals fill in increasing order of (n + l), with lower n first when tied (1s 2s 2p 3s 3p 4s 3d …). Pauli: no two electrons in an atom have the same four quantum numbers, so an orbital holds at most two electrons of opposite spin.'],
  ['che-atomic-structure', 5, 'State Hund’s rule of maximum multiplicity.', 'Electrons occupy degenerate orbitals singly with parallel spins before any pairing occurs.'],
  ['che-atomic-structure', 6, 'Why do chromium and copper have the configurations 3d⁵4s¹ and 3d¹⁰4s¹?', 'Half-filled and completely filled d subshells are extra stable because of symmetry and greater exchange energy.'],

  // ---- Chemical Thermodynamics ----
  ['che-thermodynamics', 0, 'What is the difference between state functions and path functions? Which properties are extensive?', 'State functions (U, H, S, G, P, V, T) depend only on the initial and final states; heat and work depend on the path. Mass, volume and energy are extensive; temperature, pressure and density are intensive.'],
  ['che-thermodynamics', 0, 'Distinguish open, closed and isolated systems.', 'Open: exchanges matter and energy. Closed: exchanges energy only. Isolated: exchanges neither.'],
  ['che-thermodynamics', 1, 'State the first law with the IUPAC sign convention.', 'ΔU = q + w, where heat absorbed by the system and work done on the system are positive.'],
  ['che-thermodynamics', 1, 'How are ΔH and ΔU related for a reaction involving gases?', 'ΔH = ΔU + Δn_g RT, where Δn_g is the change in moles of gas (products − reactants).'],
  ['che-thermodynamics', 2, 'State Hess’s law.', 'The total enthalpy change of a reaction is the same whether it occurs in one step or several, since enthalpy is a state function.'],
  ['che-thermodynamics', 3, 'Define standard enthalpy of formation and enthalpy of combustion.', 'Formation: enthalpy change when 1 mol of a compound forms from its elements in their standard states (zero for elements). Combustion: enthalpy change when 1 mol burns completely in oxygen (always negative).'],
  ['che-thermodynamics', 3, 'How is the reaction enthalpy estimated from bond enthalpies?', 'ΔH = Σ(bond enthalpies of bonds broken) − Σ(bond enthalpies of bonds formed).'],
  ['che-thermodynamics', 4, 'Define entropy and state the second and third laws.', 'Entropy (S) measures disorder, with ΔS = q_rev/T. Second law: the entropy of the universe increases in a spontaneous process. Third law: the entropy of a pure perfect crystal is zero at 0 K.'],
  ['che-thermodynamics', 5, 'Write the Gibbs energy equation and the condition for spontaneity.', 'ΔG = ΔH − TΔS. A process is spontaneous when ΔG < 0, at equilibrium when ΔG = 0.'],
  ['che-thermodynamics', 5, 'How is ΔG° related to the equilibrium constant?', 'ΔG° = −RT ln K = −2.303 RT log K. If K > 1, ΔG° is negative.'],

  // ---- Solutions ----
  ['che-solutions', 0, 'Define molarity and molality. Which depends on temperature?', 'Molarity = moles of solute per litre of solution; molality = moles per kg of solvent. Molarity changes with temperature (volume changes); molality does not.'],
  ['che-solutions', 0, 'Define mole fraction and ppm.', 'Mole fraction xᵢ = nᵢ/Σn (the fractions sum to 1). ppm = parts of the component per 10⁶ parts of the solution.'],
  ['che-solutions', 1, 'State Raoult’s law for a solution of volatile liquids.', 'The partial vapour pressure of each component is p = x·p°, and the total pressure is the sum of the partial pressures.'],
  ['che-solutions', 1, 'What does Raoult’s law say for a non-volatile solute?', 'The relative lowering of vapour pressure equals the mole fraction of the solute: (p° − p)/p° = x_solute.'],
  ['che-solutions', 2, 'What are the characteristics of an ideal solution?', 'It obeys Raoult’s law at all concentrations, with ΔH_mix = 0 and ΔV_mix = 0 (e.g. benzene–toluene, n-hexane–n-heptane).'],
  ['che-solutions', 2, 'Compare positive and negative deviations from Raoult’s law.', 'Positive (ethanol–acetone): weaker A–B interactions, ΔH > 0, ΔV > 0, minimum-boiling azeotrope. Negative (chloroform–acetone, HNO₃–water): stronger A–B interactions, ΔH < 0, maximum-boiling azeotrope.'],
  ['che-solutions', 3, 'List the colligative properties and give the formulae for boiling-point elevation and freezing-point depression.', 'Relative lowering of vapour pressure, elevation of boiling point (ΔT_b = K_b m), depression of freezing point (ΔT_f = K_f m) and osmotic pressure. They depend on the number of solute particles, not their nature.'],
  ['che-solutions', 3, 'Write the equation for osmotic pressure and explain reverse osmosis.', 'π = CRT. If a pressure greater than π is applied on the solution side, solvent flows out of the solution through a semipermeable membrane (used in desalination).'],
  ['che-solutions', 4, 'How is molar mass found from elevation of boiling point?', 'M₂ = K_b × w₂ × 1000 / (ΔT_b × w₁), with w₁ in g of solvent. For water K_b = 0.52 and K_f = 1.86 K kg mol⁻¹.'],
  ['che-solutions', 5, 'What is the van’t Hoff factor?', 'i = observed colligative property ÷ calculated value. i > 1 for dissociation (NaCl ≈ 2), i < 1 for association (ethanoic acid dimer in benzene ≈ ½). For dissociation α = (i − 1)/(n − 1).'],

  // ---- Equilibrium ----
  ['che-equilibrium', 0, 'What are the characteristics of a chemical or physical equilibrium?', 'It is dynamic (forward and reverse rates are equal), the observable properties stay constant, it needs a closed system, and it can be reached from either direction.'],
  ['che-equilibrium', 1, 'State Henry’s law.', 'The solubility of a gas in a liquid is proportional to its partial pressure: p = K_H x. A larger K_H means lower solubility, and K_H rises with temperature.'],
  ['che-equilibrium', 2, 'How are K_p and K_c related, and how is Q used?', 'K_p = K_c (RT)^Δn. If Q < K the reaction goes forward, if Q > K it goes backward, and if Q = K it is at equilibrium.'],
  ['che-equilibrium', 3, 'State Le Chatelier’s principle and the effect of a catalyst.', 'A system at equilibrium shifts to oppose any change in concentration, pressure or temperature. Raising pressure favours fewer gas moles; heating favours the endothermic direction. A catalyst changes only the rate, not the position.'],
  ['che-equilibrium', 5, 'What is Ostwald’s dilution law?', 'For a weak electrolyte α = √(K_a/C), so the degree of ionisation increases on dilution.'],
  ['che-equilibrium', 6, 'Compare the Arrhenius, Brønsted–Lowry and Lewis definitions of acids.', 'Arrhenius: gives H⁺ in water. Brønsted–Lowry: proton donor (the conjugate base is what remains). Lewis: electron-pair acceptor.'],
  ['che-equilibrium', 7, 'What are K_w, pH and the relation between pH and pOH?', 'K_w = [H⁺][OH⁻] = 1 × 10⁻¹⁴ at 25 °C; pH = −log[H⁺]; pH + pOH = 14.'],
  ['che-equilibrium', 8, 'State the Henderson–Hasselbalch equation for an acidic buffer.', 'pH = pK_a + log([salt]/[acid]). A buffer resists change in pH when small amounts of acid or base are added.'],
  ['che-equilibrium', 8, 'What is the common ion effect and how does hydrolysis change the pH of a salt solution?', 'Adding an ion common to a weak electrolyte suppresses its ionisation. Salts of strong acid + weak base give acidic solutions, weak acid + strong base give basic ones, and strong + strong are neutral.'],
  ['che-equilibrium', 9, 'Write the solubility product for A_xB_y and the precipitation condition.', 'K_sp = (xs)^x (ys)^y, where s is the molar solubility. A salt precipitates when the ionic product exceeds K_sp.'],

  // ---- Redox Reactions ----
  ['che-redox', 0, 'Define oxidation and reduction in terms of electrons and oxidation number.', 'Oxidation: loss of electrons, increase in oxidation number. Reduction: gain of electrons, decrease in oxidation number.'],
  ['che-redox', 0, 'Name common oxidising and reducing agents.', 'Oxidising: KMnO₄, K₂Cr₂O₇, Cl₂, H₂O₂. Reducing: Zn, H₂S, SO₂, Fe²⁺. H₂O₂ can act as both.'],
  ['che-redox', 0, 'What is a disproportionation reaction? Give an example.', 'One species is simultaneously oxidised and reduced, e.g. 2H₂O₂ → 2H₂O + O₂ and Cl₂ + 2OH⁻ → Cl⁻ + ClO⁻ + H₂O.'],
  ['che-redox', 1, 'State the main rules for assigning oxidation numbers.', 'Free elements: 0. Hydrogen +1 (−1 in metal hydrides). Oxygen −2 (−1 in peroxides, +2 in OF₂). The sum equals the overall charge of the species.'],
  ['che-redox', 1, 'What are the oxidation numbers of Cr in K₂Cr₂O₇, Mn in KMnO₄ and S in H₂SO₄?', 'Cr +6, Mn +7, S +6.'],
  ['che-redox', 1, 'Can an oxidation number be fractional? Give an example.', 'Yes, as an average: Fe in Fe₃O₄ is +8/3, C in C₃O₂ is +4/3, and S in Na₂S₄O₆ is +2.5.'],
  ['che-redox', 2, 'Name the two methods of balancing redox equations.', 'The oxidation number method and the half-reaction (ion–electron) method.'],
  ['che-redox', 2, 'What is the half-reaction of permanganate in acidic solution?', 'MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O (purple to colourless). In neutral or weakly alkaline medium it gives MnO₂.'],
  ['che-redox', 2, 'What is the half-reaction of dichromate in acidic solution?', 'Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O (orange to green).'],
  ['che-redox', 2, 'What are the four types of redox reactions?', 'Combination, decomposition, displacement and disproportionation.'],

  // ---- Electrochemistry ----
  ['che-electrochemistry', 0, 'Define conductivity and molar conductivity.', 'κ = G × (l/A), where l/A is the cell constant (unit S m⁻¹). Λₘ = κ × 1000/M (S cm² mol⁻¹, with M in mol L⁻¹).'],
  ['che-electrochemistry', 0, 'How do conductivity and molar conductivity change on dilution?', 'Conductivity decreases (fewer ions per volume); molar conductivity increases (more ionisation for weak electrolytes, less inter-ionic attraction for strong ones).'],
  ['che-electrochemistry', 1, 'State Kohlrausch’s law and one application.', 'At infinite dilution Λ°ₘ = λ°₊ + λ°₋ (independent migration of ions). It gives Λ°ₘ of weak electrolytes, e.g. ethanoic acid = Λ°(CH₃COONa) + Λ°(HCl) − Λ°(NaCl), and α = Λₘ/Λ°ₘ.'],
  ['che-electrochemistry', 2, 'Which electrode is the anode and which the cathode in a galvanic cell? How is E°cell found?', 'Anode: oxidation, negative. Cathode: reduction, positive. E°cell = E°cathode − E°anode. A salt bridge completes the circuit and keeps the solutions neutral.'],
  ['che-electrochemistry', 2, 'What is the standard hydrogen electrode?', 'Pt | H₂ (1 bar) | H⁺ (1 M), the reference electrode defined as 0.00 V.'],
  ['che-electrochemistry', 2, 'State Faraday’s laws of electrolysis.', 'Mass deposited m = ZIt (proportional to charge passed), and the masses deposited by the same charge are proportional to equivalent weights. 1 faraday = 96500 C mol⁻¹ deposits one gram-equivalent.'],
  ['che-electrochemistry', 3, 'Write the Nernst equation at 298 K.', 'E = E° − (0.059/n) log Q. At equilibrium E = 0 and Q = K.'],
  ['che-electrochemistry', 3, 'How do E°cell, ΔG° and K relate?', 'ΔG° = −nFE°cell and E°cell = (0.059/n) log K at 298 K.'],
  ['che-electrochemistry', 4, 'Describe the dry cell and the lead storage battery.', 'Dry cell: zinc anode, graphite cathode with MnO₂, NH₄Cl/ZnCl₂ paste; not rechargeable. Lead accumulator: Pb anode, PbO₂ cathode, about 38% H₂SO₄; Pb + PbO₂ + 2H₂SO₄ → 2PbSO₄ + 2H₂O on discharge; rechargeable.'],
  ['che-electrochemistry', 4, 'Describe the hydrogen–oxygen fuel cell.', '2H₂ + O₂ → 2H₂O. Hydrogen and oxygen are fed to porous carbon electrodes with a platinum catalyst in an alkaline electrolyte; efficiency is about 70% and the product is water.'],

  // ---- Classification of Elements and Periodicity in Properties ----
  ['che-periodicity', 0, 'State the modern periodic law and the layout of the table.', 'Properties of elements are periodic functions of their atomic numbers (Moseley). There are 18 groups and 7 periods, with 2, 8, 8, 18, 18, 32 and 32 elements in periods 1–7.'],
  ['che-periodicity', 1, 'Which groups make up the s, p, d and f blocks?', 's: groups 1 and 2; p: groups 13–18; d: groups 3–12; f: lanthanoids and actinoids.'],
  ['che-periodicity', 2, 'How does atomic radius vary across a period and down a group?', 'It decreases across a period (increasing effective nuclear charge) and increases down a group (more shells).'],
  ['che-periodicity', 2, 'Compare the size of ions with their parent atoms and explain isoelectronic species.', 'A cation is smaller than its atom and an anion larger. Among isoelectronic species size falls as nuclear charge rises: N³⁻ > O²⁻ > F⁻ > Na⁺ > Mg²⁺ > Al³⁺.'],
  ['che-periodicity', 3, 'How does ionisation enthalpy vary in the periodic table?', 'It increases across a period and decreases down a group. Successive ionisation enthalpies always increase.'],
  ['che-periodicity', 3, 'Name the exceptions in the ionisation enthalpy trend across a period.', 'Be > B, Mg > Al, N > O and P > S, because of the stable filled s subshell and half-filled p subshell.'],
  ['che-periodicity', 3, 'Which element has the most negative electron gain enthalpy?', 'Chlorine (about −349 kJ mol⁻¹), more negative than fluorine because of fluorine’s small size and electron repulsion. Noble gases have positive values.'],
  ['che-periodicity', 4, 'Define electronegativity and its trend.', 'The tendency of an atom to attract the shared electron pair. On the Pauling scale fluorine is highest (4.0); it increases across a period and decreases down a group.'],
  ['che-periodicity', 4, 'What is the diagonal relationship?', 'Similarities between diagonally placed elements of period 2 and 3: Li–Mg, Be–Al and B–Si.'],
  ['che-periodicity', 4, 'How does the nature of oxides change across period 3?', 'From strongly basic (Na₂O) through amphoteric (Al₂O₃) to acidic (SO₃, Cl₂O₇).'],

  // ---- p-Block Elements ----
  ['che-p-block', 0, 'What is the valence shell configuration of groups 13–18 and what are the groups called?', 'ns²np¹ to ns²np⁶ (helium is 1s²): boron (13), carbon (14), nitrogen (15), chalcogens (16), halogens (17) and noble gases (18).'],
  ['che-p-block', 1, 'What is the inert pair effect?', 'Heavier p-block elements prefer the oxidation state two lower than the group valence, because the ns² electrons are reluctant to take part: Tl⁺ is more stable than Tl³⁺ and Pb²⁺ than Pb⁴⁺.'],
  ['che-p-block', 1, 'Compare diamond, graphite and C₆₀.', 'Diamond: sp³, very hard insulator. Graphite: sp², layered, soft and conducts electricity. C₆₀ fullerene: sp², 20 six-membered and 12 five-membered rings.'],
  ['che-p-block', 1, 'Compare white and red phosphorus.', 'White: discrete tetrahedral P₄, waxy, very reactive, glows, stored under water. Red: polymeric chains, stable, non-poisonous.'],
  ['che-p-block', 1, 'How do the hydrides of group 16 vary?', 'Boiling points: H₂O > H₂Te > H₂Se > H₂S (hydrogen bonding in water). Acid strength and reducing power increase down the group; thermal stability decreases.'],
  ['che-p-block', 1, 'How do the halogens and their hydracids vary?', 'Oxidising power: F₂ > Cl₂ > Br₂ > I₂. Acid strength of HX: HF < HCl < HBr < HI, because the bond weakens down the group.'],
  ['che-p-block', 1, 'Give the shapes of XeF₂, XeF₄, XeF₆ and XeO₃.', 'XeF₂ linear; XeF₄ square planar; XeF₆ distorted octahedral; XeO₃ pyramidal. The first noble gas compound was XePtF₆ (Neil Bartlett).'],
  ['che-p-block', 1, 'Name the industrial processes for H₂SO₄, HNO₃ and NH₃ with their catalysts.', 'Contact process (V₂O₅): 2SO₂ + O₂ ⇌ 2SO₃. Ostwald process (Pt–Rh gauze): 4NH₃ + 5O₂ → 4NO + 6H₂O. Haber process (Fe with Mo promoter): N₂ + 3H₂ ⇌ 2NH₃.'],
  ['che-p-block', 2, 'Why is boron’s behaviour anomalous, and what is diborane’s structure?', 'Boron is a small non-metal with no d orbitals (maximum covalency 4) and its compounds are electron deficient. Diborane B₂H₆ has two three-centre two-electron (banana) bonds.'],
  ['che-p-block', 2, 'What makes nitrogen different from the rest of group 15?', 'Small size and high electronegativity: it forms strong pπ–pπ multiple bonds (N≡N, inert), shows hydrogen bonding in NH₃ and has a maximum covalency of 4.'],

  // ---- d- and f-Block Elements ----
  ['che-d-f-block', 0, 'What is the general electronic configuration of d-block elements, and why are Zn, Cd and Hg not typical transition elements?', '(n−1)d¹⁻¹⁰ ns¹⁻². Their d orbitals are completely filled (d¹⁰) in the atom and in common ions, so they do not show typical transition behaviour.'],
  ['che-d-f-block', 1, 'How do melting points and atomic radii vary across the first transition series?', 'Melting points are high because of strong metallic bonding by unpaired d electrons, peaking at the middle, with low values for Zn, Cd and Hg. Radii fall at first and then stay nearly constant, because added d electrons shield the nuclear charge.'],
  ['che-d-f-block', 2, 'Which first-row element shows the widest range of oxidation states?', 'Manganese: +2 to +7. Sc is +3 only and Zn +2 only.'],
  ['che-d-f-block', 3, 'Why are transition metal compounds coloured?', 'Because of d–d transitions: unpaired d electrons absorb visible light. Ions with d⁰ or d¹⁰ configuration (Sc³⁺, Ti⁴⁺, Zn²⁺) are colourless.'],
  ['che-d-f-block', 3, 'How is the magnetic moment calculated, and why are transition metals good catalysts?', 'μ = √(n(n + 2)) BM, where n is the number of unpaired electrons. They are good catalysts because of variable oxidation states and surfaces that can adsorb reactants (Fe in Haber, V₂O₅ in Contact, Ni in hydrogenation).'],
  ['che-d-f-block', 4, 'What are interstitial compounds and alloys of transition metals?', 'Interstitial compounds trap small atoms (H, C, N) in the lattice: they are hard, have high melting points and are chemically inert (e.g. steel, TiC). Alloys are formed because the metals have similar radii, e.g. brass (Cu–Zn) and bronze (Cu–Sn).'],
  ['che-d-f-block', 5, 'How is potassium dichromate prepared?', 'Chromite ore FeCr₂O₄ is fused with Na₂CO₃ in air to give Na₂CrO₄; acidification gives Na₂Cr₂O₇ and KCl then gives K₂Cr₂O₇. Chromate (yellow) and dichromate (orange) interconvert with pH.'],
  ['che-d-f-block', 5, 'How is potassium permanganate prepared and how does it decompose?', 'Pyrolusite MnO₂ is fused with KOH and an oxidant to give green K₂MnO₄, which is oxidised to purple KMnO₄. Heating at 513 K gives K₂MnO₄ + MnO₂ + O₂.'],
  ['che-d-f-block', 6, 'What is lanthanoid contraction and what is its consequence?', 'A steady fall in ionic size from La³⁺ to Lu³⁺ because 4f electrons shield poorly. Because of it Zr and Hf have almost equal radii and very similar properties.'],
  ['che-d-f-block', 7, 'How do actinoids compare with lanthanoids?', 'Actinoids fill 5f orbitals, are all radioactive and show a wider range of oxidation states (+3 to +7), as 5f, 6d and 7s energies are close. Lanthanoids mostly show +3.'],
];

export const CHEMISTRY_FLASHCARDS_1 = buildBatch(ROWS);
