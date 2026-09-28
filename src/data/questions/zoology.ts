/**
 * Seed practice questions — Zoology (spec Sections 33–34).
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

const SUBJECT: Subject = 'zoology';

const ROWS: Row[] = [
  // ---- Digestion and Absorption (15) ----
  [
    'zoo-dig-01', 'Human Physiology', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'easy',
    'The hardest substance in the human body is',
    ['Bone', 'Enamel', 'Dentine', 'Cartilage'], 1,
    'Tooth enamel, made of hydroxyapatite, is the hardest biological material.',
    'Enamel',
  ],
  [
    'zoo-dig-02', 'Human Physiology', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'easy',
    'Pepsin digests',
    ['Carbohydrates', 'Proteins', 'Fats', 'Nucleic acids'], 1,
    'Pepsin, secreted by gastric chief cells, breaks proteins into peptides in the acidic stomach.',
    'Gastric digestion',
  ],
  [
    'zoo-dig-03', 'Human Physiology', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'medium',
    'The pH of human gastric juice is approximately',
    ['7.4', '1.5–2.0', '6.8', '8.5'], 1,
    'HCl secreted by parietal cells makes the stomach strongly acidic, activating pepsin.',
    'Gastric pH',
  ],
  [
    'zoo-dig-04', 'Human Physiology', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'easy',
    'Bile juice is produced by the',
    ['Gall bladder', 'Liver', 'Pancreas', 'Stomach'], 1,
    'The liver secretes bile, which is stored and concentrated in the gall bladder.',
    'Bile production',
  ],
  [
    'zoo-dig-05', 'Human Physiology', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'medium',
    'Trypsinogen is activated to trypsin by',
    ['Enterokinase', 'Pepsin', 'HCl', 'Secretin'], 0,
    'Enterokinase of the intestinal mucosa converts trypsinogen into active trypsin.',
    'Pancreatic enzyme activation',
  ],
  [
    'zoo-dig-06', 'Human Physiology', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'easy',
    'The end products of carbohydrate digestion are',
    ['Disaccharides', 'Monosaccharides', 'Polysaccharides', 'Glycerol'], 1,
    'Starch and disaccharides are broken down to glucose, fructose and galactose.',
    'Carbohydrate digestion',
  ],
  [
    'zoo-dig-07', 'Human Physiology', 'Digestion and Absorption', 'Absorption and assimilation', 'medium',
    'Absorption of digested food occurs mainly in the',
    ['Stomach', 'Duodenum', 'Ileum', 'Colon'], 2,
    'The ileum has millions of villi and microvilli giving a huge surface area for absorption.',
    'Site of absorption',
  ],
  [
    'zoo-dig-08', 'Human Physiology', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'easy',
    'The dental formula of an adult human is',
    ['2123/2123', '2102/2102', '2122/2122', '3123/3123'], 0,
    'Each jaw quadrant has 2 incisors, 1 canine, 2 premolars and 3 molars: 32 teeth in total.',
    'Dental formula',
  ],
  // verify: Brunner's glands detail — confirm it survives in the rationalized NCERT before keeping.
  [
    'zoo-dig-09', 'Human Physiology', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'medium',
    "Brunner's glands, which secrete alkaline mucus, are found in the",
    ['Stomach', 'Duodenum', 'Ileum', 'Oesophagus'], 1,
    'Their mucus protects the duodenal wall from acidic chyme arriving from the stomach.',
    "Brunner's glands",
  ],
  [
    'zoo-dig-10', 'Human Physiology', 'Digestion and Absorption', 'Disorders of the digestive system', 'easy',
    'Jaundice is caused by the accumulation of',
    ['Cholesterol', 'Bilirubin', 'Urea', 'Glucose'], 1,
    'Excess bilirubin (from haemoglobin breakdown) that the liver cannot excrete yellows the skin and eyes.',
    'Jaundice',
  ],
  [
    'zoo-dig-11', 'Human Physiology', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'medium',
    'The hormone that stimulates the secretion of HCl in the stomach is',
    ['Secretin', 'Gastrin', 'CCK', 'Insulin'], 1,
    'Gastrin, released by G-cells, acts on parietal cells to secrete hydrochloric acid.',
    'Gastric hormones',
  ],
  [
    'zoo-dig-12', 'Human Physiology', 'Digestion and Absorption', 'Absorption and assimilation', 'easy',
    'Villi in the small intestine serve to',
    ['Secrete enzymes', 'Increase the surface area for absorption', 'Push food forward', 'Kill bacteria'], 1,
    'Their folded structure with microvilli enormously expands the absorptive surface.',
    'Villi function',
  ],
  [
    'zoo-dig-13', 'Human Physiology', 'Digestion and Absorption', 'Absorption and assimilation', 'medium',
    'Absorbed fats are transported from the intestine as',
    ['Micelles', 'Chylomicrons', 'Lipoproteins in blood directly', 'Glycerol only'], 1,
    'Fatty acids and glycerol are reassembled into triglycerides and packed into chylomicrons entering the lacteals.',
    'Fat absorption',
  ],
  [
    'zoo-dig-14', 'Human Physiology', 'Digestion and Absorption', 'Alimentary canal and digestive glands', 'easy',
    'The largest gland in the human body is the',
    ['Pancreas', 'Liver', 'Thyroid', 'Salivary gland'], 1,
    'The liver weighs about 1.5 kg in an adult and performs digestive, metabolic and detoxifying roles.',
    'Liver',
  ],
  [
    'zoo-dig-15', 'Human Physiology', 'Digestion and Absorption', 'Digestion of carbohydrates, proteins and fats', 'medium',
    'Succus entericus refers to',
    ['Gastric juice', 'Intestinal juice', 'Pancreatic juice', 'Bile'], 1,
    'It is the alkaline secretion of the intestinal glands containing maltase, peptidases and lipase.',
    'Intestinal juice',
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
  // ---- Human Reproduction (15) ----
  [
    'zoo-hrp-01', 'Human Physiology', 'Human Reproduction', 'Male and female reproductive systems', 'easy',
    'Spermatogenesis takes place in the',
    ['Seminiferous tubules', 'Epididymis', 'Vas deferens', 'Prostate gland'], 0,
    'Sperm are produced in the seminiferous tubules of the testes.',
    'Site of spermatogenesis',
  ],
  [
    'zoo-hrp-02', 'Human Physiology', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'easy',
    'In humans, fertilisation normally occurs in the',
    ['Uterus', 'Ampulla of the fallopian tube', 'Ovary', 'Cervix'], 1,
    'The ampullary-isthmic junction of the fallopian tube is the usual site of sperm–egg fusion.',
    'Site of fertilisation',
  ],
  [
    'zoo-hrp-03', 'Human Physiology', 'Human Reproduction', 'Menstrual cycle', 'medium',
    'The corpus luteum secretes mainly',
    ['Oestrogen only', 'Progesterone', 'FSH', 'Oxytocin'], 1,
    'After ovulation, the corpus luteum produces progesterone to maintain the endometrium.',
    'Corpus luteum',
  ],
  [
    'zoo-hrp-04', 'Human Physiology', 'Human Reproduction', 'Menstrual cycle', 'easy',
    'In a typical 28-day menstrual cycle, ovulation occurs around day',
    ['1', '7', '14', '28'], 2,
    'The LH surge triggers ovulation mid-cycle, about 14 days before the next menstruation.',
    'Ovulation timing',
  ],
  [
    'zoo-hrp-05', 'Human Physiology', 'Human Reproduction', 'Gametogenesis: spermatogenesis and oogenesis', 'medium',
    'In human oogenesis, the first meiotic division is completed',
    ['Before birth', 'Just before ovulation', 'After fertilisation', 'At puberty onset'], 1,
    'The primary oocyte, arrested in prophase I since foetal life, completes meiosis I just before ovulation.',
    'Meiosis in oogenesis',
  ],
  [
    'zoo-hrp-06', 'Human Physiology', 'Human Reproduction', 'Gametogenesis: spermatogenesis and oogenesis', 'easy',
    'The male gamete in humans is the',
    ['Ovum', 'Sperm', 'Zygote', 'Morula'], 1,
    'The sperm is the haploid male gamete produced by spermatogenesis.',
    'Male gamete',
  ],
  [
    'zoo-hrp-07', 'Human Physiology', 'Human Reproduction', 'Gametogenesis: spermatogenesis and oogenesis', 'medium',
    'The acrosome of a sperm helps it to',
    ['Swim faster', 'Penetrate the egg coverings', 'Produce energy', 'Divide'], 1,
    'The acrosome releases hyaluronidase and other enzymes that digest the corona radiata and zona pellucida.',
    'Acrosome function',
  ],
  [
    'zoo-hrp-08', 'Human Physiology', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'easy',
    'The placenta',
    ['Produces the ovum', 'Facilitates exchange of materials between mother and foetus', 'Secretes testosterone', 'Stores urine'], 1,
    'It allows diffusion of nutrients, gases and wastes while keeping the two blood supplies separate.',
    'Placenta function',
  ],
  [
    'zoo-hrp-09', 'Human Physiology', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'medium',
    'Human chorionic gonadotropin (hCG) is secreted by the',
    ['Ovary', 'Placenta (trophoblast)', 'Pituitary', 'Corpus luteum'], 1,
    'The trophoblast secretes hCG, which maintains the corpus luteum in early pregnancy and is the basis of pregnancy tests.',
    'hCG',
  ],
  [
    'zoo-hrp-10', 'Human Physiology', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'easy',
    'Parturition (childbirth) is induced by the hormone',
    ['Progesterone', 'Oxytocin', 'Oestrogen', 'Prolactin'], 1,
    'Oxytocin stimulates strong uterine contractions during labour.',
    'Parturition hormone',
  ],
  [
    'zoo-hrp-11', 'Human Physiology', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'medium',
    'The number of chromosomes in a human zygote is',
    ['23', '44', '46', '48'], 2,
    'Fusion of two haploid gametes (23 each) restores the diploid number 46.',
    'Zygote chromosome number',
  ],
  [
    'zoo-hrp-12', 'Human Physiology', 'Human Reproduction', 'Menstrual cycle', 'easy',
    'Menarche is the',
    ['First menstruation', 'Last menstruation', 'First ovulation', 'End of pregnancy'], 0,
    'It marks the beginning of reproductive maturity in females.',
    'Menarche',
  ],
  [
    'zoo-hrp-13', 'Human Physiology', 'Human Reproduction', 'Gametogenesis: spermatogenesis and oogenesis', 'medium',
    'Sertoli cells in the seminiferous tubules',
    ['Produce testosterone', 'Nourish the developing sperms', 'Store mature sperms', 'Secrete semen'], 1,
    'These nurse cells provide nutrition and support to developing germ cells.',
    'Sertoli cells',
  ],
  [
    'zoo-hrp-14', 'Human Physiology', 'Human Reproduction', 'Male and female reproductive systems', 'easy',
    'Leydig (interstitial) cells of the testes secrete',
    ['FSH', 'Testosterone', 'Progesterone', 'Inhibin'], 1,
    'Testosterone drives spermatogenesis and the development of male secondary sexual characters.',
    'Leydig cells',
  ],
  [
    'zoo-hrp-15', 'Human Physiology', 'Human Reproduction', 'Fertilisation, pregnancy and parturition', 'medium',
    'The blastocyst implants in the',
    ['Fallopian tube', 'Endometrium of the uterus', 'Ovary', 'Cervix'], 1,
    'About 7 days after fertilisation, the blastocyst embeds in the uterine endometrium.',
    'Implantation',
  ],
);

ROWS.push(
  // ---- Evolution (15) ----
  [
    'zoo-evo-01', 'Genetics and Evolution', 'Evolution', 'Darwinism and natural selection', 'easy',
    'The theory of natural selection was proposed by',
    ['Lamarck', 'Darwin', 'Mendel', 'Weismann'], 1,
    'Darwin (with Wallace) proposed that favourable variations are selected by nature.',
    'Natural selection',
  ],
  [
    'zoo-evo-02', 'Genetics and Evolution', 'Evolution', 'Darwinism and natural selection', 'easy',
    'The book "On the Origin of Species" was written by',
    ['Lamarck', 'Darwin', 'Mendel', 'Hugo de Vries'], 1,
    'Published in 1859, it presented the case for evolution by natural selection.',
    'Origin of Species',
  ],
  [
    'zoo-evo-03', 'Genetics and Evolution', 'Evolution', 'Theories of origin of life', 'medium',
    'The first cellular forms of life appeared on Earth about',
    ['200 million years ago', '2000 million years ago', '4000 million years ago', '4 million years ago'], 1,
    'Fossil and geochemical evidence places the first cells around 2 billion years ago.',
    'Origin of cellular life',
  ],
  [
    'zoo-evo-04', 'Genetics and Evolution', 'Evolution', 'Evidences of evolution', 'easy',
    'Homologous organs (e.g. forelimbs of vertebrates) provide evidence for',
    ['Convergent evolution', 'Common ancestry (divergent evolution)', 'Independent creation', 'Use and disuse'], 1,
    'The same basic bone pattern modified for different functions indicates descent from a common ancestor.',
    'Homologous organs',
  ],
  [
    'zoo-evo-05', 'Genetics and Evolution', 'Evolution', 'Evidences of evolution', 'medium',
    'Analogous organs, such as the wings of insects and birds, are an example of',
    ['Divergent evolution', 'Convergent evolution', 'Parallel mutation', 'Genetic drift'], 1,
    'Different structures evolved independently to serve the same function under similar pressures.',
    'Analogous organs',
  ],
  [
    'zoo-evo-06', 'Genetics and Evolution', 'Evolution', 'Theories of origin of life', 'easy',
    'According to Lamarck, the long neck of the giraffe evolved because of',
    ['Natural selection', 'Inheritance of acquired characters (use and disuse)', 'Mutation', 'Genetic drift'], 1,
    'Lamarck proposed that organs used more become stronger and the change is inherited.',
    'Lamarckism',
  ],
  [
    'zoo-evo-07', 'Genetics and Evolution', 'Evolution', 'Darwinism and natural selection', 'medium',
    'The Hardy–Weinberg principle describes',
    ['Genetic equilibrium in a population', 'The origin of mutations', 'Natural selection', 'Speciation'], 0,
    'Allele frequencies remain constant from generation to generation in the absence of evolutionary influences.',
    'Hardy–Weinberg equilibrium',
  ],
  [
    'zoo-evo-08', 'Genetics and Evolution', 'Evolution', 'Human evolution', 'easy',
    'The first human-like hominid, known to make tools, was',
    ['Australopithecus', 'Homo habilis', 'Homo erectus', 'Neanderthal man'], 1,
    'Homo habilis ("handy man") lived about 2 million years ago and fashioned stone tools.',
    'Homo habilis',
  ],
  [
    'zoo-evo-09', 'Genetics and Evolution', 'Evolution', 'Human evolution', 'medium',
    'Neanderthal man is characterised by',
    ['A cranial capacity of about 1400 cc', 'Living 2 million years ago', 'An erect posture never achieved', 'Origin in the Americas'], 0,
    'Neanderthals (about 100,000–40,000 years ago) had a brain size comparable to or larger than modern humans.',
    'Neanderthal man',
  ],
  [
    'zoo-evo-10', 'Genetics and Evolution', 'Evolution', 'Evidences of evolution', 'easy',
    'Palaeontology is the study of',
    ['Fossils', 'Birds', 'Cells', 'Embryos'], 0,
    'Fossils provide direct evidence of past life and evolutionary sequences.',
    'Palaeontology',
  ],
  [
    'zoo-evo-11', 'Genetics and Evolution', 'Evolution', 'Evidences of evolution', 'medium',
    'Archaeopteryx is considered a connecting link between',
    ['Fishes and amphibians', 'Reptiles and birds', 'Birds and mammals', 'Amphibians and reptiles'], 1,
    'It had reptilian teeth and claws along with feathered wings.',
    'Connecting link',
  ],
  [
    'zoo-evo-12', 'Genetics and Evolution', 'Evolution', 'Darwinism and natural selection', 'easy',
    'Adaptive radiation is best exemplified by',
    ["Darwin's finches on the Galápagos islands", 'Eye of mammals', 'Wings of bats', 'Leaves of cactus'], 0,
    'A common ancestor diversified into many species adapted to different niches.',
    'Adaptive radiation',
  ],
  [
    'zoo-evo-13', 'Genetics and Evolution', 'Evolution', 'Theories of origin of life', 'medium',
    'The Miller–Urey experiment demonstrated that',
    ['Life arose from pre-existing life', 'Organic molecules like amino acids can form from simple gases under early-Earth conditions', 'Cells evolved in the ocean first', 'Oxygen was abundant in the early atmosphere'], 1,
    'Electric sparks through CH₄, NH₃, H₂ and water vapour produced amino acids.',
    'Miller–Urey experiment',
  ],
  [
    'zoo-evo-14', 'Genetics and Evolution', 'Evolution', 'Evidences of evolution', 'easy',
    'Which of the following is a vestigial organ in humans?',
    ['Appendix', 'Heart', 'Liver', 'Kidney'], 0,
    'The vermiform appendix is a reduced structure with no significant digestive function in humans.',
    'Vestigial organs',
  ],
  [
    'zoo-evo-15', 'Genetics and Evolution', 'Evolution', 'Darwinism and natural selection', 'medium',
    'Industrial melanism in peppered moths is a classic demonstration of',
    ['Mutation pressure', 'Natural selection', 'Genetic drift', 'Artificial selection'], 1,
    'Dark moths survived better on soot-covered trees, shifting the population over generations.',
    'Industrial melanism',
  ],
);

export const ZOOLOGY_QUESTIONS: Question[] = buildQuestions();
