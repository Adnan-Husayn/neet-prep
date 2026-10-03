/**
 * Flashcards, batch 4 — Chemistry: organic chemistry, biomolecules and practical chemistry
 * (10 chapters, 10 cards each). Written by Claude from NCERT-level knowledge; not reviewed by a
 * subject teacher.
 */
import { buildBatch, type CardRow } from './rows';

const ROWS: CardRow[] = [
  // ---- Purification and Characterisation of Organic Compounds ----
  ['che-purification', 0, 'Which purification method suits which type of compound: crystallisation and sublimation?', 'Crystallisation purifies solids that dissolve in a hot solvent but crystallise on cooling. Sublimation separates solids that turn straight into vapour (camphor, naphthalene, NH₄Cl) from non-volatile impurities.'],
  ['che-purification', 0, 'Which distillation method is used for which liquids?', 'Simple distillation: boiling points differ by about 40 K or more. Fractional distillation: close boiling points. Steam distillation: liquids immiscible with water (aniline). Reduced pressure: liquids that decompose near their boiling point (glycerol).'],
  ['che-purification', 1, 'What is differential extraction?', 'An organic compound is moved from its aqueous solution into an immiscible organic solvent (such as ether) in a separating funnel, where it dissolves better.'],
  ['che-purification', 1, 'What is the principle of chromatography and how is Rf defined?', 'Components separate by different adsorption or partition between a stationary and a mobile phase. Rf = distance moved by the compound ÷ distance moved by the solvent front.'],
  ['che-purification', 2, 'How does Lassaigne’s test detect nitrogen, sulphur and halogens?', 'Fuse the compound with sodium and test the extract. N → NaCN gives Prussian blue Fe₄[Fe(CN)₆]₃; S → Na₂S gives a violet colour with nitroprusside (black PbS with lead acetate); halogens → NaX give an AgX precipitate.'],
  ['che-purification', 2, 'What happens when both N and S are present, and how is phosphorus detected?', 'Nitrogen and sulphur form NaSCN, which gives a blood-red colour with Fe³⁺. Phosphorus is oxidised to phosphate and gives a yellow precipitate with ammonium molybdate.'],
  ['che-purification', 3, 'Compare the Dumas and Kjeldahl methods of estimating nitrogen.', 'Dumas: nitrogen is converted to N₂ and its volume is measured at STP. Kjeldahl: nitrogen is converted to (NH₄)₂SO₄ and the ammonia is titrated; it fails for nitro, azo and ring nitrogen compounds (such as pyridine).'],
  ['che-purification', 3, 'How does the Carius method estimate halogens, sulphur and phosphorus?', 'The compound is heated with fuming HNO₃ in a sealed tube. Halogens are weighed as AgX, sulphur as BaSO₄ and phosphorus as Mg₂P₂O₇.'],
  ['che-purification', 3, 'What is Liebig’s method?', 'The compound is burned in oxygen with CuO. The CO₂ is absorbed in KOH and the water in anhydrous CaCl₂, which give %C and %H.'],
  ['che-purification', 4, 'What are the steps in finding an empirical formula from percentage composition?', 'Divide each percentage by the atomic mass, divide by the smallest result to get the simplest ratio, and multiply to clear fractions.'],

  // ---- Some Basic Principles of Organic Chemistry ----
  ['che-organic-principles', 0, 'What are the shapes and bond angles of methane, ethene and ethyne?', 'Methane: tetrahedral, 109.5°. Ethene: planar, about 120°. Ethyne: linear, 180°.'],
  ['che-organic-principles', 1, 'Compare sp³, sp² and sp hybridisation.', 'The s character is 25%, 33% and 50%. Greater s character gives shorter, stronger bonds and higher electronegativity: C–C 154 pm, C=C 134 pm, C≡C 120 pm.'],
  ['che-organic-principles', 2, 'What is a homologous series?', 'A family with the same functional group and general formula in which successive members differ by CH₂; chemical properties are similar and physical properties change gradually.'],
  ['che-organic-principles', 3, 'List the types of isomerism.', 'Structural: chain, position, functional, metamerism and tautomerism. Stereo: geometrical (cis–trans) and optical.'],
  ['che-organic-principles', 3, 'What is needed for optical isomerism and what is a racemic mixture?', 'A chiral centre (a carbon with four different groups). Enantiomers rotate plane-polarised light equally in opposite directions; an equimolar mixture is a racemic mixture and is optically inactive.'],
  ['che-organic-principles', 4, 'State the main IUPAC naming rules.', 'Choose the longest chain containing the principal functional group, number it to give that group the lowest locant, and list substituents alphabetically.'],
  ['che-organic-principles', 5, 'Compare homolytic and heterolytic fission and the stability of intermediates.', 'Homolytic fission gives free radicals; heterolytic gives a carbocation and a carbanion. Carbocation and radical stability: 3° > 2° > 1° > methyl. Carbanion stability is the reverse.'],
  ['che-organic-principles', 6, 'What are electrophiles and nucleophiles? Give examples.', 'Electrophiles are electron deficient (H⁺, NO₂⁺, carbocations, AlCl₃, BF₃). Nucleophiles are electron rich (OH⁻, CN⁻, NH₃, H₂O, ROH).'],
  ['che-organic-principles', 7, 'Describe the inductive, resonance and hyperconjugation effects.', 'Inductive: permanent polarisation through σ bonds, fading with distance (−I: NO₂, CN, halogens; +I: alkyl). Resonance: delocalisation of π electrons. Hyperconjugation: σ(C–H) electrons overlapping an adjacent π system or empty p orbital, more with more α-hydrogens.'],
  ['che-organic-principles', 8, 'What are the main types of organic reactions?', 'Substitution, addition, elimination and rearrangement.'],

  // ---- Hydrocarbons ----
  ['che-hydrocarbons', 0, 'Give the general formulae of alkanes, alkenes and alkynes.', 'CₙH₂ₙ₊₂, CₙH₂ₙ and CₙH₂ₙ₋₂.'],
  ['che-hydrocarbons', 1, 'Compare the staggered and eclipsed conformations of ethane.', 'Staggered is the most stable (least repulsion); eclipsed is the least stable, about 12.5 kJ mol⁻¹ higher in energy (torsional strain).'],
  ['che-hydrocarbons', 1, 'Describe the mechanism of free radical halogenation of alkanes.', 'Initiation (X₂ → 2X• by light/heat), propagation (X• + RH → R• + HX; R• + X₂ → RX + X•) and termination (radicals combine). Reactivity: F₂ > Cl₂ > Br₂, and 3° H > 2° H > 1° H.'],
  ['che-hydrocarbons', 2, 'How does electrophilic addition to alkenes proceed and what are the geometrical isomers of but-2-ene?', 'The electrophile attacks the π bond to give a carbocation, which the nucleophile then captures. But-2-ene has cis and trans isomers; trans is usually more stable with the higher melting point.'],
  ['che-hydrocarbons', 3, 'State Markovnikov’s rule and the peroxide (Kharasch) effect.', 'The negative part of HX adds to the carbon with fewer hydrogens (propene + HBr → 2-bromopropane). With peroxides, HBr alone adds the opposite way (anti-Markovnikov, free radical), giving 1-bromopropane.'],
  ['che-hydrocarbons', 3, 'What does ozonolysis of an alkene give?', 'Alkene + O₃ forms an ozonide, which with Zn/H₂O gives aldehydes or ketones; the products show where the double bond was.'],
  ['che-hydrocarbons', 4, 'Why are terminal alkynes acidic, and what are the key reactions of ethyne?', 'The sp C–H bond is more acidic than sp² or sp³ ones, so terminal alkynes react with sodamide or ammoniacal AgNO₃. Hydration (HgSO₄/H₂SO₄) gives ethanal; passing through a red-hot iron tube trimerises it to benzene.'],
  ['che-hydrocarbons', 5, 'What makes a compound aromatic?', 'It is planar, cyclic and fully conjugated with (4n + 2) π electrons (Hückel rule). Benzene has equal C–C bonds of 139 pm and a resonance energy of about 150 kJ mol⁻¹.'],
  ['che-hydrocarbons', 6, 'Give the key electrophilic substitution reactions of benzene.', 'Nitration: conc. HNO₃/H₂SO₄ (electrophile NO₂⁺). Halogenation: Cl₂ or Br₂ with FeCl₃/FeBr₃. Friedel–Crafts alkylation and acylation: RCl or RCOCl with anhydrous AlCl₃. Sulphonation: fuming H₂SO₄.'],
  ['che-hydrocarbons', 7, 'Which groups direct ortho/para and which direct meta?', 'Ortho/para directing and activating: –OH, –NH₂, –OR, –R. Meta directing and deactivating: –NO₂, –CN, –CHO, –COOH, –SO₃H. Halogens are deactivating but ortho/para directing.'],

  // ---- Organic Compounds Containing Halogens ----
  ['che-halogen-compounds', 0, 'What are the best methods of making alkyl halides from alcohols?', 'SOCl₂ is best (the by-products SO₂ and HCl escape as gases), also PCl₅, PCl₃ and HX with ZnCl₂.'],
  ['che-halogen-compounds', 0, 'What are the Finkelstein, Swarts and Sandmeyer reactions?', 'Finkelstein: RCl/RBr + NaI in dry acetone → RI. Swarts: RCl/RBr + AgF or Hg₂F₂ → RF. Sandmeyer: ArN₂⁺ + CuCl/HCl (or CuBr/HBr) → ArCl (ArBr).'],
  ['che-halogen-compounds', 0, 'What are the Wurtz and Wurtz–Fittig reactions?', 'Wurtz: 2R–X + 2Na (dry ether) → R–R. Wurtz–Fittig: aryl halide + alkyl halide + 2Na → alkylbenzene.'],
  ['che-halogen-compounds', 0, 'How is a Grignard reagent made and what does it do with water?', 'R–X + Mg in dry ether gives RMgX. Water destroys it, forming the alkane R–H.'],
  ['che-halogen-compounds', 1, 'How does the C–X bond vary and what is the reactivity order of alkyl halides?', 'C–X is polar with the carbon δ+. Bond length increases C–F < C–Cl < C–Br < C–I and bond strength decreases, so reactivity is R–I > R–Br > R–Cl > R–F.'],
  ['che-halogen-compounds', 2, 'Compare SN1 and SN2 reactions.', 'SN2: one step, rate = k[RX][Nu], inversion of configuration, 1° > 2° > 3°. SN1: two steps via a carbocation, rate = k[RX], racemisation, 3° > 2° > 1°, favoured by polar protic solvents.'],
  ['che-halogen-compounds', 2, 'What is Saytzeff’s rule?', 'In dehydrohalogenation with alcoholic KOH, the more substituted (more stable) alkene is the major product. Aqueous KOH gives substitution instead.'],
  ['che-halogen-compounds', 2, 'Why are aryl halides less reactive towards nucleophilic substitution?', 'The C–X carbon is sp² hybridised and the lone pair on X is in resonance with the ring, giving partial double-bond character; also the phenyl cation is unstable. Nitro groups at ortho and para positions make substitution possible.'],
  ['che-halogen-compounds', 3, 'How is chloroform stored and why? What is carbon tetrachloride used for?', 'In dark bottles filled to the brim, because air and light oxidise it to poisonous phosgene (COCl₂). CCl₄ is a solvent and was used in fire extinguishers; it depletes ozone.'],
  ['che-halogen-compounds', 3, 'What are the environmental problems of freons and DDT?', 'Freons (CFCs) release chlorine radicals that destroy stratospheric ozone. DDT is non-biodegradable and accumulates along food chains (biomagnification), harming birds.'],

  // ---- Alcohols, Phenols and Ethers ----
  ['che-alcohols-phenols-ethers', 0, 'How does the Lucas test distinguish alcohols?', 'ZnCl₂ + conc. HCl: tertiary alcohols turn cloudy immediately, secondary after about 5 minutes, primary give no reaction at room temperature.'],
  ['che-alcohols-phenols-ethers', 0, 'What products do primary, secondary and tertiary alcohols give on oxidation?', 'Primary → aldehyde (with PCC) or carboxylic acid (strong oxidants). Secondary → ketone. Tertiary alcohols resist oxidation.'],
  ['che-alcohols-phenols-ethers', 0, 'How is ethanol made industrially, and why is methanol dangerous?', 'Ethanol by fermentation of sugars with zymase (from yeast), or hydration of ethene. Methanol is oxidised in the body to methanal and methanoic acid, causing blindness and death.'],
  ['che-alcohols-phenols-ethers', 1, 'What does conc. H₂SO₄ do to ethanol at 443 K and at 413 K?', 'At 443 K it dehydrates to ethene; at 413 K (excess alcohol) it gives diethyl ether. The ease of dehydration is 3° > 2° > 1°.'],
  ['che-alcohols-phenols-ethers', 2, 'Why is phenol more acidic than ethanol?', 'The phenoxide ion is stabilised by resonance with the ring. Electron-withdrawing groups (–NO₂) raise acidity further (picric acid is a strong acid); electron-donating groups lower it.'],
  ['che-alcohols-phenols-ethers', 2, 'What happens when phenol reacts with bromine water and with nitric acid?', 'Bromine water gives a white precipitate of 2,4,6-tribromophenol. Dilute HNO₃ gives o- and p-nitrophenol; conc. HNO₃ gives 2,4,6-trinitrophenol (picric acid).'],
  ['che-alcohols-phenols-ethers', 2, 'How is phenol detected?', 'Neutral ferric chloride gives a violet colour.'],
  ['che-alcohols-phenols-ethers', 3, 'What are the Reimer–Tiemann and Kolbe reactions?', 'Reimer–Tiemann: phenol + CHCl₃ + NaOH → salicylaldehyde. Kolbe: sodium phenoxide + CO₂ (400 K, 4–7 atm), then H⁺ → salicylic acid (the source of aspirin).'],
  ['che-alcohols-phenols-ethers', 4, 'What is Williamson’s ether synthesis?', 'R–ONa + R′–X → R–O–R′ (SN2). Use a primary alkyl halide, since secondary and tertiary halides eliminate to alkenes.'],
  ['che-alcohols-phenols-ethers', 4, 'Why do ethers boil lower than isomeric alcohols, and how do they react with HI?', 'Ethers cannot form hydrogen bonds with themselves. HI cleaves them into an alkyl iodide and an alcohol (or phenol). Ethers form explosive peroxides on standing in air.'],

  // ---- Aldehydes and Ketones ----
  ['che-aldehydes-ketones', 0, 'What is the structure of the carbonyl group and how does nucleophilic addition proceed?', 'The carbonyl carbon is sp² and planar with a δ+ charge. The nucleophile attacks the carbon, forming a tetrahedral alkoxide that is then protonated.'],
  ['che-aldehydes-ketones', 0, 'Name reactions that make aldehydes and ketones.', 'Rosenmund (RCOCl, H₂/Pd–BaSO₄ → RCHO), Stephen (RCN, SnCl₂/HCl → RCHO), Etard (toluene, CrO₂Cl₂ → benzaldehyde) and Friedel–Crafts acylation (aromatic ketones).'],
  ['che-aldehydes-ketones', 1, 'Why are aldehydes more reactive than ketones in nucleophilic addition?', 'Less steric hindrance, and ketones have two electron-donating alkyl groups reducing the carbon’s positive charge. Methanal is the most reactive; aromatic aldehydes are less reactive because of resonance.'],
  ['che-aldehydes-ketones', 2, 'What do HCN, NH₂OH and 2,4-DNP give with carbonyl compounds?', 'HCN gives a cyanohydrin; NH₂OH an oxime; 2,4-dinitrophenylhydrazine an orange-yellow 2,4-DNP derivative (a test for the carbonyl group).'],
  ['che-aldehydes-ketones', 2, 'What alcohols do Grignard reagents form with methanal, other aldehydes and ketones?', 'Methanal → primary alcohol; other aldehydes → secondary alcohols; ketones → tertiary alcohols.'],
  ['che-aldehydes-ketones', 3, 'How do Clemmensen and Wolff–Kishner reductions differ?', 'Both reduce C=O to CH₂. Clemmensen uses Zn–Hg/conc. HCl (acidic); Wolff–Kishner uses NH₂NH₂ then KOH in ethylene glycol on heating (basic).'],
  ['che-aldehydes-ketones', 4, 'Describe the aldol condensation.', 'Aldehydes or ketones with α-hydrogens and dilute NaOH give a β-hydroxy carbonyl compound (aldol), which on heating loses water to form an α,β-unsaturated carbonyl compound.'],
  ['che-aldehydes-ketones', 5, 'What is the Cannizzaro reaction?', 'Aldehydes with no α-hydrogen (HCHO, benzaldehyde) in conc. NaOH disproportionate into an alcohol and a carboxylate salt.'],
  ['che-aldehydes-ketones', 5, 'Which compounds give the iodoform test?', 'Methyl ketones (CH₃CO–) and compounds oxidised to them, such as ethanol and propan-2-ol, give a yellow precipitate of CHI₃ with I₂/NaOH. Methanol does not.'],
  ['che-aldehydes-ketones', 6, 'How can aldehydes be distinguished from ketones?', 'Aldehydes reduce Tollens’ reagent (silver mirror) and Fehling’s solution (red-brown Cu₂O; aliphatic aldehydes only) and turn Schiff’s reagent pink. Ketones do not.'],

  // ---- Carboxylic Acids ----
  ['che-carboxylic-acids', 0, 'Why are carboxylic acids more acidic than phenols and alcohols?', 'The carboxylate ion is stabilised by resonance between two equivalent oxygens. Order: RCOOH > H₂CO₃ > phenol > H₂O > alcohol. Acids liberate CO₂ from NaHCO₃.'],
  ['che-carboxylic-acids', 0, 'How do substituents change acid strength?', 'Electron-withdrawing groups increase it (FCH₂COOH > ClCH₂COOH > CH₃COOH) and electron-donating groups decrease it. Methanoic acid is stronger than ethanoic; benzoic acid is stronger than ethanoic acid.'],
  ['che-carboxylic-acids', 0, 'Why do carboxylic acids have high boiling points?', 'They form hydrogen-bonded dimers, even in the vapour phase and in non-polar solvents. The first four members mix with water.'],
  ['che-carboxylic-acids', 1, 'How can carboxylic acids be prepared?', 'Oxidation of primary alcohols or aldehydes; hydrolysis of nitriles or amides; Grignard reagent + CO₂; side-chain oxidation of alkylbenzenes with KMnO₄ (gives benzoic acid).'],
  ['che-carboxylic-acids', 1, 'What are the main reactions of carboxylic acids?', 'Fischer esterification (with alcohol and conc. H₂SO₄, reversible); acyl chloride formation with SOCl₂/PCl₅; amide from NH₃; decarboxylation of the sodium salt with soda lime gives an alkane with one fewer carbon.'],
  ['che-carboxylic-acids', 1, 'What is the Hell–Volhard–Zelinsky reaction?', 'Carboxylic acids with α-hydrogens react with Br₂ and red phosphorus to give α-bromo acids.'],
  ['che-carboxylic-acids', 1, 'How are carboxylic acids reduced?', 'LiAlH₄ or diborane reduces them to primary alcohols; NaBH₄ does not.'],
  ['che-carboxylic-acids', 1, 'What is Kolbe electrolysis?', 'Electrolysis of a sodium salt of a carboxylic acid gives an alkane at the anode: 2RCOO⁻ → R–R + 2CO₂.'],
  ['che-carboxylic-acids', 1, 'What is saponification and what are esters used for?', 'Hydrolysis of an ester with NaOH gives the alcohol and the sodium salt of the acid (soap from fats). Esters have fruity smells and are used in flavours and perfumes.'],
  ['che-carboxylic-acids', 1, 'Why does formic acid reduce Tollens’ reagent?', 'Methanoic acid contains an aldehyde group (H–CO–OH), unlike other carboxylic acids.'],

  // ---- Organic Compounds Containing Nitrogen ----
  ['che-nitrogen-compounds', 0, 'How are amines classified and what is their structure?', 'Primary (R–NH₂), secondary (R₂NH) and tertiary (R₃N). Nitrogen is sp³ hybridised with a lone pair, giving a pyramidal shape with C–N–C about 108°.'],
  ['che-nitrogen-compounds', 0, 'How are amines prepared by reduction and by Hofmann bromamide degradation?', 'Nitro compounds are reduced (Sn/HCl or H₂/Pd) to amines. Hofmann: RCONH₂ + Br₂ + 4NaOH → RNH₂ + Na₂CO₃ + 2NaBr + 2H₂O, giving an amine with one carbon fewer.'],
  ['che-nitrogen-compounds', 0, 'What is Gabriel phthalimide synthesis?', 'Potassium phthalimide + alkyl halide, then alkaline hydrolysis, gives pure primary aliphatic amines. It fails for aromatic amines because aryl halides do not undergo nucleophilic substitution.'],
  ['che-nitrogen-compounds', 1, 'What is the order of basic strength of methylamines and ethylamines in water?', '(CH₃)₂NH > CH₃NH₂ > (CH₃)₃N > NH₃; and (C₂H₅)₂NH > (C₂H₅)₃N > C₂H₅NH₂ > NH₃, from the balance of the +I effect, solvation and steric hindrance.'],
  ['che-nitrogen-compounds', 1, 'Why is aniline a weaker base than aliphatic amines?', 'Its lone pair is delocalised into the benzene ring by resonance. Electron-donating groups increase basicity and electron-withdrawing groups decrease it.'],
  ['che-nitrogen-compounds', 1, 'How is aniline nitrated, and why must it be acetylated first?', 'Direct nitration in acid forms the anilinium ion, giving meta products and oxidation. Protect the –NH₂ by acetylation to acetanilide, nitrate, then hydrolyse. Bromine water gives 2,4,6-tribromoaniline directly.'],
  ['che-nitrogen-compounds', 2, 'What is the Hinsberg test?', 'With benzenesulphonyl chloride: primary amines give a sulphonamide that dissolves in alkali; secondary amines give one that is insoluble; tertiary amines do not react.'],
  ['che-nitrogen-compounds', 2, 'What are the carbylamine test and the action of nitrous acid on primary amines?', 'Primary amines + CHCl₃ + alcoholic KOH give a foul-smelling isocyanide. Nitrous acid converts aliphatic primary amines to alcohols with N₂ bubbles, and aromatic ones at 273–278 K to diazonium salts.'],
  ['che-nitrogen-compounds', 3, 'How can the diazonium group be replaced?', 'Sandmeyer (CuCl/HCl, CuBr/HBr, CuCN), Gattermann (Cu powder with HX), KI → Ar–I, HBF₄ then heat → Ar–F, H₃PO₂ → Ar–H and warm water → phenol.'],
  ['che-nitrogen-compounds', 3, 'What are azo coupling reactions?', 'A diazonium salt couples with phenols (alkaline medium) or aromatic amines (weakly acidic medium) at the para position to form coloured azo dyes.'],

  // ---- Biomolecules ----
  ['che-biomolecules', 0, 'How are carbohydrates classified and which sugars are reducing?', 'Monosaccharides (glucose, fructose), oligosaccharides (sucrose, maltose, lactose) and polysaccharides (starch, cellulose, glycogen). Glucose, fructose, maltose and lactose are reducing; sucrose is not.'],
  ['che-biomolecules', 0, 'What is the structure of glucose?', 'An aldohexose (C₆H₁₂O₆) that exists mainly in the cyclic pyranose form; the α and β anomers differ at C-1 and interconvert by mutarotation. It does not give Schiff’s test or the NaHSO₃ addition.'],
  ['che-biomolecules', 0, 'What are sucrose, maltose and lactose made of?', 'Sucrose: α-D-glucose + β-D-fructose (1,2 link; hydrolysis gives invert sugar). Maltose: two glucose units (α-1,4). Lactose: glucose + galactose.'],
  ['che-biomolecules', 0, 'Compare starch, cellulose and glycogen.', 'Starch (α-glucose): amylose (unbranched) and amylopectin (branched). Cellulose: β-glucose chains that humans cannot digest. Glycogen: highly branched animal starch.'],
  ['che-biomolecules', 1, 'What are amino acids and peptide bonds?', 'Amino acids exist as zwitterions (R–CH(NH₃⁺)COO⁻). A peptide bond is the –CO–NH– amide link formed by condensation. Glycine is the only optically inactive α-amino acid.'],
  ['che-biomolecules', 2, 'Describe the four levels of protein structure and denaturation.', 'Primary: amino acid sequence. Secondary: α-helix or β-pleated sheet (hydrogen bonds). Tertiary: folding of the chain. Quaternary: arrangement of subunits (haemoglobin). Denaturation destroys secondary and tertiary structure but not the primary (a boiled egg).'],
  ['che-biomolecules', 3, 'What are the features of enzymes?', 'Protein biocatalysts, highly specific (lock-and-key), working best at about 310 K and an optimum pH, and slowed by inhibitors.'],
  ['che-biomolecules', 4, 'Name the vitamin classes and some deficiency diseases.', 'Fat soluble: A, D, E, K; water soluble: B complex and C. A: night blindness; B₁: beri-beri; C: scurvy; D: rickets; K: poor clotting; B₁₂: pernicious anaemia.'],
  ['che-biomolecules', 5, 'Compare DNA and RNA.', 'A nucleotide = base + sugar + phosphate. DNA: deoxyribose, bases A, G, C, T, double helix with A=T (2 H bonds) and G≡C (3 H bonds). RNA: ribose, uracil replaces thymine, usually single stranded (mRNA, tRNA, rRNA).'],
  ['che-biomolecules', 6, 'Name the types of hormones.', 'Steroid hormones (cortisol, testosterone, oestrogen), polypeptide hormones (insulin, glucagon) and amino acid derivatives (thyroxine, adrenaline).'],

  // ---- Principles Related to Practical Chemistry ----
  ['che-practical-chemistry', 0, 'Why is the sodium extract boiled with conc. HNO₃ before testing for halogens?', 'To decompose any NaCN and Na₂S, which would otherwise give a precipitate with AgNO₃ and interfere.'],
  ['che-practical-chemistry', 1, 'Which simple tests identify functional groups?', 'Unsaturation: Baeyer’s reagent or bromine water decolourised. Carboxylic acid: effervescence with NaHCO₃. Phenol: neutral FeCl₃ violet. Carbonyl: 2,4-DNP. Aldehyde: Tollens’. Primary amine: carbylamine.'],
  ['che-practical-chemistry', 2, 'How is Mohr’s salt prepared and why is dilute H₂SO₄ added?', 'Equimolar FeSO₄ and (NH₄)₂SO₄ are crystallised together from solution to give FeSO₄·(NH₄)₂SO₄·6H₂O. The acid prevents hydrolysis and oxidation of Fe²⁺.'],
  ['che-practical-chemistry', 3, 'Which indicators suit which acid–base titrations?', 'Phenolphthalein (pH 8.3–10) for weak acid–strong base and strong–strong; methyl orange (pH 3.1–4.4) for strong acid–weak base.'],
  ['che-practical-chemistry', 4, 'Why is KMnO₄ titrated in dilute H₂SO₄ and not HCl or HNO₃?', 'KMnO₄ oxidises HCl to Cl₂, and HNO₃ is itself an oxidiser. KMnO₄ acts as its own indicator (permanent pink end point). Oxalic acid is titrated warm at 60–70 °C.'],
  ['che-practical-chemistry', 5, 'Which tests identify common anions?', 'CO₃²⁻: dilute acid gives CO₂ turning lime water milky. S²⁻: H₂S, black with lead acetate. Cl⁻: conc. H₂SO₄ gives HCl fumes. NO₃⁻: brown ring test. SO₄²⁻: white BaSO₄ insoluble in HCl.'],
  ['che-practical-chemistry', 5, 'What are the group reagents for cation analysis?', 'Group I: dilute HCl (Pb²⁺, Ag⁺, Hg₂²⁺). II: H₂S in acid (Cu²⁺, Pb²⁺). III: NH₄Cl + NH₄OH (Fe³⁺, Al³⁺). IV: H₂S in alkali (Zn²⁺, Mn²⁺, Ni²⁺, Co²⁺). V: (NH₄)₂CO₃ (Ba²⁺, Sr²⁺, Ca²⁺). VI: Mg²⁺. NH₄⁺ is the zero group.'],
  ['che-practical-chemistry', 6, 'What is the standard enthalpy of neutralisation of a strong acid with a strong base?', 'About −57 kJ mol⁻¹, because it is just H⁺ + OH⁻ → H₂O. Weak acids or bases give less, since some energy ionises them.'],
  ['che-practical-chemistry', 7, 'Compare lyophilic and lyophobic sols.', 'Lyophilic (starch, gelatin): solvent loving, stable and reversible. Lyophobic (As₂S₃, Fe(OH)₃): need a stabiliser and are irreversible. The Hardy–Schulze rule says the oppositely charged ion of higher valence coagulates best.'],
  ['che-practical-chemistry', 8, 'What happens in the reaction of iodide ions with hydrogen peroxide?', 'H₂O₂ + 2I⁻ + 2H⁺ → I₂ + 2H₂O. The rate depends on [H₂O₂] and [I⁻]; starch shows the iodine formed as blue, and thiosulphate can be used to time it.'],
];

export const CHEMISTRY_FLASHCARDS_2 = buildBatch(ROWS);
