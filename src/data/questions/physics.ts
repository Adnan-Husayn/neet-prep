/**
 * Seed practice questions — Physics (spec Sections 33–34).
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

const SUBJECT: Subject = 'physics';

const ROWS: Row[] = [
  // ---- Laws of Motion (15) ----
  [
    'phy-lom-01', 'Laws of Motion', 'Laws of Motion', "Newton's laws of motion", 'easy',
    "Newton's first law of motion is also known as the law of",
    ['Inertia', 'Momentum', 'Energy', 'Action and reaction'], 0,
    'A body resists any change in its state of rest or uniform motion. This inherent property is called inertia.',
    "Newton's first law",
  ],
  [
    'phy-lom-02', 'Laws of Motion', 'Laws of Motion', "Newton's laws of motion", 'easy',
    'A force of 10 N acts on a body of mass 2 kg. The acceleration produced is',
    ['2 m/s²', '5 m/s²', '10 m/s²', '20 m/s²'], 1,
    'From F = ma, a = F/m = 10/2 = 5 m/s².',
    "Newton's second law",
  ],
  [
    'phy-lom-03', 'Laws of Motion', 'Laws of Motion', 'Friction: static and kinetic', 'easy',
    'A 4 kg block rests on a horizontal surface with μs = 0.5. A horizontal force of 15 N is applied. The frictional force acting is (g = 10 m/s²)',
    ['15 N', '20 N', '5 N', 'Zero'], 0,
    'Maximum static friction is μs·N = 0.5 × 40 = 20 N. Since the applied 15 N is less than this, static friction exactly balances it: 15 N.',
    'Static friction adjusts to the applied force',
  ],
  [
    'phy-lom-04', 'Laws of Motion', 'Laws of Motion', 'Friction: static and kinetic', 'medium',
    'The kinetic friction between two surfaces in contact',
    ['Increases with the area of contact', 'Is independent of the area of contact', 'Increases with sliding speed', 'Is always greater than limiting static friction'], 1,
    'Kinetic friction fk = μk·N depends on the normal reaction and the nature of surfaces, not on the contact area (for ordinary surfaces).',
    'Laws of kinetic friction',
  ],
  [
    'phy-lom-05', 'Laws of Motion', 'Laws of Motion', "Newton's laws of motion", 'easy',
    'A rocket moves forward in space on the principle of',
    ["Newton's first law", "Newton's second law", "Newton's third law", 'Conservation of energy'], 2,
    'The rocket expels gas backward (action) and the gas pushes the rocket forward (reaction).',
    "Newton's third law",
  ],
  [
    'phy-lom-06', 'Laws of Motion', 'Laws of Motion', 'Dynamics of circular motion', 'medium',
    'A car of mass 1000 kg takes a flat circular turn of radius 50 m at 15 m/s. The centripetal force required is',
    ['1500 N', '3000 N', '4500 N', '7500 N'], 2,
    'F = mv²/r = 1000 × 225 / 50 = 4500 N, provided by friction between tyres and road.',
    'Centripetal force',
  ],
  [
    'phy-lom-07', 'Laws of Motion', 'Laws of Motion', 'Impulse and momentum', 'medium',
    'A ball of mass 0.5 kg moving at 20 m/s is brought to rest in 0.1 s. The average force exerted on the ball is',
    ['50 N', '100 N', '200 N', '10 N'], 1,
    'Impulse = change in momentum = 0.5 × 20 = 10 N·s. Average force = impulse/time = 10/0.1 = 100 N.',
    'Impulse–momentum theorem',
  ],
  [
    'phy-lom-08', 'Laws of Motion', 'Laws of Motion', 'Impulse and momentum', 'medium',
    'A gun of mass 5 kg fires a bullet of mass 50 g with a velocity of 400 m/s. The recoil velocity of the gun is',
    ['2 m/s', '4 m/s', '8 m/s', '0.4 m/s'], 1,
    'By conservation of momentum, 5 × v = 0.05 × 400, so v = 20/5 = 4 m/s opposite to the bullet.',
    'Conservation of linear momentum',
  ],
  [
    'phy-lom-09', 'Laws of Motion', 'Laws of Motion', "Newton's laws of motion", 'easy',
    'A person standing in a lift that accelerates upward feels',
    ['Lighter than usual', 'Heavier than usual', 'Weightless', 'No change in weight'], 1,
    'The normal reaction becomes N = m(g + a), so the apparent weight increases.',
    'Apparent weight in a lift',
  ],
  [
    'phy-lom-10', 'Laws of Motion', 'Laws of Motion', "Newton's laws of motion", 'medium',
    'Two masses of 3 kg and 2 kg hang from a light string passing over a frictionless pulley. The acceleration of the system is (g = 10 m/s²)',
    ['10 m/s²', '5 m/s²', '2 m/s²', '4 m/s²'], 2,
    'a = (m1 − m2)g/(m1 + m2) = (3 − 2) × 10/5 = 2 m/s².',
    "Atwood machine",
  ],
  [
    'phy-lom-11', 'Laws of Motion', 'Laws of Motion', 'Friction: static and kinetic', 'easy',
    'The direction of kinetic friction on a sliding body is',
    ['Along the direction of motion', 'Opposite to the relative motion', 'Perpendicular to the motion', 'Along the applied force'], 1,
    'Kinetic friction always opposes the relative motion (or tendency of relative motion) between the surfaces.',
    'Direction of friction',
  ],
  [
    'phy-lom-12', 'Laws of Motion', 'Laws of Motion', 'Dynamics of circular motion', 'hard',
    'A circular road of radius 100 m is banked so that tan θ = 0.2. The maximum speed at which a car can take the turn without relying on friction is (g = 10 m/s²)',
    ['10 m/s', '14.1 m/s', '20 m/s', '28.3 m/s'], 1,
    'For banking without friction, tan θ = v²/(rg), so v = √(rg tan θ) = √(100 × 10 × 0.2) = √200 ≈ 14.1 m/s.',
    'Banking of roads',
  ],
  [
    'phy-lom-13', 'Laws of Motion', 'Laws of Motion', 'Friction: static and kinetic', 'medium',
    'A 10 kg block slides down a 30° incline with coefficient of kinetic friction μk = 0.2. Its acceleration is (g = 10 m/s²)',
    ['5 m/s²', '3.3 m/s²', '6.7 m/s²', '1.7 m/s²'], 1,
    'a = g(sin θ − μk cos θ) = 10(0.5 − 0.2 × 0.866) ≈ 3.3 m/s².',
    'Motion on an inclined plane',
  ],
  [
    'phy-lom-14', 'Laws of Motion', 'Laws of Motion', 'Impulse and momentum', 'easy',
    'The SI unit of impulse is',
    ['N·s', 'N/m', 'kg·m/s²', 'J/s'], 0,
    'Impulse = force × time, so its unit is newton-second (equivalent to kg·m/s).',
    'Impulse',
  ],
  [
    'phy-lom-15', 'Laws of Motion', 'Laws of Motion', "Newton's laws of motion", 'medium',
    'A pseudo (fictitious) force must be introduced when analysing motion from',
    ['An inertial frame', 'A non-inertial (accelerated) frame', 'The ground frame only', 'Any frame of reference'], 1,
    "Newton's laws hold as-is only in inertial frames. In an accelerated frame, a pseudo force −ma₀ must be added.",
    'Inertial vs non-inertial frames',
  ],
];

function buildQuestions(): Question[] {
  return ROWS.map(
    ([id, unit, chapter, topic, difficulty, question, options, correctAnswer, explanation, concept]) => ({
      id,
      subject: SUBJECT,
      unit,
      chapter,
      topic,
      question,
      options,
      correctAnswer,
      explanation,
      concept,
      difficulty,
      source: 'Practice Question',
      isPYQ: false,
    }),
  );
}

ROWS.push(
  // ---- Current Electricity (15) ----
  [
    'phy-ce-01', 'Current Electricity', 'Current Electricity', 'Electric current and drift velocity', 'easy',
    'The drift velocity of electrons in a current-carrying conductor is of the order of',
    ['10⁻⁴ m/s', '10⁸ m/s (speed of light)', '10⁵ m/s (thermal speed)', 'Zero'], 0,
    'Electrons drift very slowly (about 10⁻⁴ m/s); the electric signal itself propagates near the speed of light.',
    'Drift velocity',
  ],
  [
    'phy-ce-02', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'easy',
    'A wire has a resistance of 6 Ω. The current through it when 12 V is applied across its ends is',
    ['1 A', '2 A', '3 A', '0.5 A'], 1,
    'From Ohm\'s law, I = V/R = 12/6 = 2 A.',
    "Ohm's law",
  ],
  [
    'phy-ce-03', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'medium',
    'The resistance of a wire is R. If its length is doubled and its radius is halved, the new resistance becomes',
    ['2R', '4R', '8R', '16R'], 2,
    'R = ρL/A. Doubling L doubles R; halving the radius makes the area A/4, quadrupling R. Combined: 2 × 4 = 8R.',
    'Resistance and dimensions',
  ],
  [
    'phy-ce-04', 'Current Electricity', 'Current Electricity', "Kirchhoff's laws", 'easy',
    "Kirchhoff's junction (current) rule is a consequence of the conservation of",
    ['Charge', 'Energy', 'Momentum', 'Mass'], 0,
    'Charge cannot accumulate at a junction, so the sum of currents entering equals the sum leaving.',
    "Kirchhoff's junction rule",
  ],
  [
    'phy-ce-05', 'Current Electricity', 'Current Electricity', "Kirchhoff's laws", 'easy',
    "Kirchhoff's loop (voltage) rule is a consequence of the conservation of",
    ['Charge', 'Energy', 'Momentum', 'Angular momentum'], 1,
    'Going around any closed loop, the net change in potential is zero — energy is conserved.',
    "Kirchhoff's loop rule",
  ],
  [
    'phy-ce-06', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'medium',
    'Two resistors of 4 Ω and 6 Ω are connected in parallel across a 12 V battery. The total current drawn from the battery is',
    ['2 A', '3 A', '5 A', '1.2 A'], 2,
    'Equivalent resistance Rp = (4 × 6)/(4 + 6) = 2.4 Ω. Total current I = 12/2.4 = 5 A.',
    'Parallel combination',
  ],
  [
    'phy-ce-07', 'Current Electricity', 'Current Electricity', 'Wheatstone bridge', 'medium',
    'In a balanced Wheatstone bridge',
    ['No current flows through the galvanometer', 'Maximum current flows through the galvanometer', 'The battery is short-circuited', 'All four resistances are equal'], 0,
    'At balance (P/Q = R/S) the two midpoints are at the same potential, so no current flows through the galvanometer arm.',
    'Wheatstone bridge balance condition',
  ],
  // NMC NEET-UG 2024 removed the potentiometer (principle, comparing EMF of two
  // cells, internal-resistance measurement) from Unit 12 Current Electricity.
  // Kept for the question bank; excluded from practice/mocks by default via
  // the topic's inCurrentSyllabus flag. Meter bridge is retained in-syllabus.
  [
    'phy-ce-08', 'Current Electricity', 'Current Electricity', 'Potentiometer', 'easy',
    'A potentiometer is preferred over a voltmeter for measuring the emf of a cell because it',
    ['Draws no current from the cell at null point', 'Can measure large currents', 'Increases the emf', 'Has a low resistance'], 0,
    'At the null point no current is drawn from the cell, so the true emf (not the terminal voltage) is measured.',
    'Potentiometer principle',
  ],
  [
    'phy-ce-09', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'medium',
    'A cell of emf 2 V and internal resistance 0.5 Ω is connected to an external resistance of 3.5 Ω. The terminal voltage of the cell is',
    ['2 V', '1.75 V', '1.5 V', '1 V'], 1,
    'Current I = E/(R + r) = 2/4 = 0.5 A. Terminal voltage V = E − Ir = 2 − 0.25 = 1.75 V.',
    'Internal resistance',
  ],
  [
    'phy-ce-10', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'easy',
    'The electrical power dissipated as heat in a resistor is given by',
    ['V²/R', 'V/R²', 'VR', 'V/R'], 0,
    'P = VI = V(V/R) = V²/R (equivalently I²R).',
    'Electric power',
  ],
  [
    'phy-ce-11', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'medium',
    'Three resistors of 2 Ω each are available. The minimum equivalent resistance obtainable by combining them is',
    ['6 Ω', '2 Ω', '0.67 Ω', '1.5 Ω'], 2,
    'Minimum resistance comes from the parallel combination: Rp = 2/3 ≈ 0.67 Ω.',
    'Series and parallel combinations',
  ],
  [
    'phy-ce-12', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'easy',
    'The SI unit of resistivity is',
    ['Ω/m', 'Ω·m', 'Ω·m²', 'S/m'], 1,
    'From ρ = RA/L, the unit is ohm × metre² / metre = Ω·m.',
    'Resistivity',
  ],
  [
    'phy-ce-13', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'hard',
    'A 100 W, 220 V bulb is operated at 110 V. The power consumed by the bulb is approximately',
    ['100 W', '50 W', '25 W', '200 W'], 2,
    'Filament resistance R = V²/P = 220²/100 = 484 Ω. At 110 V, P = 110²/484 = 25 W.',
    'Power rating of appliances',
  ],
  [
    'phy-ce-14', 'Current Electricity', 'Current Electricity', 'Electric current and drift velocity', 'medium',
    'In a conductor, if both the current and the area of cross-section are doubled, the drift velocity',
    ['Doubles', 'Halves', 'Remains unchanged', 'Becomes four times'], 2,
    'vd = I/(neA). Doubling both I and A leaves the ratio I/A unchanged.',
    'Drift velocity formula',
  ],
  [
    'phy-ce-15', 'Current Electricity', 'Current Electricity', "Ohm's law, resistance and resistivity", 'easy',
    'When resistors are connected in series, which quantity remains the same through each resistor?',
    ['Current', 'Voltage', 'Power', 'Resistance'], 0,
    'There is only one path, so the same current flows through every series resistor; voltage divides across them.',
    'Series combination',
  ],
);

const RO_ROWS: Row[] = [
  // ---- Ray Optics and Optical Instruments (15) ----
  [
    'phy-ro-01', 'Optics', 'Ray Optics and Optical Instruments', 'Reflection by mirrors', 'easy',
    'An object is placed at the centre of curvature of a concave mirror. The image formed is',
    ['Virtual, erect and magnified', 'Real, inverted and of the same size, at C', 'Real, inverted and diminished', 'Virtual, erect and diminished'], 1,
    'Rays from the centre of curvature retrace their path, forming a real inverted image of the same size at C.',
    'Concave mirror image formation',
  ],
  [
    'phy-ro-02', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'easy',
    'The refractive index of glass is 1.5. The speed of light in glass is',
    ['3 × 10⁸ m/s', '2 × 10⁸ m/s', '1.5 × 10⁸ m/s', '4.5 × 10⁸ m/s'], 1,
    'v = c/μ = 3 × 10⁸/1.5 = 2 × 10⁸ m/s.',
    'Refractive index and speed of light',
  ],
  [
    'phy-ro-03', 'Optics', 'Ray Optics and Optical Instruments', 'Total internal reflection', 'medium',
    'The critical angle for light going from glass (μ = 1.5) to air is approximately',
    ['30°', '41.8°', '48.6°', '60°'], 1,
    'sin C = 1/μ = 1/1.5 = 0.667, so C ≈ 41.8°.',
    'Critical angle',
  ],
  [
    'phy-ro-04', 'Optics', 'Ray Optics and Optical Instruments', 'Total internal reflection', 'easy',
    'Total internal reflection can occur when light travels',
    ['From a denser to a rarer medium at an angle greater than the critical angle', 'From a rarer to a denser medium', 'From a denser to a rarer medium at a small angle', 'Only through a prism'], 0,
    'Both conditions are needed: denser → rarer, and angle of incidence exceeding the critical angle.',
    'Conditions for total internal reflection',
  ],
  [
    'phy-ro-05', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'medium',
    'An object is placed 30 cm in front of a convex lens of focal length 20 cm. The image distance is',
    ['60 cm', '12 cm', '30 cm', '15 cm'], 0,
    'Using 1/v − 1/u = 1/f: 1/v = 1/20 − 1/30 = 1/60, so v = 60 cm (real image).',
    'Lens formula',
  ],
  [
    'phy-ro-06', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'easy',
    'The power of a convex lens of focal length 25 cm is',
    ['+4 D', '−4 D', '+0.25 D', '+2.5 D'], 0,
    'P = 100/f(cm) = 100/25 = +4 dioptre (positive for convex).',
    'Power of a lens',
  ],
  [
    'phy-ro-07', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'medium',
    'Two thin lenses of powers +4 D and −2 D are placed in contact. The power of the combination is',
    ['+6 D', '+2 D', '−2 D', '−6 D'], 1,
    'Powers add in contact: P = +4 + (−2) = +2 D.',
    'Combination of lenses',
  ],
  [
    'phy-ro-08', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'easy',
    'Myopia (near-sightedness) is corrected by using spectacles with',
    ['Convex lenses', 'Concave lenses', 'Cylindrical lenses only', 'Bifocal lenses only'], 1,
    'A concave (diverging) lens diverges the rays so the image forms on the retina instead of in front of it.',
    'Defects of vision',
  ],
  [
    'phy-ro-09', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'medium',
    'A prism has refracting angle A = 60° and μ = 1.5. The angle of minimum deviation is approximately',
    ['30°', '37.2°', '48.6°', '60°'], 1,
    'δm = 2 sin⁻¹(μ sin(A/2)) − A = 2 sin⁻¹(0.75) − 60° ≈ 2 × 48.6° − 60° ≈ 37.2°.',
    'Prism: minimum deviation',
  ],
  [
    'phy-ro-10', 'Optics', 'Ray Optics and Optical Instruments', 'Optical instruments: microscope and telescope', 'easy',
    'The image formed by a simple microscope (magnifying glass) is',
    ['Real, inverted and magnified', 'Virtual, erect and magnified', 'Real, erect and diminished', 'Virtual, inverted and magnified'], 1,
    'With the object inside the focal length, a convex lens gives a virtual, erect, magnified image on the same side as the object.',
    'Simple microscope',
  ],
  [
    'phy-ro-11', 'Optics', 'Ray Optics and Optical Instruments', 'Optical instruments: microscope and telescope', 'medium',
    'An astronomical telescope in normal adjustment has fo = 100 cm and fe = 5 cm. Its magnifying power is',
    ['−20', '−500', '−5', '−105'], 0,
    'In normal adjustment, m = −fo/fe = −100/5 = −20.',
    'Astronomical telescope',
  ],
  [
    'phy-ro-12', 'Optics', 'Ray Optics and Optical Instruments', 'Total internal reflection', 'easy',
    'Optical fibres transmit light signals on the principle of',
    ['Refraction', 'Total internal reflection', 'Diffraction', 'Polarisation'], 1,
    'Light undergoes repeated total internal reflection inside the fibre core, so the signal travels with little loss.',
    'Optical fibre',
  ],
  [
    'phy-ro-13', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'hard',
    'A glass slab of thickness 6 cm and μ = 1.5 is viewed normally. The apparent shift (normal shift) of an object under it is',
    ['2 cm', '3 cm', '4 cm', '6 cm'], 0,
    'Normal shift = t(1 − 1/μ) = 6(1 − 2/3) = 2 cm towards the observer.',
    'Refraction through a glass slab',
  ],
  [
    'phy-ro-14', 'Optics', 'Ray Optics and Optical Instruments', 'Reflection by mirrors', 'medium',
    'Using the Cartesian sign convention, a concave mirror has focal length f = −20 cm. Its radius of curvature is',
    ['−40 cm', '−10 cm', '+40 cm', '+20 cm'], 0,
    'R = 2f = 2 × (−20) = −40 cm; the centre of curvature lies in front of a concave mirror (negative by convention).',
    'Mirror formula and sign convention',
  ],
  [
    'phy-ro-15', 'Optics', 'Ray Optics and Optical Instruments', 'Refraction, lenses and prisms', 'easy',
    'Sunlight disperses into colours through a prism because the refractive index of glass',
    ['Depends on the wavelength of light', 'Is the same for all colours', 'Decreases with density', 'Is independent of the prism angle only'], 0,
    'μ is larger for violet than for red (Cauchy relation), so different colours deviate by different amounts.',
    'Dispersion of light',
  ],
];

ROWS.push(...RO_ROWS);

export const PHYSICS_QUESTIONS: Question[] = buildQuestions();
