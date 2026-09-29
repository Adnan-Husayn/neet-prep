/**
 * Syllabus (spec Section 6): the NMC NEET (UG) 2024 syllabus, from the
 * Undergraduate Medical Education Board public notice of 06.10.2023.
 *
 * Structure follows the notice: Physics 20 units, Chemistry 20 units (physical,
 * inorganic, organic) and Biology 10 units. NMC lists Biology as one subject;
 * the split into Botany and Zoology below is this app's own (chapters follow
 * the NCERT chapter split). Chapter and topic names paraphrase the notice.
 * Content lives in data files, never in components (spec Section 33).
 *
 * Chapter names must be unique across all subjects: progress, questions and
 * flashcards are matched to chapters by name. Chapter ids, names and units of
 * chapters that already have seed content must not change.
 *
 * Out-of-syllabus marking: chapters/topics removed by the NMC 2024 revision
 * carry `inCurrentSyllabus: false` and are excluded from practice/mock pools,
 * weak-topic detection, recommendations and syllabus progress by default
 * (re-includable via the Study setting "Include out-of-syllabus content").
 * Only items known to be removed are flagged. Where NMC inclusion is
 * uncertain, a `// verify` comment is kept and the item stays in-syllabus
 * rather than being silently dropped.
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
        name: 'Physics and Measurement',
        chapters: [
          {
            id: 'phy-physics-and-measurement',
            name: 'Physics and Measurement',
            inCurrentSyllabus: true,
            topics: [
              T('Units of measurement, SI units, fundamental and derived units'),
              T('Least count and significant figures'),
              T('Errors in measurement'),
              T('Dimensions of physical quantities and dimensional analysis'),
            ],
          },
        ],
      },
      {
        name: 'Kinematics',
        chapters: [
          {
            id: 'phy-kinematics',
            name: 'Kinematics',
            inCurrentSyllabus: true,
            topics: [
              T('Frame of reference and motion in a straight line'),
              T('Speed, velocity and uniformly accelerated motion'),
              T('Scalars and vectors: addition, subtraction, products, resolution'),
              T('Relative velocity'),
              T('Motion in a plane and projectile motion'),
              T('Uniform circular motion'),
            ],
          },
        ],
      },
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
              T('Conservation of linear momentum and equilibrium of concurrent forces'),
            ],
          },
        ],
      },
      {
        name: 'Work, Energy and Power',
        chapters: [
          {
            id: 'phy-work-energy-power',
            name: 'Work, Energy and Power',
            inCurrentSyllabus: true,
            topics: [
              T('Work done by constant and variable forces'),
              T('Kinetic and potential energy; work-energy theorem'),
              T('Power'),
              T('Potential energy of a spring and conservation of mechanical energy'),
              T('Conservative and non-conservative forces'),
              T('Motion in a vertical circle'),
              T('Elastic and inelastic collisions in one and two dimensions'),
            ],
          },
        ],
      },
      {
        name: 'Rotational Motion',
        chapters: [
          {
            id: 'phy-rotational-motion',
            name: 'Rotational Motion',
            inCurrentSyllabus: true,
            topics: [
              T('Centre of mass of two-particle systems and rigid bodies'),
              T('Torque, angular momentum and its conservation'),
              T('Moment of inertia and radius of gyration'),
              T('Parallel and perpendicular axes theorems'),
              T('Equilibrium of rigid bodies'),
              T('Equations of rotational motion and comparison with linear motion'),
            ],
          },
        ],
      },
      {
        name: 'Gravitation',
        chapters: [
          {
            id: 'phy-gravitation',
            name: 'Gravitation',
            inCurrentSyllabus: true,
            topics: [
              T('Universal law of gravitation'),
              T('Acceleration due to gravity: variation with altitude and depth'),
              T("Kepler's laws of planetary motion"),
              T('Gravitational potential energy and potential'),
              T('Escape velocity'),
              T('Satellites: orbital velocity, time period and energy'),
            ],
          },
        ],
      },
      {
        name: 'Properties of Solids and Liquids',
        chapters: [
          {
            id: 'phy-mechanical-properties-solids',
            name: 'Mechanical Properties of Solids',
            inCurrentSyllabus: true,
            topics: [
              T('Elastic behaviour and stress-strain relationship'),
              T("Hooke's law"),
              T("Young's modulus, bulk modulus and modulus of rigidity"),
            ],
          },
          {
            id: 'phy-mechanical-properties-fluids',
            name: 'Mechanical Properties of Fluids',
            inCurrentSyllabus: true,
            topics: [
              T("Pressure due to a fluid column and Pascal's law"),
              T('Effect of gravity on fluid pressure'),
              T("Viscosity, Stokes' law and terminal velocity"),
              T('Streamline and turbulent flow; critical velocity'),
              T("Bernoulli's principle and its applications"),
              T('Surface energy and surface tension'),
              T('Angle of contact, excess pressure, drops, bubbles and capillary rise'),
            ],
          },
          {
            id: 'phy-thermal-properties',
            name: 'Thermal Properties of Matter',
            inCurrentSyllabus: true,
            topics: [
              T('Heat, temperature and thermal expansion'),
              T('Specific heat capacity and calorimetry'),
              T('Change of state and latent heat'),
              T('Heat transfer: conduction, convection and radiation'),
            ],
          },
        ],
      },
      {
        name: 'Thermodynamics',
        chapters: [
          {
            id: 'phy-thermodynamics',
            name: 'Thermodynamics',
            inCurrentSyllabus: true,
            topics: [
              T('Thermal equilibrium and the zeroth law'),
              T('Heat, work and internal energy'),
              T('First law of thermodynamics'),
              T('Isothermal and adiabatic processes'),
              T('Second law: reversible and irreversible processes'),
            ],
          },
        ],
      },
      {
        name: 'Kinetic Theory of Gases',
        chapters: [
          {
            id: 'phy-kinetic-theory',
            name: 'Kinetic Theory of Gases',
            inCurrentSyllabus: true,
            topics: [
              T('Equation of state of a perfect gas'),
              T('Work done on compressing a gas'),
              T('Assumptions of kinetic theory and the concept of pressure'),
              T('Kinetic interpretation of temperature; RMS speed'),
              T('Degrees of freedom and the law of equipartition of energy'),
              T('Specific heat capacities of gases'),
              T("Mean free path and Avogadro's number"),
            ],
          },
        ],
      },
      {
        name: 'Oscillations and Waves',
        chapters: [
          {
            id: 'phy-oscillations',
            name: 'Oscillations',
            inCurrentSyllabus: true,
            topics: [
              T('Periodic motion: time period, frequency, displacement'),
              T('Simple harmonic motion, its equation and phase'),
              T('Oscillations of a spring: restoring force and force constant'),
              T('Energy in simple harmonic motion'),
              T('Simple pendulum'),
            ],
          },
          {
            id: 'phy-waves',
            name: 'Waves',
            inCurrentSyllabus: true,
            topics: [
              T('Longitudinal and transverse waves'),
              T('Speed and displacement relation of a progressive wave'),
              T('Superposition and reflection of waves'),
              T('Standing waves in strings and organ pipes'),
              T('Beats'),
            ],
          },
        ],
      },
      {
        name: 'Electrostatics',
        chapters: [
          {
            id: 'phy-electric-charges-fields',
            name: 'Electric Charges and Fields',
            inCurrentSyllabus: true,
            topics: [
              T('Electric charges and conservation of charge'),
              T("Coulomb's law and the superposition principle"),
              T('Continuous charge distribution'),
              T('Electric field and field lines'),
              T('Electric dipole and torque on a dipole'),
              T("Electric flux and Gauss's law with applications"),
            ],
          },
          {
            id: 'phy-potential-capacitance',
            name: 'Electrostatic Potential and Capacitance',
            inCurrentSyllabus: true,
            topics: [
              T('Electric potential and potential difference'),
              T('Equipotential surfaces'),
              T('Potential energy of charges and of an electric dipole'),
              T('Conductors and insulators'),
              T('Dielectrics and electric polarisation'),
              T('Capacitors and their combinations'),
              T('Parallel plate capacitor and energy stored in a capacitor'),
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
              T('Electrical energy and power'),
              T('Series and parallel combinations of resistors and cells'),
              T('Internal resistance, potential difference and emf of a cell'),
              T('Meter bridge'),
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
        name: 'Magnetic Effects of Current and Magnetism',
        chapters: [
          {
            id: 'phy-moving-charges-magnetism',
            name: 'Moving Charges and Magnetism',
            inCurrentSyllabus: true,
            topics: [
              T('Biot-Savart law and a current-carrying circular loop'),
              T("Ampere's law: straight wire and solenoid"),
              T('Force on a moving charge in magnetic and electric fields'),
              T('Force on a current-carrying conductor and between parallel currents'),
              T('Torque on a current loop; moving coil galvanometer'),
            ],
          },
          {
            id: 'phy-magnetism-matter',
            name: 'Magnetism and Matter',
            inCurrentSyllabus: true,
            topics: [
              T('Current loop as a magnetic dipole'),
              T('Bar magnet as an equivalent solenoid and magnetic field lines'),
              T('Field of a bar magnet along its axis and perpendicular to it'),
              T('Torque on a magnetic dipole in a uniform field'),
              T('Para-, dia- and ferromagnetic substances'),
              T('Effect of temperature on magnetic properties'),
            ],
          },
        ],
      },
      {
        name: 'Electromagnetic Induction and Alternating Currents',
        chapters: [
          {
            id: 'phy-electromagnetic-induction',
            name: 'Electromagnetic Induction',
            inCurrentSyllabus: true,
            topics: [
              T("Faraday's law and Lenz's law"),
              T('Induced emf and current'),
              T('Eddy currents'),
              T('Self and mutual inductance'),
            ],
          },
          {
            id: 'phy-alternating-current',
            name: 'Alternating Current',
            inCurrentSyllabus: true,
            topics: [
              T('Peak and RMS values of alternating current and voltage'),
              T('Reactance and impedance'),
              T('LCR series circuit and resonance'),
              T('Power in AC circuits and wattless current'),
              T('AC generator and transformer'),
            ],
          },
        ],
      },
      {
        name: 'Electromagnetic Waves',
        chapters: [
          {
            id: 'phy-em-waves',
            name: 'Electromagnetic Waves',
            inCurrentSyllabus: true,
            topics: [
              T('Displacement current'),
              T('Characteristics and transverse nature of electromagnetic waves'),
              T('Electromagnetic spectrum'),
              T('Applications of electromagnetic waves'),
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
          {
            id: 'phy-wave-optics',
            name: 'Wave Optics',
            inCurrentSyllabus: true,
            topics: [
              T("Wavefront and Huygens' principle"),
              T("Laws of reflection and refraction using Huygens' principle"),
              T("Interference and Young's double-slit experiment"),
              T('Coherent sources and fringe width'),
              T('Diffraction due to a single slit'),
              T("Polarisation and Brewster's law"),
            ],
          },
        ],
      },
      {
        name: 'Dual Nature of Matter and Radiation',
        chapters: [
          {
            id: 'phy-dual-nature',
            name: 'Dual Nature of Matter and Radiation',
            inCurrentSyllabus: true,
            topics: [
              T('Dual nature of radiation'),
              T("Photoelectric effect; Hertz and Lenard's observations"),
              T("Einstein's photoelectric equation and the particle nature of light"),
              T('Matter waves and the de Broglie relation'),
            ],
          },
        ],
      },
      {
        name: 'Atoms and Nuclei',
        chapters: [
          {
            id: 'phy-atoms',
            name: 'Atoms',
            inCurrentSyllabus: true,
            topics: [
              T("Alpha-particle scattering and Rutherford's model"),
              T('Bohr model and energy levels'),
              T('Hydrogen spectrum'),
            ],
          },
          {
            id: 'phy-nuclei',
            name: 'Nuclei',
            inCurrentSyllabus: true,
            topics: [
              T('Composition and size of the nucleus'),
              T('Atomic masses and the mass-energy relation'),
              T('Mass defect and binding energy per nucleon'),
              T('Nuclear fission and fusion'),
            ],
          },
        ],
      },
      {
        name: 'Electronic Devices',
        chapters: [
          {
            id: 'phy-electronic-devices',
            name: 'Electronic Devices',
            inCurrentSyllabus: true,
            topics: [
              T('Semiconductors'),
              T('Semiconductor diode: I-V characteristics in forward and reverse bias'),
              T('Diode as a rectifier'),
              T('LED, photodiode, solar cell and Zener diode'),
              T('Zener diode as a voltage regulator'),
              T('Logic gates (OR, AND, NOT, NAND, NOR)'),
            ],
          },
        ],
      },
      {
        name: 'Experimental Skills',
        chapters: [
          {
            id: 'phy-experimental-skills',
            name: 'Experimental Skills',
            inCurrentSyllabus: true,
            topics: [
              T('Vernier calipers and screw gauge'),
              T('Simple pendulum and metre scale (principle of moments)'),
              T("Young's modulus and surface tension of water"),
              T('Viscosity by terminal velocity'),
              T('Speed of sound using a resonance tube'),
              T('Specific heat capacity by the method of mixtures'),
              T("Resistivity using a metre bridge and resistance using Ohm's law"),
              T('Galvanometer resistance and figure of merit'),
              T('Focal length of mirrors and a convex lens (parallax method)'),
              T('Angle of deviation for a prism and refractive index of a glass slab'),
              T('Diode and Zener diode characteristics; identifying components'),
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
        name: 'Some Basic Concepts in Chemistry',
        chapters: [
          {
            id: 'che-basic-concepts',
            name: 'Some Basic Concepts in Chemistry',
            inCurrentSyllabus: true,
            topics: [
              T("Matter and its nature; Dalton's atomic theory"),
              T('Atoms, molecules, elements and compounds'),
              T('Laws of chemical combination'),
              T('Atomic and molecular masses, mole concept and molar mass'),
              T('Percentage composition, empirical and molecular formulae'),
              T('Chemical equations and stoichiometry'),
            ],
          },
        ],
      },
      {
        name: 'Atomic Structure',
        chapters: [
          {
            id: 'che-atomic-structure',
            name: 'Atomic Structure',
            inCurrentSyllabus: true,
            topics: [
              T('Electromagnetic radiation and the photoelectric effect'),
              T('Hydrogen spectrum and the Bohr model'),
              T('Dual nature of matter, de Broglie relation and the uncertainty principle'),
              T('Quantum mechanical model and atomic orbitals'),
              T('Quantum numbers and shapes of s, p and d orbitals'),
              T("Electron spin; Aufbau principle, Pauli's exclusion principle and Hund's rule"),
              T('Electronic configuration; stability of half-filled and filled orbitals'),
            ],
          },
        ],
      },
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
              T("Electronegativity, Fajan's rule and dipole moment"),
              T('Valence bond theory and resonance'),
            ],
          },
        ],
      },
      {
        name: 'Chemical Thermodynamics',
        chapters: [
          {
            id: 'che-thermodynamics',
            name: 'Chemical Thermodynamics',
            inCurrentSyllabus: true,
            topics: [
              T('System and surroundings, extensive and intensive properties, state functions'),
              T('First law: work, heat, internal energy and enthalpy'),
              T("Heat capacity and Hess's law of constant heat summation"),
              T('Enthalpies of bond dissociation, combustion, formation and other processes'),
              T('Second law: spontaneity and entropy'),
              T('Gibbs energy change and the equilibrium constant'),
            ],
          },
        ],
      },
      {
        name: 'Solutions',
        chapters: [
          {
            id: 'che-solutions',
            name: 'Solutions',
            inCurrentSyllabus: true,
            topics: [
              T('Methods of expressing concentration'),
              T("Vapour pressure and Raoult's law"),
              T('Ideal and non-ideal solutions'),
              T('Colligative properties of dilute solutions'),
              T('Molecular mass from colligative properties'),
              T("Abnormal molar mass and van't Hoff factor"),
            ],
          },
        ],
      },
      {
        name: 'Equilibrium',
        chapters: [
          {
            id: 'che-equilibrium',
            name: 'Equilibrium',
            inCurrentSyllabus: true,
            topics: [
              T('Dynamic equilibrium and equilibria in physical processes'),
              T("Henry's law"),
              T('Law of chemical equilibrium; Kp and Kc'),
              T("Factors affecting equilibrium; Le Chatelier's principle"),
              T('Significance of ΔG and ΔG° in chemical equilibrium'),
              T('Strong and weak electrolytes and ionisation'),
              T('Acid-base concepts: Arrhenius, Brønsted-Lowry and Lewis'),
              T('Ionisation of water and the pH scale'),
              T('Common ion effect, hydrolysis of salts and buffer solutions'),
              T('Solubility product of sparingly soluble salts'),
            ],
          },
        ],
      },
      {
        name: 'Redox Reactions and Electrochemistry',
        chapters: [
          {
            id: 'che-redox',
            name: 'Redox Reactions',
            inCurrentSyllabus: true,
            topics: [
              T('Electronic concepts of oxidation and reduction'),
              T('Oxidation number and rules for assigning it'),
              T('Balancing redox reactions'),
            ],
          },
          {
            id: 'che-electrochemistry',
            name: 'Electrochemistry',
            inCurrentSyllabus: true,
            topics: [
              T('Electrolytic and metallic conduction; molar conductivity'),
              T("Kohlrausch's law and its applications"),
              T('Electrolytic and galvanic cells; electrode potentials'),
              T('Nernst equation, emf of a cell and Gibbs energy change'),
              T('Dry cell, lead accumulator and fuel cells'),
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
              T('Factors affecting the rate of reaction'),
              T('Collision theory of bimolecular gaseous reactions'),
            ],
          },
        ],
      },
      {
        name: 'Classification of Elements and Periodicity in Properties',
        chapters: [
          {
            id: 'che-periodicity',
            name: 'Classification of Elements and Periodicity in Properties',
            inCurrentSyllabus: true,
            topics: [
              T('Modern periodic law and the periodic table'),
              T('s, p, d and f block elements'),
              T('Periodic trends: atomic and ionic radii'),
              T('Ionisation enthalpy and electron gain enthalpy'),
              T('Valence, oxidation states and chemical reactivity'),
            ],
          },
        ],
      },
      {
        name: 'p-Block Elements',
        chapters: [
          {
            id: 'che-p-block',
            name: 'p-Block Elements',
            inCurrentSyllabus: true,
            topics: [
              T('Groups 13 to 18: general introduction'),
              T('Electronic configuration and general trends across periods and down groups'),
              T('Unique behaviour of the first element in each group'),
            ],
          },
        ],
      },
      {
        name: 'd- and f-Block Elements',
        chapters: [
          {
            id: 'che-d-f-block',
            name: 'd- and f-Block Elements',
            inCurrentSyllabus: true,
            topics: [
              T('Transition elements: general introduction and electronic configuration'),
              T('Occurrence, characteristics and general trends of first-row elements'),
              T('Physical properties, ionisation enthalpy, oxidation states and atomic radii'),
              T('Colour, catalytic behaviour and magnetic properties'),
              T('Complex formation, interstitial compounds and alloy formation'),
              T('Preparation, properties and uses of K2Cr2O7 and KMnO4'),
              T('Lanthanoids: electronic configuration, oxidation states and lanthanoid contraction'),
              T('Actinoids: electronic configuration and oxidation states'),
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
              T("Werner's theory, ligands, coordination number, denticity and chelation"),
            ],
          },
        ],
      },
      {
        name: 'Purification and Characterisation of Organic Compounds',
        chapters: [
          {
            id: 'che-purification',
            name: 'Purification and Characterisation of Organic Compounds',
            inCurrentSyllabus: true,
            topics: [
              T('Purification: crystallisation, sublimation and distillation'),
              T('Differential extraction and chromatography'),
              T('Qualitative analysis: detection of nitrogen, sulphur, phosphorus and halogens'),
              T('Quantitative analysis: estimation of carbon, hydrogen, nitrogen, halogens, sulphur and phosphorus'),
              T('Empirical and molecular formula calculations'),
            ],
          },
        ],
      },
      {
        name: 'Some Basic Principles of Organic Chemistry',
        chapters: [
          {
            id: 'che-organic-principles',
            name: 'Some Basic Principles of Organic Chemistry',
            inCurrentSyllabus: true,
            topics: [
              T('Tetravalency of carbon and shapes of simple molecules'),
              T('Hybridisation (s and p)'),
              T('Classification by functional groups; homologous series'),
              T('Isomerism: structural and stereoisomerism'),
              T('Nomenclature (trivial and IUPAC)'),
              T('Covalent bond fission: free radicals, carbocations and carbanions'),
              T('Electrophiles and nucleophiles'),
              T('Electronic displacement: inductive, electromeric, resonance and hyperconjugation'),
              T('Types of organic reactions'),
            ],
          },
        ],
      },
      {
        name: 'Hydrocarbons',
        chapters: [
          {
            id: 'che-hydrocarbons',
            name: 'Hydrocarbons',
            inCurrentSyllabus: true,
            topics: [
              T('Classification, isomerism and IUPAC nomenclature'),
              T('Alkanes: conformations of ethane and halogenation mechanism'),
              T('Alkenes: geometrical isomerism and electrophilic addition'),
              T("Markovnikov's rule, peroxide effect, ozonolysis and polymerisation"),
              T('Alkynes: acidic character and addition reactions'),
              T('Aromatic hydrocarbons: benzene, structure and aromaticity'),
              T('Electrophilic substitution: halogenation, nitration and Friedel-Crafts reactions'),
              T('Directive influence of functional groups in mono-substituted benzene'),
            ],
          },
        ],
      },
      {
        name: 'Organic Compounds Containing Halogens',
        chapters: [
          {
            id: 'che-halogen-compounds',
            name: 'Organic Compounds Containing Halogens',
            inCurrentSyllabus: true,
            topics: [
              T('Methods of preparation, properties and reactions'),
              T('Nature of the C-X bond'),
              T('Mechanisms of substitution reactions'),
              T('Uses and environmental effects of chloroform, iodoform, freons and DDT'),
            ],
          },
        ],
      },
      {
        name: 'Organic Compounds Containing Oxygen',
        chapters: [
          {
            id: 'che-alcohols-phenols-ethers',
            name: 'Alcohols, Phenols and Ethers',
            inCurrentSyllabus: true,
            topics: [
              T('Identification of primary, secondary and tertiary alcohols'),
              T('Mechanism of dehydration'),
              T('Phenols: acidic nature and electrophilic substitution'),
              T('Reimer-Tiemann reaction'),
              T('Ethers: structure'),
            ],
          },
          {
            id: 'che-aldehydes-ketones',
            name: 'Aldehydes and Ketones',
            inCurrentSyllabus: true,
            topics: [
              T('Nature of the carbonyl group and nucleophilic addition'),
              T('Relative reactivities of aldehydes and ketones'),
              T('Addition of HCN, NH3 and derivatives; Grignard reagent'),
              T('Oxidation and reduction (Wolff-Kishner and Clemmensen)'),
              T('Acidity of α-hydrogen and aldol condensation'),
              T('Cannizzaro and haloform reactions'),
              T('Chemical tests to distinguish aldehydes and ketones'),
            ],
          },
          {
            id: 'che-carboxylic-acids',
            name: 'Carboxylic Acids',
            inCurrentSyllabus: true,
            topics: [
              T('Acidic strength and the factors affecting it'),
              T('Methods of preparation, properties, reactions and uses'),
            ],
          },
        ],
      },
      {
        name: 'Organic Compounds Containing Nitrogen',
        chapters: [
          {
            id: 'che-nitrogen-compounds',
            name: 'Organic Compounds Containing Nitrogen',
            inCurrentSyllabus: true,
            topics: [
              T('Amines: nomenclature, classification and structure'),
              T('Basic character of amines'),
              T('Identification of primary, secondary and tertiary amines'),
              T('Diazonium salts: importance in synthetic organic chemistry'),
            ],
          },
        ],
      },
      {
        name: 'Biomolecules',
        chapters: [
          {
            id: 'che-biomolecules',
            name: 'Biomolecules',
            inCurrentSyllabus: true,
            topics: [
              T('Carbohydrates: classification, glucose, fructose and disaccharides'),
              T('Amino acids, peptide bond and polypeptides'),
              T('Proteins: structure levels and denaturation'),
              T('Enzymes'),
              T('Vitamins: classification and functions'),
              T('Nucleic acids: constitution and functions of DNA and RNA'),
              T('Hormones (general introduction)'),
            ],
          },
        ],
      },
      {
        name: 'Principles Related to Practical Chemistry',
        chapters: [
          {
            id: 'che-practical-chemistry',
            name: 'Principles Related to Practical Chemistry',
            inCurrentSyllabus: true,
            topics: [
              T('Detection of extra elements (nitrogen, sulphur, halogens)'),
              T('Detection of functional groups in organic compounds'),
              T("Preparation of Mohr's salt, potash alum, acetanilide, p-nitroacetanilide, aniline yellow and iodoform"),
              T('Titrimetric exercises: acids, bases and indicators'),
              T("Oxalic acid vs KMnO4 and Mohr's salt vs KMnO4"),
              T('Qualitative salt analysis: cations and anions'),
              T('Enthalpy of solution and of neutralisation'),
              T('Lyophilic and lyophobic sols'),
              T('Kinetics of the reaction of iodide ions with hydrogen peroxide'),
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
        name: 'Diversity in Living World',
        chapters: [
          {
            id: 'bot-living-world',
            name: 'The Living World',
            inCurrentSyllabus: true,
            topics: [
              T('What is living?'),
              T('Biodiversity'),
              T('Need for classification; taxonomy and systematics'),
              T('Concept of species and taxonomic hierarchy'),
              T('Binomial nomenclature'),
            ],
          },
          {
            id: 'bot-biological-classification',
            name: 'Biological Classification',
            inCurrentSyllabus: true,
            topics: [
              T('Five kingdom classification'),
              T('Monera, Protista and Fungi: salient features and major groups'),
              T('Lichens'),
              T('Viruses and viroids'),
            ],
          },
          {
            id: 'bot-plant-kingdom',
            name: 'Plant Kingdom',
            inCurrentSyllabus: true,
            topics: [
              T('Salient features and classification of plants into major groups'),
              T('Algae'),
              T('Bryophytes'),
              T('Pteridophytes'),
              T('Gymnosperms'),
            ],
          },
        ],
      },
      {
        name: 'Structural Organisation in Animals and Plants',
        chapters: [
          {
            id: 'bot-morphology',
            name: 'Morphology of Flowering Plants',
            inCurrentSyllabus: true,
            topics: [
              T('Root, stem and leaf: morphology and modifications'),
              T('Inflorescence: cymose and racemose'),
              T('Flower'),
              T('Fruit and seed'),
              T('Families: Malvaceae, Cruciferae, Leguminosae, Compositae and Gramineae'),
            ],
          },
          {
            id: 'bot-anatomy',
            name: 'Anatomy of Flowering Plants',
            inCurrentSyllabus: true,
            topics: [
              T('Plant tissues'),
              T('Anatomy and functions of root, stem and leaf'),
            ],
          },
        ],
      },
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
              T('Cell envelope, cell membrane and cell wall'),
              T('Endomembrane system and cytoskeleton'),
              T('Nucleus: nuclear membrane, chromatin and nucleolus'),
              T('Cell cycle and its significance'),
            ],
          },
          {
            id: 'bot-biomolecules-enzymes',
            name: 'Biomolecules and Enzymes',
            inCurrentSyllabus: true,
            topics: [
              T('Chemical constituents of living cells'),
              T('Structure and function of proteins, carbohydrates, lipids and nucleic acids'),
              T('Enzymes: types, properties and mechanism of action'),
              T('Classification and nomenclature of enzymes'),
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
              // Listed in the NMC NEET (UG) 2024 syllabus, Unit 4: "photorespiration, C3 and C4
              // pathways". This settles the earlier // verify: it stays in-syllabus.
              T('Photorespiration'),
            ],
          },
          {
            id: 'bot-respiration',
            name: 'Respiration in Plants',
            inCurrentSyllabus: true,
            topics: [
              T('Exchange of gases'),
              T('Glycolysis and fermentation (anaerobic)'),
              T('TCA cycle and electron transport system (aerobic)'),
              T('Energy relations: number of ATP molecules generated'),
              T('Amphibolic pathways'),
              T('Respiratory quotient'),
            ],
          },
          {
            id: 'bot-plant-growth',
            name: 'Plant Growth and Development',
            inCurrentSyllabus: true,
            topics: [
              T('Seed germination and phases of plant growth'),
              T('Growth rate and conditions of growth'),
              T('Differentiation, dedifferentiation and redifferentiation'),
              T('Sequence of developmental process in a plant cell'),
              T('Growth regulators: auxin, gibberellin, cytokinin, ethylene and ABA'),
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
              T('Outbreeding devices and pollen-pistil interaction'),
              T('Special modes: apomixis, parthenocarpy and polyembryony'),
            ],
          },
        ],
      },
      {
        name: 'Biology and Human Welfare',
        chapters: [
          {
            id: 'bot-microbes',
            name: 'Microbes in Human Welfare',
            inCurrentSyllabus: true,
            topics: [
              T('Microbes in household food processing'),
              T('Industrial production'),
              T('Sewage treatment'),
              T('Energy generation'),
              T('Biocontrol agents and biofertilisers'),
            ],
          },
        ],
      },
      {
        name: 'Biotechnology and Its Applications',
        chapters: [
          {
            id: 'bot-biotech-principles',
            name: 'Biotechnology: Principles and Processes',
            inCurrentSyllabus: true,
            topics: [
              T('Principles of biotechnology'),
              T('Genetic engineering (recombinant DNA technology)'),
            ],
          },
          {
            id: 'bot-biotech-applications',
            name: 'Biotechnology and Its Applications',
            inCurrentSyllabus: true,
            topics: [
              T('Human insulin and vaccine production'),
              T('Gene therapy'),
              T('Genetically modified organisms: Bt crops'),
              T('Transgenic animals'),
              T('Biosafety issues: biopiracy and patents'),
            ],
          },
        ],
      },
      {
        name: 'Ecology and Environment',
        chapters: [
          {
            id: 'bot-organisms-populations',
            name: 'Organisms and Populations',
            inCurrentSyllabus: true,
            topics: [
              T('Organisms and environment'),
              T('Population interactions: mutualism, competition, predation and parasitism'),
              T('Population attributes: growth, birth rate, death rate and age distribution'),
            ],
          },
          {
            id: 'bot-ecosystem',
            name: 'Ecosystem',
            inCurrentSyllabus: true,
            topics: [
              T('Ecosystem patterns and components'),
              T('Productivity and decomposition'),
              T('Energy flow'),
              T('Ecological pyramids of number, biomass and energy'),
            ],
          },
          {
            id: 'bot-biodiversity',
            name: 'Biodiversity and Conservation',
            inCurrentSyllabus: true,
            topics: [
              T('Concept and patterns of biodiversity'),
              T('Importance and loss of biodiversity'),
              T('Conservation: hotspots, endangered organisms and extinction'),
              T('Red Data Book, biosphere reserves, national parks, sanctuaries and sacred groves'),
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
        name: 'Diversity in Living World',
        chapters: [
          {
            id: 'zoo-animal-kingdom',
            name: 'Animal Kingdom',
            inCurrentSyllabus: true,
            topics: [
              T('Salient features of animals and basis of classification'),
              T('Non-chordates up to phylum level'),
              T('Chordates up to class level'),
            ],
          },
        ],
      },
      {
        name: 'Structural Organisation in Animals and Plants',
        chapters: [
          {
            id: 'zoo-animal-tissues',
            name: 'Structural Organisation in Animals',
            inCurrentSyllabus: true,
            topics: [
              T('Animal tissues'),
              // verify: the NMC text reads "systems (digestive, circulatory, respiratory, nervous and
              // reproductive) of an insect (Frog) (Brief account only)". The organism named is
              // ambiguous (insect vs frog); kept in-syllabus rather than guessing.
              T('Morphology and anatomy of a frog (brief account)'),
              T('Digestive, circulatory and respiratory systems (brief account)'),
              T('Nervous and reproductive systems (brief account)'),
            ],
          },
        ],
      },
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
          {
            id: 'zoo-breathing',
            name: 'Breathing and Exchange of Gases',
            inCurrentSyllabus: true,
            topics: [
              T('Respiratory organs in animals'),
              T('Human respiratory system'),
              T('Mechanism of breathing and its regulation'),
              T('Exchange and transport of gases'),
              T('Respiratory volumes'),
              T('Disorders: asthma, emphysema and occupational respiratory disorders'),
            ],
          },
          {
            id: 'zoo-circulation',
            name: 'Body Fluids and Circulation',
            inCurrentSyllabus: true,
            topics: [
              T('Composition of blood, blood groups and coagulation'),
              T('Composition and function of lymph'),
              T('Human circulatory system: heart and blood vessels'),
              T('Cardiac cycle, cardiac output and ECG'),
              T('Double circulation and regulation of cardiac activity'),
              T('Disorders: hypertension, coronary artery disease, angina pectoris and heart failure'),
            ],
          },
          {
            id: 'zoo-excretion',
            name: 'Excretory Products and Their Elimination',
            inCurrentSyllabus: true,
            topics: [
              T('Modes of excretion: ammonotelism, ureotelism and uricotelism'),
              T('Human excretory system'),
              T('Urine formation and osmoregulation'),
              T('Regulation of kidney function: renin-angiotensin, ANF and ADH'),
              T('Diabetes insipidus and the role of other organs in excretion'),
              T('Disorders: uraemia, renal failure, renal calculi and nephritis'),
              T('Dialysis and artificial kidney'),
            ],
          },
          {
            id: 'zoo-locomotion',
            name: 'Locomotion and Movement',
            inCurrentSyllabus: true,
            topics: [
              T('Types of movement: ciliary, flagellar and muscular'),
              T('Skeletal muscle and muscle contraction'),
              T('Skeletal system and its functions'),
              T('Joints'),
              T('Disorders: myasthenia gravis, tetany, muscular dystrophy, arthritis, osteoporosis and gout'),
            ],
          },
          {
            id: 'zoo-neural-control',
            name: 'Neural Control and Coordination',
            inCurrentSyllabus: true,
            topics: [
              T('Neuron and nerves'),
              T('Human nervous system: central, peripheral and visceral'),
              T('Generation and conduction of nerve impulse'),
            ],
          },
          {
            id: 'zoo-chemical-coordination',
            name: 'Chemical Coordination and Integration',
            inCurrentSyllabus: true,
            topics: [
              T('Endocrine glands and hormones'),
              T('Human endocrine system: hypothalamus, pituitary, pineal, thyroid, parathyroid, adrenal, pancreas and gonads'),
              T('Mechanism of hormone action'),
              T('Hormones as messengers and regulators'),
              T('Hypo- and hyperactivity and related disorders'),
            ],
          },
          {
            id: 'zoo-human-reproduction',
            // Sits in the "Human Physiology" unit for backward compatibility with the seeded
            // question bank (NMC lists Human Reproduction under Unit 6, Reproduction).
            name: 'Human Reproduction',
            inCurrentSyllabus: true,
            topics: [
              T('Male and female reproductive systems'),
              T('Gametogenesis: spermatogenesis and oogenesis'),
              T('Menstrual cycle'),
              T('Fertilisation, pregnancy and parturition'),
              T('Microscopic anatomy of testis and ovary'),
              T('Embryo development up to blastocyst, implantation and placenta formation'),
              T('Lactation'),
            ],
          },
        ],
      },
      {
        name: 'Reproduction',
        chapters: [
          {
            id: 'zoo-reproductive-health',
            name: 'Reproductive Health',
            inCurrentSyllabus: true,
            topics: [
              T('Need for reproductive health and prevention of STDs'),
              T('Birth control: need, methods and contraception'),
              T('Medical termination of pregnancy (MTP)'),
              T('Amniocentesis'),
              T('Infertility and assisted reproductive technologies (IVF, ZIFT, GIFT)'),
            ],
          },
        ],
      },
      {
        name: 'Genetics and Evolution',
        chapters: [
          {
            id: 'zoo-inheritance',
            name: 'Principles of Inheritance and Variation',
            inCurrentSyllabus: true,
            topics: [
              T('Mendelian inheritance'),
              T('Deviations from Mendelism: incomplete dominance and co-dominance'),
              T('Multiple alleles, inheritance of blood groups and pleiotropy'),
              T('Polygenic inheritance (elementary idea)'),
              T('Chromosome theory of inheritance; chromosomes and genes'),
              T('Sex determination in humans, birds and honey bee'),
              T('Linkage and crossing over'),
              T('Sex-linked inheritance: haemophilia and colour blindness'),
              T('Mendelian disorders: thalassemia'),
              T("Chromosomal disorders: Down's, Turner's and Klinefelter's syndromes"),
            ],
          },
          {
            id: 'zoo-molecular-basis',
            name: 'Molecular Basis of Inheritance',
            inCurrentSyllabus: true,
            topics: [
              T('Search for genetic material; DNA as genetic material'),
              T('Structure of DNA and RNA; DNA packaging'),
              T('DNA replication'),
              T('Central dogma: transcription, genetic code and translation'),
              T('Gene expression and regulation: lac operon'),
              T('Genome and the Human Genome Project'),
              T('DNA fingerprinting'),
            ],
          },
          {
            id: 'zoo-evolution',
            name: 'Evolution',
            inCurrentSyllabus: true,
            topics: [
              T('Theories of origin of life'),
              T('Evidences of evolution'),
              T('Darwinism and natural selection'),
              T('Human evolution'),
              T('Mechanisms of evolution: mutation, recombination, gene flow and genetic drift'),
              T("Hardy-Weinberg's principle"),
              T('Adaptive radiation'),
            ],
          },
        ],
      },
      {
        name: 'Biology and Human Welfare',
        chapters: [
          {
            id: 'zoo-health-disease',
            name: 'Human Health and Disease',
            inCurrentSyllabus: true,
            topics: [
              T('Health and disease; pathogens'),
              T('Parasites causing human diseases: malaria, filariasis, ascariasis, typhoid, pneumonia, common cold, amoebiasis, ringworm, dengue, chikungunya'),
              T('Basic concepts of immunology and vaccines'),
              T('Cancer'),
              T('HIV and AIDS'),
              T('Adolescence, drug, alcohol and tobacco abuse'),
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
