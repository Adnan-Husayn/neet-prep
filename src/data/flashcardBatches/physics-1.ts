/**
 * Flashcards, batch 1 — Physics: mechanics, matter, heat and waves (12 chapters, 10 cards each).
 * Written by Claude from NCERT-level knowledge; not reviewed by a subject teacher.
 */
import { buildBatch, type CardRow } from './rows';

const ROWS: CardRow[] = [
  // ---- Physics and Measurement ----
  ['phy-physics-and-measurement', 0, 'Name the seven SI base quantities.', 'Length, mass, time, electric current, thermodynamic temperature, amount of substance and luminous intensity.'],
  ['phy-physics-and-measurement', 0, 'What is the SI unit of luminous intensity?', 'Candela (cd).'],
  ['phy-physics-and-measurement', 0, 'How many metres are there in one light year?', 'About 9.46 × 10¹⁵ m.'],
  ['phy-physics-and-measurement', 1, 'What is the least count of a vernier caliper?', 'One main scale division minus one vernier scale division (value of 1 MSD ÷ number of vernier divisions).'],
  ['phy-physics-and-measurement', 1, 'How many significant figures does 0.00450 have?', 'Three. Leading zeros do not count; the trailing zero after the decimal point does.'],
  ['phy-physics-and-measurement', 2, 'If Z = A²B / C, what is the maximum fractional error in Z?', 'ΔZ/Z = 2(ΔA/A) + ΔB/B + ΔC/C. Powers multiply the fractional error; errors always add.'],
  ['phy-physics-and-measurement', 2, 'How do systematic errors differ from random errors?', 'Systematic errors push readings the same way every time (faulty instrument, zero error) and can be corrected; random errors vary unpredictably and are reduced by averaging many readings.'],
  ['phy-physics-and-measurement', 3, 'What is the dimensional formula of force?', '[M L T⁻²].'],
  ['phy-physics-and-measurement', 3, 'What is the dimensional formula of Planck’s constant h?', '[M L² T⁻¹], the same as angular momentum (from E = hν).'],
  ['phy-physics-and-measurement', 3, 'Name two limitations of dimensional analysis.', 'It cannot find dimensionless constants (like ½ or 2π), and it cannot handle functions such as sin or log; it also cannot tell apart quantities with the same dimensions (e.g. work and torque).'],

  // ---- Kinematics ----
  ['phy-kinematics', 0, 'What does the slope of a position–time graph give?', 'The velocity (instantaneous velocity is the slope of the tangent).'],
  ['phy-kinematics', 1, 'Which equation of uniformly accelerated motion does not contain time?', 'v² = u² + 2as.'],
  ['phy-kinematics', 1, 'Write the distance travelled in the nth second by a body with uniform acceleration.', 'sₙ = u + a(2n − 1)/2.'],
  ['phy-kinematics', 2, 'What is the magnitude of the resultant of vectors A and B with angle θ between them?', 'R = √(A² + B² + 2AB cos θ).'],
  ['phy-kinematics', 2, 'What are the magnitude and direction of the cross product A × B?', 'Magnitude AB sin θ; direction perpendicular to both A and B, given by the right-hand rule.'],
  ['phy-kinematics', 3, 'How is the velocity of A relative to B written?', 'v_AB = v_A − v_B (vector subtraction).'],
  ['phy-kinematics', 4, 'What is the range of a projectile, and for which angle is it maximum?', 'R = u² sin 2θ / g; maximum at θ = 45°.'],
  ['phy-kinematics', 4, 'At the highest point of a projectile’s path, which velocity component is zero?', 'The vertical component. The horizontal component u cos θ stays constant and acceleration is still g downwards.'],
  ['phy-kinematics', 4, 'Give the time of flight and maximum height of a projectile.', 'T = 2u sin θ / g and H = u² sin² θ / 2g.'],
  ['phy-kinematics', 5, 'What is the centripetal acceleration in uniform circular motion, and where does it point?', 'a = v²/r = ω²r, directed towards the centre of the circle.'],

  // ---- Work, Energy and Power ----
  ['phy-work-energy-power', 0, 'How is work done by a constant force defined, and how is it found for a variable force?', 'W = F·d = Fd cos θ. For a variable force it is the area under the force–displacement graph, W = ∫F dx.'],
  ['phy-work-energy-power', 1, 'State the work–energy theorem.', 'The net work done on a body equals its change in kinetic energy: W = ½mv² − ½mu².'],
  ['phy-work-energy-power', 1, 'How is kinetic energy related to linear momentum?', 'K = p² / 2m.'],
  ['phy-work-energy-power', 2, 'Define power and give its SI unit. How many watts is one horsepower?', 'P = dW/dt = F·v; the unit is the watt (W). 1 hp = 746 W.'],
  ['phy-work-energy-power', 3, 'What is the potential energy stored in a spring stretched by x?', '½kx². For a spring–mass system the total mechanical energy ½kA² stays constant.'],
  ['phy-work-energy-power', 4, 'How do conservative forces differ from non-conservative ones? Give examples.', 'Work by a conservative force (gravity, spring, electrostatic) is path independent and zero over a closed loop. Friction is non-conservative.'],
  ['phy-work-energy-power', 5, 'What minimum speed is needed at the lowest point for a body on a string to complete a vertical circle?', '√(5gr) at the bottom, which corresponds to √(gr) at the top.'],
  ['phy-work-energy-power', 6, 'What is conserved in a perfectly inelastic collision?', 'Linear momentum is conserved but kinetic energy is not; the bodies move together after the collision.'],
  ['phy-work-energy-power', 6, 'What happens in a head-on elastic collision between two equal masses?', 'They exchange velocities.'],
  ['phy-work-energy-power', 6, 'Define the coefficient of restitution e and give its values for the two extreme collisions.', 'e = speed of separation ÷ speed of approach. e = 1 for a perfectly elastic collision and e = 0 for a perfectly inelastic one.'],

  // ---- Rotational Motion ----
  ['phy-rotational-motion', 0, 'Write the position of the centre of mass of two particles on a line.', 'x_cm = (m₁x₁ + m₂x₂) / (m₁ + m₂).'],
  ['phy-rotational-motion', 1, 'Define torque and relate it to angular momentum.', 'τ = r × F, and τ = dL/dt. The unit is N m.'],
  ['phy-rotational-motion', 1, 'When is angular momentum conserved? Give an example.', 'When the net external torque is zero (L = Iω constant). A skater spins faster on pulling in her arms.'],
  ['phy-rotational-motion', 2, 'Give the moment of inertia of a uniform ring and of a solid disc about the axis through the centre perpendicular to the plane.', 'Ring: MR². Disc: ½MR².'],
  ['phy-rotational-motion', 2, 'What is the moment of inertia of a solid sphere about a diameter?', '(2/5)MR².'],
  ['phy-rotational-motion', 2, 'Define radius of gyration.', 'K = √(I/M), the distance from the axis at which the whole mass could be concentrated to give the same moment of inertia.'],
  ['phy-rotational-motion', 3, 'State the parallel and perpendicular axes theorems.', 'Parallel: I = I_cm + Md². Perpendicular (plane laminas only): I_z = I_x + I_y.'],
  ['phy-rotational-motion', 4, 'What are the two conditions for mechanical equilibrium of a rigid body?', 'The net force is zero (ΣF = 0) and the net torque about any point is zero (Στ = 0).'],
  ['phy-rotational-motion', 5, 'What is the rotational analogue of F = ma, and of kinetic energy?', 'τ = Iα, and rotational kinetic energy ½Iω².'],
  ['phy-rotational-motion', 5, 'What is the condition for rolling without slipping, and the total kinetic energy of a rolling body?', 'v = ωR. K = ½mv² (1 + k²/R²), where k is the radius of gyration.'],

  // ---- Gravitation ----
  ['phy-gravitation', 0, 'State Newton’s law of gravitation and the value of G.', 'F = G m₁m₂ / r², with G = 6.67 × 10⁻¹¹ N m² kg⁻².'],
  ['phy-gravitation', 2, 'State Kepler’s three laws.', 'Orbits are ellipses with the Sun at one focus; the radius vector sweeps equal areas in equal times; T² ∝ a³.'],
  ['phy-gravitation', 1, 'How does g vary with height h (h ≪ R) and with depth d?', 'g′ = g(1 − 2h/R) above the surface and g′ = g(1 − d/R) below it; g is zero at the Earth’s centre.'],
  ['phy-gravitation', 1, 'Why is g smaller at the equator than at the poles?', 'Because of the Earth’s rotation (centrifugal effect) and its equatorial bulge, which puts the equator farther from the centre.'],
  ['phy-gravitation', 3, 'Write the gravitational potential and potential energy at distance r from a mass M.', 'V = −GM/r and U = −GMm/r.'],
  ['phy-gravitation', 4, 'What is the escape velocity from Earth’s surface?', 'v_e = √(2GM/R) = √(2gR) ≈ 11.2 km/s.'],
  ['phy-gravitation', 5, 'Give the orbital velocity near Earth’s surface and its relation to escape velocity.', 'v_o = √(gR) ≈ 7.9 km/s, and v_e = √2 · v_o.'],
  ['phy-gravitation', 5, 'What is the total energy of a satellite of mass m in a circular orbit of radius r?', 'E = −GMm / 2r (kinetic energy GMm/2r, potential energy −GMm/r).'],
  ['phy-gravitation', 5, 'What are the features of a geostationary satellite?', 'Period 24 h, orbits in the equatorial plane from west to east, at a height of about 36,000 km.'],
  ['phy-gravitation', 5, 'What is the time period of a satellite orbiting very close to Earth’s surface?', 'T = 2π√(R/g) ≈ 84 minutes.'],

  // ---- Mechanical Properties of Solids ----
  ['phy-mechanical-properties-solids', 1, 'State Hooke’s law.', 'Within the elastic limit, stress is directly proportional to strain.'],
  ['phy-mechanical-properties-solids', 2, 'Define Young’s modulus.', 'Y = (F/A) ÷ (ΔL/L), longitudinal stress divided by longitudinal strain. Unit: N m⁻² (pascal).'],
  ['phy-mechanical-properties-solids', 2, 'Define bulk modulus and compressibility.', 'B = −ΔP / (ΔV/V). Compressibility is the reciprocal, 1/B.'],
  ['phy-mechanical-properties-solids', 2, 'Define shear modulus (modulus of rigidity).', 'η = shear stress ÷ shear strain = (F/A) / θ.'],
  ['phy-mechanical-properties-solids', 0, 'What is the elastic energy stored per unit volume of a stretched wire?', '½ × stress × strain.'],
  ['phy-mechanical-properties-solids', 0, 'Define Poisson’s ratio and give its theoretical range.', 'Lateral strain ÷ longitudinal strain. It lies between −1 and 0.5.'],
  ['phy-mechanical-properties-solids', 0, 'Which is more elastic, steel or rubber, and why?', 'Steel: for the same stress it gives a much smaller strain, so it has the larger Young’s modulus.'],
  ['phy-mechanical-properties-solids', 2, 'What is the force constant of a wire of length L, area A and Young’s modulus Y?', 'k = YA / L, so a shorter, thicker wire is stiffer.'],
  ['phy-mechanical-properties-solids', 0, 'What happens beyond the elastic limit on a stress–strain curve?', 'Deformation becomes permanent (plastic). Beyond the yield point the wire stretches easily until the ultimate tensile strength and then fractures.'],
  ['phy-mechanical-properties-solids', 0, 'What is the work done in stretching a wire by ΔL?', '½ F ΔL (the area under the load–extension graph), which is stored as elastic potential energy.'],

  // ---- Mechanical Properties of Fluids ----
  ['phy-mechanical-properties-fluids', 1, 'What is the pressure at depth h in a liquid of density ρ?', 'P = P₀ + ρgh, where P₀ is the pressure at the surface.'],
  ['phy-mechanical-properties-fluids', 0, 'State Pascal’s law and one application.', 'Pressure applied to an enclosed fluid is transmitted undiminished to every part of it. The hydraulic lift and brakes use this.'],
  ['phy-mechanical-properties-fluids', 3, 'State the equation of continuity.', 'A₁v₁ = A₂v₂ for steady flow of an incompressible fluid; the speed is greater where the pipe is narrower.'],
  ['phy-mechanical-properties-fluids', 4, 'State Bernoulli’s theorem.', 'For steady, non-viscous, incompressible flow: P + ½ρv² + ρgh = constant along a streamline.'],
  ['phy-mechanical-properties-fluids', 3, 'What is the Reynolds number and what does it tell you?', 'Re = ρvD/η. Flow is laminar for Re below about 1000 and turbulent above about 2000.'],
  ['phy-mechanical-properties-fluids', 2, 'Give Stokes’ law and the terminal velocity of a sphere falling in a viscous fluid.', 'F = 6πηrv; v_t = 2r²(ρ − σ)g / 9η, where ρ is the sphere’s density and σ the fluid’s.'],
  ['phy-mechanical-properties-fluids', 5, 'Define surface tension. What is its SI unit and how does it vary with temperature?', 'S = F/L, force per unit length (also energy per unit area). Unit N m⁻¹; it decreases as temperature rises.'],
  ['phy-mechanical-properties-fluids', 6, 'What is the excess pressure inside a liquid drop and inside a soap bubble?', 'Drop: 2S/r. Soap bubble: 4S/r, since it has two surfaces.'],
  ['phy-mechanical-properties-fluids', 6, 'Give the formula for capillary rise.', 'h = 2S cos θ / (rρg). Mercury, with θ > 90°, is depressed instead.'],
  ['phy-mechanical-properties-fluids', 6, 'What does the angle of contact tell you?', 'Acute (e.g. water on glass): the liquid wets the surface. Obtuse (e.g. mercury on glass): it does not.'],

  // ---- Thermal Properties of Matter ----
  ['phy-thermal-properties', 0, 'How are the Celsius, Fahrenheit and Kelvin scales related?', 'C/5 = (F − 32)/9, and K = C + 273.15.'],
  ['phy-thermal-properties', 0, 'What is the ratio of the coefficients of linear, areal and volume expansion?', 'α : β : γ = 1 : 2 : 3.'],
  ['phy-thermal-properties', 0, 'What is anomalous about the expansion of water?', 'Between 0 °C and 4 °C water contracts on heating, so its density is maximum at 4 °C.'],
  ['phy-thermal-properties', 1, 'State the principle of calorimetry and the formula for heat exchanged.', 'Heat lost by hot bodies equals heat gained by cold ones; Q = mcΔT. For water c = 4186 J kg⁻¹ K⁻¹ (1 cal g⁻¹ °C⁻¹).'],
  ['phy-thermal-properties', 1, 'How do heat capacity and specific heat differ?', 'Heat capacity C = mc is for the whole body (J K⁻¹); specific heat c is per unit mass (J kg⁻¹ K⁻¹).'],
  ['phy-thermal-properties', 2, 'Give the latent heat of fusion of ice and the latent heat of vaporisation of water.', 'Fusion: 80 cal/g (3.36 × 10⁵ J/kg). Vaporisation: 540 cal/g (2.26 × 10⁶ J/kg).'],
  ['phy-thermal-properties', 3, 'Give the rate of heat flow by conduction through a slab.', 'H = KA(T₁ − T₂)/L, where K is the thermal conductivity (W m⁻¹ K⁻¹).'],
  ['phy-thermal-properties', 3, 'State the Stefan–Boltzmann law.', 'Energy radiated per unit area per second by a black body is E = σT⁴, with σ = 5.67 × 10⁻⁸ W m⁻² K⁻⁴. For a real body P = eσAT⁴.'],
  ['phy-thermal-properties', 3, 'State Wien’s displacement law.', 'λ_m T = constant ≈ 2.9 × 10⁻³ m K: the wavelength of peak emission shifts to shorter wavelengths as temperature rises.'],
  ['phy-thermal-properties', 3, 'State Newton’s law of cooling.', 'For a small temperature difference, the rate of cooling is proportional to the excess of the body’s temperature over its surroundings.'],

  // ---- Thermodynamics ----
  ['phy-thermodynamics', 0, 'State the zeroth law of thermodynamics.', 'If two systems are each in thermal equilibrium with a third, they are in equilibrium with each other. It defines temperature.'],
  ['phy-thermodynamics', 1, 'What is internal energy of an ideal gas?', 'A state function that depends only on temperature: U = (f/2) nRT.'],
  ['phy-thermodynamics', 2, 'State the first law of thermodynamics.', 'ΔQ = ΔU + ΔW. It is the law of conservation of energy for heat processes.'],
  ['phy-thermodynamics', 2, 'How is the work done by a gas found at constant pressure and from a P–V graph?', 'W = PΔV at constant pressure; in general it is the area under the P–V curve.'],
  ['phy-thermodynamics', 2, 'State Mayer’s relation.', 'C_p − C_v = R for one mole of an ideal gas.'],
  ['phy-thermodynamics', 3, 'What are the features of an isothermal process?', 'Temperature is constant, so ΔU = 0 and Q = W = nRT ln(V₂/V₁); PV = constant.'],
  ['phy-thermodynamics', 3, 'What are the features of an adiabatic process?', 'No heat exchange (Q = 0); PV^γ = constant, TV^(γ−1) = constant; W = nR(T₁ − T₂)/(γ − 1).'],
  ['phy-thermodynamics', 4, 'State the Kelvin–Planck and Clausius statements of the second law.', 'Kelvin–Planck: no cyclic engine can turn heat from a single reservoir completely into work. Clausius: heat cannot flow from a colder to a hotter body without external work.'],
  ['phy-thermodynamics', 4, 'What is the efficiency of a Carnot engine?', 'η = 1 − T₂/T₁ (temperatures in kelvin). It is the maximum possible between those two reservoirs.'],
  ['phy-thermodynamics', 4, 'What is the coefficient of performance of a refrigerator?', 'β = Q₂/W = T₂ / (T₁ − T₂) for a Carnot refrigerator.'],

  // ---- Kinetic Theory of Gases ----
  ['phy-kinetic-theory', 0, 'Write the ideal gas equation and the values of R and k.', 'PV = nRT = NkT; R = 8.314 J mol⁻¹ K⁻¹ and Boltzmann constant k = 1.38 × 10⁻²³ J K⁻¹.'],
  ['phy-kinetic-theory', 1, 'How much work is done on a gas compressed isothermally from V₁ to V₂?', 'W = nRT ln(V₁/V₂).'],
  ['phy-kinetic-theory', 2, 'List the main assumptions of the kinetic theory of gases.', 'Molecules are point masses in random motion; collisions are perfectly elastic; no intermolecular forces except during collisions; molecular volume is negligible compared with the container.'],
  ['phy-kinetic-theory', 2, 'What is the kinetic expression for gas pressure?', 'P = ⅓ρv²_rms, which is two-thirds of the translational kinetic energy per unit volume.'],
  ['phy-kinetic-theory', 3, 'What is the average translational kinetic energy per molecule and the rms speed?', '(3/2)kT per molecule, depending only on temperature; v_rms = √(3RT/M).'],
  ['phy-kinetic-theory', 3, 'What is the ratio v_rms : v_avg : v_mp?', '√3 : √(8/π) : √2, about 1.73 : 1.60 : 1.41.'],
  ['phy-kinetic-theory', 6, 'Write the mean free path of a gas molecule.', 'λ = 1 / (√2 π d² n), where d is the molecular diameter and n the number density.'],
  ['phy-kinetic-theory', 4, 'State the law of equipartition and give the degrees of freedom of monatomic and diatomic gases.', 'Each degree of freedom carries ½kT per molecule. Monatomic: 3; diatomic (rigid): 5, plus 2 vibrational at high temperature.'],
  ['phy-kinetic-theory', 5, 'What are C_v, C_p and γ for a monatomic gas?', 'C_v = 3R/2, C_p = 5R/2, γ = 5/3. For a rigid diatomic gas γ = 7/5.'],
  ['phy-kinetic-theory', 5, 'How is γ related to the degrees of freedom f?', 'γ = 1 + 2/f.'],

  // ---- Oscillations ----
  ['phy-oscillations', 0, 'How are frequency, time period and angular frequency related?', 'ν = 1/T and ω = 2π/T = 2πν.'],
  ['phy-oscillations', 1, 'Write the equation of simple harmonic motion and its acceleration.', 'x = A sin(ωt + φ), with a = −ω²x: acceleration is proportional to displacement and opposite to it.'],
  ['phy-oscillations', 1, 'What is the velocity of a particle in SHM at displacement x?', 'v = ω√(A² − x²): maximum (Aω) at the mean position and zero at the extremes.'],
  ['phy-oscillations', 1, 'What are the phase relations between displacement, velocity and acceleration in SHM?', 'Velocity leads displacement by π/2; acceleration is π out of phase with displacement.'],
  ['phy-oscillations', 2, 'What is the time period of a spring–mass system, and how do springs combine?', 'T = 2π√(m/k). In parallel k = k₁ + k₂; in series 1/k = 1/k₁ + 1/k₂.'],
  ['phy-oscillations', 3, 'Give the total energy of a body in SHM and where KE equals PE.', 'E = ½kA² = ½mω²A². KE = PE at x = ±A/√2.'],
  ['phy-oscillations', 3, 'How fast do kinetic and potential energies oscillate compared with the displacement?', 'At twice the frequency, so their period is T/2.'],
  ['phy-oscillations', 4, 'What is the time period of a simple pendulum?', 'T = 2π√(L/g), independent of mass and (for small angles) of amplitude.'],
  ['phy-oscillations', 4, 'What is a seconds pendulum?', 'A pendulum with a time period of 2 s; its length is about 1 m.'],
  ['phy-oscillations', 4, 'How does a pendulum’s period change in a lift accelerating upwards, and in free fall?', 'T = 2π√(L/(g + a)), so it shortens when accelerating upwards. In free fall the effective g is zero, so it does not oscillate.'],

  // ---- Waves ----
  ['phy-waves', 0, 'How do transverse and longitudinal waves differ? Give an example of each.', 'Transverse: particles vibrate perpendicular to the direction of travel (waves on a string, light). Longitudinal: parallel to it (sound in air).'],
  ['phy-waves', 0, 'What is the speed of a transverse wave on a stretched string?', 'v = √(T/μ), where T is the tension and μ the mass per unit length.'],
  ['phy-waves', 1, 'Give the wave speed relation and the equation of a progressive wave.', 'v = νλ; y = A sin(kx − ωt), with k = 2π/λ and ω = 2πν.'],
  ['phy-waves', 1, 'What is the speed of sound in a gas, and what was Laplace’s correction?', 'v = √(γP/ρ). Newton assumed isothermal conditions and used √(P/ρ); Laplace showed the compressions are adiabatic, which introduces γ.'],
  ['phy-waves', 2, 'What phase change occurs when a wave is reflected at a fixed end and at a free end?', 'Fixed (denser) end: a phase change of π. Free (rarer) end: no phase change.'],
  ['phy-waves', 2, 'When do two waves interfere constructively or destructively?', 'Constructively when the path difference is nλ, destructively when it is (n + ½)λ.'],
  ['phy-waves', 3, 'What are the harmonics of a string fixed at both ends?', 'ν = (n/2L)√(T/μ) for n = 1, 2, 3 …: the fundamental and all integer multiples.'],
  ['phy-waves', 3, 'Compare closed and open organ pipes.', 'Closed: ν = v/4L, only odd harmonics. Open: ν = v/2L, all harmonics.'],
  ['phy-waves', 3, 'What is the distance between adjacent nodes in a standing wave?', 'λ/2 (a node and the next antinode are λ/4 apart).'],
  ['phy-waves', 4, 'What are beats, and what is the beat frequency?', 'The periodic rise and fall in loudness when two waves of slightly different frequencies superpose; beat frequency = |ν₁ − ν₂|.'],
];

export const PHYSICS_FLASHCARDS_1 = buildBatch(ROWS);
