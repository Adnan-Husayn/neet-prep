/**
 * Flashcards, batch 2 — Physics: electricity, magnetism, optics, modern physics and practicals
 * (13 chapters, 10 cards each). Written by Claude from NCERT-level knowledge; not reviewed by a subject teacher.
 */
import { buildBatch, type CardRow } from './rows';

const ROWS: CardRow[] = [
  // ---- Electric Charges and Fields ----
  ['phy-electric-charges-fields', 0, 'What does quantisation of charge mean, and what is the value of e?', 'Any charge is an integer multiple of the electron charge: q = ne, with e = 1.6 × 10⁻¹⁹ C. Total charge of an isolated system is also conserved.'],
  ['phy-electric-charges-fields', 1, 'State Coulomb’s law. How does a medium change the force?', 'F = (1/4πε₀) q₁q₂/r², with 1/4πε₀ = 9 × 10⁹ N m² C⁻². In a medium the force is divided by the relative permittivity K.'],
  ['phy-electric-charges-fields', 2, 'Define linear, surface and volume charge densities.', 'λ = dq/dl (C m⁻¹), σ = dq/dA (C m⁻²), ρ = dq/dV (C m⁻³).'],
  ['phy-electric-charges-fields', 3, 'Write the electric field of a point charge q at distance r.', 'E = q / 4πε₀r², directed away from a positive charge and towards a negative one.'],
  ['phy-electric-charges-fields', 3, 'List the properties of electric field lines.', 'They start on positive and end on negative charges, never cross, never form closed loops, and are perpendicular to a conductor’s surface; closer lines mean a stronger field.'],
  ['phy-electric-charges-fields', 4, 'Define the electric dipole moment and give the field on its axis and equatorial line.', 'p = q × 2a, pointing from −q to +q (unit C m). Axial field = 2kp/r³; equatorial field = kp/r³ in the opposite direction to p.'],
  ['phy-electric-charges-fields', 4, 'What are the torque on a dipole in a uniform field and its potential energy?', 'τ = p × E (magnitude pE sin θ); U = −p·E = −pE cos θ.'],
  ['phy-electric-charges-fields', 5, 'State Gauss’s law.', 'The net electric flux through a closed surface equals q_enclosed / ε₀: ∮E·dA = q/ε₀.'],
  ['phy-electric-charges-fields', 5, 'Give the electric field of an infinite line charge, an infinite plane sheet and a charged spherical shell.', 'Line: λ/2πε₀r. Sheet: σ/2ε₀ (independent of distance). Shell: kq/r² outside, zero inside.'],
  ['phy-electric-charges-fields', 5, 'A charge q sits at the centre of a cube. What is the flux through the cube and through one face?', 'Total q/ε₀; each face gets q/6ε₀.'],

  // ---- Electrostatic Potential and Capacitance ----
  ['phy-potential-capacitance', 0, 'Define electric potential and give the potential due to a point charge.', 'V = W/q, the work per unit positive charge brought from infinity (unit volt = J C⁻¹). For a point charge V = kq/r, a scalar.'],
  ['phy-potential-capacitance', 0, 'How are electric field and potential related?', 'E = −dV/dr. In a uniform field E = V/d.'],
  ['phy-potential-capacitance', 1, 'What are the properties of equipotential surfaces?', 'No work is done in moving a charge along one; the electric field is perpendicular to it; for a point charge they are concentric spheres.'],
  ['phy-potential-capacitance', 2, 'Write the potential energy of two point charges and of a dipole in a field.', 'U = kq₁q₂/r for two charges; U = −pE cos θ for a dipole.'],
  ['phy-potential-capacitance', 3, 'What are the electric field and potential inside a charged conductor?', 'The field is zero and the potential is constant throughout (hence electrostatic shielding).'],
  ['phy-potential-capacitance', 4, 'Define the dielectric constant and the effect of a dielectric on the field.', 'K = C/C₀ = ε/ε₀. Polarisation of the dielectric reduces the field between plates to E₀/K.'],
  ['phy-potential-capacitance', 5, 'How do capacitors combine in series and in parallel?', 'Series: 1/C = 1/C₁ + 1/C₂ (same charge). Parallel: C = C₁ + C₂ (same potential difference).'],
  ['phy-potential-capacitance', 6, 'Give the capacitance of a parallel plate capacitor.', 'C = ε₀A/d, and Kε₀A/d when completely filled with a dielectric of constant K.'],
  ['phy-potential-capacitance', 6, 'Write the energy stored in a capacitor and the energy density of the field.', 'U = ½CV² = Q²/2C = ½QV; energy density = ½ε₀E².'],
  ['phy-potential-capacitance', 6, 'A dielectric slab is inserted into a charged capacitor. What changes if the battery stays connected, and if it is disconnected?', 'Connected: V constant, C and Q increase. Disconnected: Q constant, C increases, V and the stored energy decrease.'],

  // ---- Moving Charges and Magnetism ----
  ['phy-moving-charges-magnetism', 0, 'State the Biot–Savart law.', 'dB = (μ₀/4π) I dl sin θ / r², with direction given by the right-hand rule.'],
  ['phy-moving-charges-magnetism', 0, 'What is the magnetic field at the centre of a circular loop?', 'B = μ₀NI / 2R, directed along the axis.'],
  ['phy-moving-charges-magnetism', 1, 'State Ampere’s circuital law and the field of a long straight wire.', '∮B·dl = μ₀I_enclosed. For a long wire B = μ₀I / 2πr.'],
  ['phy-moving-charges-magnetism', 1, 'Give the field inside a long solenoid and a toroid.', 'Solenoid: B = μ₀nI (nearly zero outside). Toroid: B = μ₀NI / 2πr.'],
  ['phy-moving-charges-magnetism', 2, 'Write the Lorentz force. What happens to a charge entering a magnetic field perpendicularly?', 'F = q(E + v × B). It moves in a circle of radius r = mv/qB with period T = 2πm/qB, independent of speed; the magnetic force does no work.'],
  ['phy-moving-charges-magnetism', 2, 'What is a velocity selector?', 'Crossed E and B fields that let only charges with v = E/B pass undeflected.'],
  ['phy-moving-charges-magnetism', 3, 'Give the force on a current-carrying conductor in a magnetic field.', 'F = I L × B, magnitude BIL sin θ.'],
  ['phy-moving-charges-magnetism', 3, 'What is the force per unit length between two parallel currents?', 'F/L = μ₀I₁I₂ / 2πd. Currents in the same direction attract; opposite directions repel. This defines the ampere.'],
  ['phy-moving-charges-magnetism', 4, 'What is the torque on a current loop in a magnetic field?', 'τ = NIAB sin θ = m × B, where the magnetic moment m = NIA.'],
  ['phy-moving-charges-magnetism', 4, 'How is a moving coil galvanometer converted into an ammeter and a voltmeter?', 'Ammeter: connect a small shunt resistance in parallel. Voltmeter: connect a large resistance in series.'],

  // ---- Magnetism and Matter ----
  ['phy-magnetism-matter', 0, 'What is the magnetic moment of a revolving electron?', 'μ = IA = eL / 2m; the smallest unit is the Bohr magneton, 9.27 × 10⁻²⁴ A m².'],
  ['phy-magnetism-matter', 0, 'What is the magnetic moment of a current loop?', 'm = NIA, directed along the loop’s axis by the right-hand rule.'],
  ['phy-magnetism-matter', 1, 'What are the properties of magnetic field lines?', 'They form closed loops (outside a magnet from N to S, inside from S to N) and never intersect.'],
  ['phy-magnetism-matter', 1, 'State Gauss’s law for magnetism.', 'The net magnetic flux through any closed surface is zero, so isolated magnetic monopoles do not exist.'],
  ['phy-magnetism-matter', 2, 'Compare the field of a bar magnet on its axis and on its equatorial line.', 'Axial: (μ₀/4π)·2m/r³. Equatorial: (μ₀/4π)·m/r³. The axial field is twice the equatorial one at the same distance.'],
  ['phy-magnetism-matter', 3, 'Write the torque, potential energy and oscillation period of a magnet in a uniform field.', 'τ = m × B; U = −m·B; T = 2π√(I / mB).'],
  ['phy-magnetism-matter', 4, 'Compare diamagnetic, paramagnetic and ferromagnetic substances.', 'Diamagnetic (Bi, Cu, water): small negative χ, repelled. Paramagnetic (Al, Na, O₂): small positive χ, weakly attracted. Ferromagnetic (Fe, Co, Ni): large positive χ, strongly attracted.'],
  ['phy-magnetism-matter', 4, 'How are susceptibility and relative permeability related?', 'μᵣ = 1 + χ, and B = μ₀(H + M) = μ₀μᵣH.'],
  ['phy-magnetism-matter', 4, 'Which materials suit permanent magnets and which suit electromagnets and transformer cores, and why?', 'Permanent magnets need high retentivity and coercivity (steel). Electromagnets and cores need low retentivity and coercivity, giving a small hysteresis loss (soft iron).'],
  ['phy-magnetism-matter', 5, 'State Curie’s law and the Curie temperature.', 'For paramagnets χ = C/T. Above its Curie temperature a ferromagnet becomes paramagnetic.'],

  // ---- Electromagnetic Induction ----
  ['phy-electromagnetic-induction', 0, 'State Faraday’s law of induction.', 'The induced emf equals the rate of change of magnetic flux: ε = −N dΦ/dt, with Φ = BA cos θ.'],
  ['phy-electromagnetic-induction', 0, 'State Lenz’s law and the principle behind it.', 'The induced current flows so as to oppose the change in flux that produced it, which follows from conservation of energy.'],
  ['phy-electromagnetic-induction', 1, 'What is the motional emf of a rod of length l moving at speed v in a field B?', 'ε = Blv (when v, l and B are mutually perpendicular).'],
  ['phy-electromagnetic-induction', 1, 'How much charge flows in a coil when the flux changes by ΔΦ?', 'Q = ΔΦ / R, independent of how fast the flux changes.'],
  ['phy-electromagnetic-induction', 1, 'What is the emf induced in a coil rotating in a uniform field?', 'ε = NBAω sin ωt, with peak value NBAω.'],
  ['phy-electromagnetic-induction', 2, 'What are eddy currents and where are they used?', 'Circulating currents induced in a solid conductor by a changing flux. Used in induction furnaces, magnetic braking and damping; laminated cores reduce their heating loss.'],
  ['phy-electromagnetic-induction', 3, 'Define self inductance and give it for a solenoid.', 'ε = −L dI/dt (unit henry). For a solenoid L = μ₀n²Al.'],
  ['phy-electromagnetic-induction', 3, 'What is the energy stored in an inductor?', 'U = ½LI².'],
  ['phy-electromagnetic-induction', 3, 'Define mutual inductance.', 'ε₂ = −M dI₁/dt: the emf induced in one coil per unit rate of change of current in a neighbouring coil.'],
  ['phy-electromagnetic-induction', 3, 'What is the time constant of an LR circuit?', 'τ = L/R. On switching on, the current reaches about 63% of its final value in one time constant.'],

  // ---- Alternating Current ----
  ['phy-alternating-current', 0, 'Relate the rms and peak values of an AC current.', 'I_rms = I₀/√2 ≈ 0.707 I₀. The average over a full cycle is zero; over a half cycle it is 0.637 I₀.'],
  ['phy-alternating-current', 0, 'What is the peak value of a 220 V rms household supply?', 'About 311 V (220 × √2).'],
  ['phy-alternating-current', 1, 'Define inductive and capacitive reactance.', 'X_L = ωL and X_C = 1/ωC, both in ohms. An inductor passes DC and blocks high frequencies; a capacitor blocks DC.'],
  ['phy-alternating-current', 1, 'What are the impedance and phase angle of a series LCR circuit?', 'Z = √(R² + (X_L − X_C)²); tan φ = (X_L − X_C)/R.'],
  ['phy-alternating-current', 1, 'What are the phase relations between current and voltage in a pure inductor and a pure capacitor?', 'Inductor: current lags the voltage by π/2. Capacitor: current leads the voltage by π/2.'],
  ['phy-alternating-current', 2, 'What happens at resonance in a series LCR circuit?', 'ω₀ = 1/√(LC); X_L = X_C so Z = R is minimum, the current is maximum and the voltage and current are in phase.'],
  ['phy-alternating-current', 2, 'Define the quality factor of a series resonant circuit.', 'Q = ω₀L/R = (1/R)√(L/C). A higher Q means a sharper resonance.'],
  ['phy-alternating-current', 3, 'Give the average power in an AC circuit and the power factor.', 'P = V_rms I_rms cos φ, with power factor cos φ = R/Z.'],
  ['phy-alternating-current', 3, 'What is wattless current?', 'Current in a circuit with a phase difference of 90° (pure L or C), where cos φ = 0, so no average power is consumed.'],
  ['phy-alternating-current', 4, 'What is the transformer equation, and what are the losses?', 'V_s/V_p = N_s/N_p = I_p/I_s for an ideal transformer. Real ones lose energy by copper heating, eddy currents, hysteresis and flux leakage.'],

  // ---- Electromagnetic Waves ----
  ['phy-em-waves', 0, 'What is displacement current?', 'I_d = ε₀ dΦ_E/dt, Maxwell’s correction to Ampere’s law that makes the current continuous across a capacitor gap.'],
  ['phy-em-waves', 1, 'Describe the nature of electromagnetic waves.', 'Transverse waves in which E and B are perpendicular to each other and to the direction of travel, in phase, with E/B = c. They need no medium.'],
  ['phy-em-waves', 1, 'What is the speed of electromagnetic waves in vacuum and in a medium?', 'c = 1/√(μ₀ε₀) = 3 × 10⁸ m s⁻¹; in a medium v = 1/√(με).'],
  ['phy-em-waves', 1, 'How is energy shared in an electromagnetic wave, and does it carry momentum?', 'Equally between the electric and magnetic fields. It carries momentum p = U/c.'],
  ['phy-em-waves', 2, 'List the electromagnetic spectrum in order of increasing frequency.', 'Radio waves, microwaves, infrared, visible light, ultraviolet, X-rays, gamma rays.'],
  ['phy-em-waves', 2, 'What is the wavelength range of visible light?', 'About 400 nm (violet) to 700 nm (red).'],
  ['phy-em-waves', 2, 'Which radiation does the ozone layer absorb?', 'Harmful ultraviolet radiation from the Sun.'],
  ['phy-em-waves', 3, 'Which radiation is responsible for the greenhouse effect?', 'Infrared (heat) radiation, trapped by gases such as carbon dioxide.'],
  ['phy-em-waves', 3, 'Give uses of radio waves and microwaves.', 'Radio waves: broadcasting and communication. Microwaves: radar, satellite links and microwave ovens (they make water molecules resonate).'],
  ['phy-em-waves', 3, 'Give uses of ultraviolet rays, X-rays and gamma rays.', 'UV: sterilising water, LASIK eye surgery. X-rays: medical imaging. Gamma rays: cancer treatment and sterilisation.'],

  // ---- Wave Optics ----
  ['phy-wave-optics', 0, 'What is a wavefront, and what shapes can it take?', 'The locus of points vibrating in the same phase. A point source gives spherical wavefronts, a line source cylindrical ones, and a distant source plane ones.'],
  ['phy-wave-optics', 1, 'State Huygens’ principle.', 'Every point on a wavefront acts as a source of secondary wavelets; the new wavefront is their forward envelope.'],
  ['phy-wave-optics', 1, 'What happens to speed, wavelength and frequency when light enters a denser medium?', 'Speed and wavelength decrease; the frequency stays the same. sin i / sin r = v₁/v₂ = n.'],
  ['phy-wave-optics', 2, 'Give the conditions for bright and dark fringes in Young’s experiment.', 'Bright: path difference nλ. Dark: path difference (n + ½)λ.'],
  ['phy-wave-optics', 2, 'What do you see in Young’s experiment with white light?', 'A white central fringe with coloured fringes on both sides, violet nearest the centre and red farthest.'],
  ['phy-wave-optics', 3, 'Write the fringe width in Young’s double-slit experiment.', 'β = λD/d: it is the same for all fringes and increases with wavelength and screen distance.'],
  ['phy-wave-optics', 3, 'What are coherent sources and how does intensity add?', 'Sources with a constant phase difference. I = I₁ + I₂ + 2√(I₁I₂) cos φ, so identical sources give up to 4I₀ and a minimum of zero. Two separate bulbs are not coherent.'],
  ['phy-wave-optics', 4, 'Describe the central maximum in single slit diffraction.', 'Minima occur at a sin θ = nλ; the central maximum is twice as wide as the others (width 2λD/a) and is the brightest.'],
  ['phy-wave-optics', 5, 'State Malus’s law.', 'The intensity of plane polarised light after passing through an analyser is I = I₀ cos² θ.'],
  ['phy-wave-optics', 5, 'State Brewster’s law.', 'tan i_B = n. At the polarising angle the reflected and refracted rays are perpendicular (i_B + r = 90°) and the reflected light is plane polarised.'],

  // ---- Dual Nature of Matter and Radiation ----
  ['phy-dual-nature', 0, 'Give the energy and momentum of a photon.', 'E = hν = hc/λ ≈ 12400/λ(Å) eV, and p = h/λ. Photons have no charge and no rest mass.'],
  ['phy-dual-nature', 0, 'Define work function and name the metal with the lowest one.', 'The minimum energy needed to eject an electron from a metal surface (φ = hν₀). Caesium has among the lowest, about 2.1 eV.'],
  ['phy-dual-nature', 1, 'State the experimental laws of the photoelectric effect.', 'Emission occurs only above a threshold frequency; it is instantaneous; photocurrent is proportional to intensity; maximum kinetic energy depends on frequency, not intensity.'],
  ['phy-dual-nature', 1, 'What is the stopping potential?', 'The retarding potential V₀ that just stops the fastest photoelectrons: eV₀ = K_max. It depends on frequency, not on intensity.'],
  ['phy-dual-nature', 1, 'What did Hertz and Lenard observe?', 'Ultraviolet light falling on a metal surface (such as zinc) emits electrons; below a threshold frequency no emission occurs, however bright the light.'],
  ['phy-dual-nature', 2, 'Write Einstein’s photoelectric equation.', 'K_max = hν − φ, where φ = hν₀.'],
  ['phy-dual-nature', 2, 'What does the graph of stopping potential against frequency tell you?', 'A straight line with slope h/e that cuts the frequency axis at the threshold frequency ν₀.'],
  ['phy-dual-nature', 2, 'Why did the wave theory fail to explain the photoelectric effect?', 'It could not account for the threshold frequency or the instant emission. Einstein proposed that light consists of quanta (photons).'],
  ['phy-dual-nature', 3, 'Write the de Broglie wavelength and the value for an electron accelerated through V volts.', 'λ = h/p = h/mv. For an electron λ = 12.27/√V Å.'],
  ['phy-dual-nature', 3, 'Which experiment confirmed the wave nature of electrons?', 'The Davisson–Germer experiment, which showed electron diffraction from a nickel crystal.'],

  // ---- Atoms ----
  ['phy-atoms', 0, 'What did Rutherford’s α-particle scattering experiment show?', 'Most α-particles passed straight through and a few were deflected through large angles, so the atom has a tiny, dense, positive nucleus (~10⁻¹⁵ m) in an atom of size ~10⁻¹⁰ m.'],
  ['phy-atoms', 0, 'Give the distance of closest approach of an α-particle to a nucleus.', 'r₀ = (1/4πε₀)·2Ze² / K, where K is the particle’s initial kinetic energy.'],
  ['phy-atoms', 0, 'What are the limitations of Rutherford’s model?', 'It cannot explain the stability of the atom (an orbiting electron should spiral in) or the line spectrum of hydrogen.'],
  ['phy-atoms', 1, 'State Bohr’s postulates.', 'Electrons move in stationary orbits with angular momentum L = nh/2π without radiating; a photon hν = E_i − E_f is emitted or absorbed when an electron jumps between orbits.'],
  ['phy-atoms', 1, 'How do orbit radius and speed vary with n and Z in the Bohr model?', 'r ∝ n²/Z and v ∝ Z/n. The first Bohr radius is 0.529 Å and the speed in the first orbit is 2.19 × 10⁶ m s⁻¹.'],
  ['phy-atoms', 1, 'Write the energy levels of hydrogen-like atoms.', 'Eₙ = −13.6 Z²/n² eV. The ground state of hydrogen is −13.6 eV, so its ionisation energy is 13.6 eV; the first excited state is −3.4 eV.'],
  ['phy-atoms', 1, 'How many spectral lines can be emitted when an electron falls from level n to lower levels?', 'n(n − 1)/2 lines.'],
  ['phy-atoms', 2, 'Name the hydrogen spectral series and their regions.', 'Lyman (ultraviolet, to n = 1), Balmer (visible, n = 2), Paschen (infrared, n = 3), then Brackett and Pfund (infrared).'],
  ['phy-atoms', 2, 'Write the Rydberg formula.', '1/λ = RZ² (1/n₁² − 1/n₂²), with R = 1.097 × 10⁷ m⁻¹.'],
  ['phy-atoms', 2, 'What are the longest and shortest wavelengths of the Lyman series?', 'Longest (n = 2 → 1): about 1216 Å. Shortest (series limit, n = ∞ → 1): about 912 Å.'],

  // ---- Nuclei ----
  ['phy-nuclei', 0, 'How does nuclear radius depend on mass number, and what is nuclear density?', 'R = R₀A^(1/3) with R₀ ≈ 1.2 fm. Density is the same for all nuclei, about 2.3 × 10¹⁷ kg m⁻³.'],
  ['phy-nuclei', 0, 'Define isotopes, isobars and isotones.', 'Isotopes: same Z, different A. Isobars: same A, different Z. Isotones: same number of neutrons.'],
  ['phy-nuclei', 0, 'What are the features of the nuclear force?', 'Strong, short range (~1–2 fm), attractive, charge independent, and saturating (each nucleon interacts only with near neighbours).'],
  ['phy-nuclei', 0, 'State the law of radioactive decay and the half-life.', 'N = N₀e^(−λt). Half-life T½ = 0.693/λ; mean life τ = 1/λ.'],
  ['phy-nuclei', 0, 'Compare α, β and γ radiation.', 'α: helium nucleus, strongly ionising, least penetrating. β: electron or positron. γ: photons, least ionising, most penetrating; no charge.'],
  ['phy-nuclei', 1, 'What is the atomic mass unit and how is mass related to energy?', '1 u = 1.66 × 10⁻²⁷ kg = 931.5 MeV/c² (one twelfth of the mass of a carbon-12 atom). E = mc².'],
  ['phy-nuclei', 2, 'Define mass defect and binding energy.', 'Δm = [Zm_p + (A − Z)m_n] − M_nucleus; binding energy = Δm c², the energy needed to separate the nucleus into its nucleons.'],
  ['phy-nuclei', 2, 'What does the binding energy per nucleon curve show?', 'It peaks at about 8.75 MeV near A = 56 (iron) and is lower for light and heavy nuclei, so both fusion of light nuclei and fission of heavy ones release energy.'],
  ['phy-nuclei', 3, 'Describe nuclear fission and a nuclear reactor’s key parts.', 'A heavy nucleus such as U-235 splits after absorbing a neutron, releasing about 200 MeV and extra neutrons for a chain reaction. A moderator (graphite, heavy water) slows neutrons and control rods (cadmium, boron) absorb them.'],
  ['phy-nuclei', 3, 'What is nuclear fusion and why is a very high temperature needed?', 'Light nuclei combine, as in the Sun’s 4¹H → ⁴He + 2e⁺ + 2ν + 26.7 MeV. About 10⁷ K is needed to overcome the Coulomb repulsion.'],

  // ---- Electronic Devices ----
  ['phy-electronic-devices', 0, 'Compare the energy gaps of conductors, semiconductors and insulators.', 'Conductors: bands overlap. Semiconductors: gap about 1 eV (Si 1.1 eV, Ge 0.67 eV). Insulators: gap above about 3 eV.'],
  ['phy-electronic-devices', 0, 'How are n-type and p-type semiconductors made?', 'n-type: dope with pentavalent atoms (P, As, Sb); electrons are majority carriers. p-type: dope with trivalent atoms (B, Al, In); holes are majority carriers.'],
  ['phy-electronic-devices', 0, 'How does temperature affect the resistance of a semiconductor?', 'It decreases with rising temperature, because more carriers are generated (negative temperature coefficient). In an intrinsic semiconductor nₑ = n_h.'],
  ['phy-electronic-devices', 1, 'What is the barrier potential of a p–n junction, and how do the biases affect it?', 'About 0.7 V (Si) and 0.3 V (Ge). Forward bias narrows the depletion layer and lets mA currents flow; reverse bias widens it and allows only a tiny leakage current.'],
  ['phy-electronic-devices', 1, 'How do you forward-bias a p–n junction?', 'Connect the p-side to the positive terminal of the battery and the n-side to the negative terminal.'],
  ['phy-electronic-devices', 2, 'Compare half-wave and full-wave rectifiers.', 'Half-wave uses one diode and its ripple frequency equals the input frequency. Full-wave uses two diodes (or a bridge) and the ripple frequency is twice the input frequency.'],
  ['phy-electronic-devices', 3, 'Compare an LED, a photodiode and a solar cell.', 'LED: forward biased, emits light on recombination. Photodiode: reverse biased, current rises with light (a detector). Solar cell: no bias, generates emf from light.'],
  ['phy-electronic-devices', 4, 'How does a Zener diode regulate voltage?', 'It is heavily doped and used in reverse breakdown, where the voltage across it stays almost constant over a wide range of current.'],
  ['phy-electronic-devices', 5, 'Why are NAND and NOR gates called universal gates?', 'Any other gate (AND, OR, NOT) can be built using only NAND gates or only NOR gates.'],
  ['phy-electronic-devices', 5, 'Write the Boolean expressions for OR, AND, NOT and NAND.', 'OR: Y = A + B. AND: Y = A·B. NOT: Y = Ā. NAND: Y = (A·B)‾, which is 0 only when both inputs are 1.'],

  // ---- Experimental Skills ----
  ['phy-experimental-skills', 0, 'What is the least count of a screw gauge, and what is zero error?', 'Least count = pitch ÷ number of circular scale divisions (e.g. 0.5 mm / 50 = 0.01 mm). Zero error is the reading with the studs touching; subtract it, with its sign, from observations.'],
  ['phy-experimental-skills', 1, 'In the simple pendulum experiment, which graph is a straight line and how is g found?', 'L against T². The slope is g/4π², so g = 4π² / slope. Keep the amplitude small.'],
  ['phy-experimental-skills', 2, 'How is Young’s modulus of a wire found in Searle’s method?', 'From the load–extension graph: Y = MgL / (πr² ΔL), where r is the wire’s radius measured with a screw gauge.'],
  ['phy-experimental-skills', 4, 'How is the speed of sound found with a resonance tube?', 'The first two resonances satisfy L₁ + e = λ/4 and L₂ + e = 3λ/4, so λ = 2(L₂ − L₁) (end correction cancels) and v = νλ.'],
  ['phy-experimental-skills', 5, 'What principle is used in finding specific heat by the method of mixtures?', 'Heat lost by the hot body equals heat gained by the water and calorimeter, with no loss to the surroundings.'],
  ['phy-experimental-skills', 6, 'What is the balance condition of a metre bridge?', 'X/S = l/(100 − l), where l is the balance length from the end with X. Resistivity then follows from ρ = Rπr²/L.'],
  ['phy-experimental-skills', 7, 'What is the figure of merit of a galvanometer?', 'The current needed per division of deflection, k = I/θ. The half-deflection method gives the galvanometer resistance G = RS/(R − S).'],
  ['phy-experimental-skills', 8, 'How is the focal length of a convex lens found using the u–v method?', 'Measure u and v for several positions (removing parallax between needle and image) and use 1/f = 1/v − 1/u. When u = v = 2f the image is the same size.'],
  ['phy-experimental-skills', 9, 'How is the refractive index of a prism found?', 'From the angle of minimum deviation: n = sin[(A + δ_m)/2] / sin(A/2). The i–δ graph is U-shaped and at minimum deviation i = e.'],
  ['phy-experimental-skills', 10, 'What is the knee voltage in the I–V characteristic of a diode?', 'The forward voltage at which the current starts rising sharply: about 0.7 V for silicon and 0.3 V for germanium. In reverse bias only a tiny current flows until breakdown.'],
];

export const PHYSICS_FLASHCARDS_2 = buildBatch(ROWS);
