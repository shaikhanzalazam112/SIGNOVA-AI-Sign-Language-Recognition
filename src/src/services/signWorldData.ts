export type WorldRegion =
  | 'All'
  | 'Americas'
  | 'Europe'
  | 'Asia'
  | 'Middle East & Africa'
  | 'Oceania';

export type AlphabetHandedness = 'One-Handed' | 'Two-Handed' | 'Syllabic / Hybrid';

export interface SignLanguageProfile {
  id: string;
  code: string;
  name: string;
  nativeName: string;
  region: Exclude<WorldRegion, 'All'>;
  countries: string;
  family: string;
  originNote: string;
  alphabetType: AlphabetHandedness;
  signovaCompatibility: string;
  wordOrder: string;
  legalStatus: string;
  lon: number;
  lat: number;
  relatedIds: string[];
  keyFeatures: string[];
  culturalNotes: string;
  commonSigns: Array<{
    meaning: string;
    howToSign: string;
  }>;
}

export const WORLD_SIGN_LANGUAGES: SignLanguageProfile[] = [
  {
    id: 'asl',
    code: 'ASL',
    name: 'American Sign Language',
    nativeName: 'American Sign Language',
    region: 'Americas',
    countries: 'United States & Anglophone Canada',
    family: 'French Sign Language (LSF) Family',
    originNote:
      'Emerged in 1817 at the American School for the Deaf (Hartford, CT) by combining French Sign Language (LSF) brought by Laurent Clerc with local North American village sign languages.',
    alphabetType: 'One-Handed',
    signovaCompatibility:
      'Native SIGNOVA AI Target — Supported directly by Static ANN (24 static A–Z classes) and Temporal ANN (dynamic J & Z) using 21 single-hand landmarks.',
    wordOrder: 'Flexible Topic-Comment / SVO',
    legalStatus: 'Recognized in state/provincial education & accessibility statutes across US & Canada.',
    lon: -98,
    lat: 39,
    relatedIds: ['lsf', 'libras', 'sasl'],
    keyFeatures: [
      '26-letter one-handed manual alphabet (24 static handshapes + 2 motion letters J and Z).',
      'Heavy use of raised/furrowed eyebrows for Yes/No vs. Wh- questions.',
      'Closer linguistically to French Sign Language (LSF) than to British Sign Language (BSL).',
    ],
    culturalNotes:
      'Deaf culture centers around Deaf schools, Deaf clubs, Gallaudet University, and visual storytelling traditions including ASL poetry and ABC stories.',
    commonSigns: [
      { meaning: 'Hello', howToSign: 'Open B-hand touches temple/forehead and moves outward like a friendly salute.' },
      { meaning: 'Thank You', howToSign: 'Flat open hand touches chin/lips and extends forward toward the listener.' },
      { meaning: 'Please', howToSign: 'Flat palm circles clockwise gently on the center of the chest.' },
      { meaning: 'Learn', howToSign: 'Fingertips pull knowledge upward from flat non-dominant palm to the forehead.' },
    ],
  },
  {
    id: 'ipsl',
    code: 'IPSL / PSL',
    name: 'Indo-Pakistani Sign Language',
    nativeName: 'Pakistan & Indian Sign Language',
    region: 'Asia',
    countries: 'Pakistan, India & Bangladesh (regional variants)',
    family: 'Indo-Pakistani Sign Language Family (Indigenous)',
    originNote:
      'Developed indigenously across South Asia with major urban dialects in Karachi, Lahore, Delhi, and Mumbai, sharing strong core lexical overlap across borders.',
    alphabetType: 'Two-Handed',
    signovaCompatibility:
      'Two-handed fingerspelling system — extends beyond single-hand Static ANN and benefits from dual-hand 42-landmark tracking.',
    wordOrder: 'Subject–Object–Verb (SOV), mirroring spoken Urdu/Hindi clause structure',
    legalStatus: 'PSL standardized by FEPED/Deaf Reach; ISL standardized by ISLRTC (India).',
    lon: 72,
    lat: 26,
    relatedIds: ['bsl', 'csl'],
    keyFeatures: [
      'Two-handed fingerspelling alphabet influenced by British contact alongside indigenous South Asian root signs.',
      'Consistent SOV grammatical ordering with rich spatial verb agreement.',
      'Strong kinship terminology and culturally specific greeting/festival vocabulary across South Asia.',
    ],
    culturalNotes:
      'Pakistani Sign Language (PSL) and Indian Sign Language (ISL) share high mutual intelligibility in core vocabulary despite distinct regional city dialects.',
    commonSigns: [
      { meaning: 'Assalam-o-Alaikum / Hello', howToSign: 'Open flat hand raises cleanly near forehead in a respectful greeting sweep.' },
      { meaning: 'Shukriya / Thank You', howToSign: 'Dominant hand moves smoothly downward/forward from chin with gentle head nod.' },
      { meaning: 'Friend', howToSign: 'Index fingers link or hands clasp briefly in front of torso.' },
      { meaning: 'Student / Study', howToSign: 'Open palms held like a book while eyes glance downward.' },
    ],
  },
  {
    id: 'bsl',
    code: 'BSL',
    name: 'British Sign Language',
    nativeName: 'British Sign Language',
    region: 'Europe',
    countries: 'United Kingdom',
    family: 'BANZSL (British, Australian & New Zealand)',
    originNote:
      'Rooted in centuries-old British regional sign traditions documented since the 16th–17th centuries and Thomas Braidwood’s academy in Edinburgh (1760).',
    alphabetType: 'Two-Handed',
    signovaCompatibility:
      'Two-handed alphabet — mutually unintelligible with ASL despite both countries speaking English.',
    wordOrder: 'Topic–Comment / SOV tendencies',
    legalStatus: 'Legally recognized as an official language of Great Britain under the BSL Act 2022.',
    lon: -2,
    lat: 54,
    relatedIds: ['auslan', 'ipsl'],
    keyFeatures: [
      'Two-handed manual alphabet where vowels A–E–I–O–U map sequentially onto the 5 fingertips of the non-dominant hand.',
      'Minimal lexical overlap with ASL despite shared English spoken environment.',
      'Distinct lip-patterns (mouthings) accompany manual signs to disambiguate minimal pairs.',
    ],
    culturalNotes:
      'BSL forms the parent branch of BANZSL, sharing strong lexical kinship with Auslan (Australia) and NZSL (New Zealand).',
    commonSigns: [
      { meaning: 'Hello', howToSign: 'Flat hand sweeps away from temple/side of face.' },
      { meaning: 'Thank You', howToSign: 'Fingertips touch chin and move forward with palm facing upward.' },
      { meaning: 'Please', howToSign: 'Flat hand moves downward across chin/lips gently.' },
      { meaning: 'Name', howToSign: 'Two extended fingers tap sideways from brow outward.' },
    ],
  },
  {
    id: 'lsf',
    code: 'LSF',
    name: 'French Sign Language',
    nativeName: 'Langue des Signes Française',
    region: 'Europe',
    countries: 'France & Francophone Switzerland',
    family: 'French Sign Language (LSF) Family (Origin)',
    originNote:
      'Preserved and formalized in Paris during the 1760s–1780s by Abbé Charles-Michel de l’Épée, later influencing ASL, Libras, Irish SL, and Russian SL.',
    alphabetType: 'One-Handed',
    signovaCompatibility:
      'Historical ancestor of ASL’s one-handed A–Z alphabet; many static handshapes closely resemble ASL.',
    wordOrder: 'Time – Place – Subject – Action',
    legalStatus: 'Recognized as a full language by French law since 2005 (Loi Handicap).',
    lon: 2.3,
    lat: 47,
    relatedIds: ['asl', 'libras', 'lse'],
    keyFeatures: [
      'One-handed manual alphabet that directly inspired ASL’s fingerspelling.',
      'Uses structured chronological framing (establishing time and space before the verb).',
      'Rich iconic classifier system representing vehicles, people, and object shapes.',
    ],
    culturalNotes:
      'Every July, Deaf heritage celebrations in Paris honor the birthplace of formal Deaf education and Laurent Clerc’s transatlantic journey.',
    commonSigns: [
      { meaning: 'Bonjour', howToSign: 'Fingertips touch chin and move cleanly forward into open palm.' },
      { meaning: 'Merci', howToSign: 'Flat fingertips move from chin downward toward the listener.' },
      { meaning: 'Oui / Non', howToSign: 'Fist nods gently forward for Oui; pinched fingers close together for Non.' },
      { meaning: 'Apprendre', howToSign: 'Curved hand pulls inward from front space toward forehead.' },
    ],
  },
  {
    id: 'jsl',
    code: 'JSL',
    name: 'Japanese Sign Language',
    nativeName: '日本手話 (Nihon Shuwa)',
    region: 'Asia',
    countries: 'Japan',
    family: 'Japanese Sign Language Family',
    originNote:
      'Independent linguistic family developed around Kyoto/Osaka and Tokyo schools for the Deaf in the late 19th century, closely related to Korean & Taiwanese SL.',
    alphabetType: 'Syllabic / Hybrid',
    signovaCompatibility:
      'Uses 1-handed Hiragana/Katakana syllabary (yubimoji) plus visual Kanji-inspired compound handshapes.',
    wordOrder: 'Subject–Object–Verb (SOV)',
    legalStatus: 'Promoted through Japan’s Basic Act for Persons with Disabilities and Prefectural Sign Language Ordinances.',
    lon: 138,
    lat: 36,
    relatedIds: ['csl'],
    keyFeatures: [
      'Yubimoji fingerspelling encodes Japanese kana syllables rather than 26 Latin letters.',
      'Compound lexical signs occasionally trace Kanji stroke geometry in the air.',
      'Distinct male/female or honorific registers expressed through posture and facial grammar.',
    ],
    culturalNotes:
      'Nihon Shuwa (traditional Deaf-community JSL) differs structurally from Signed Japanese (Taiou Shuwa), which follows spoken Japanese word order.',
    commonSigns: [
      { meaning: 'Konnichiwa (Hello)', howToSign: 'Two index fingers bow inward slightly toward each other, then wave softly.' },
      { meaning: 'Arigatou (Thank You)', howToSign: 'Vertical knife-edge dominant hand chops lightly onto the back of the other flat hand, raising slightly like a sumo bow.' },
      { meaning: 'Tomodachi (Friend)', howToSign: 'Hands clasp horizontally in front of the chest.' },
      { meaning: 'Wakarimashita (Understood)', howToSign: 'Flat palm slides smoothly downward across the chest.' },
    ],
  },
  {
    id: 'dgs',
    code: 'DGS',
    name: 'German Sign Language',
    nativeName: 'Deutsche Gebärdensprache',
    region: 'Europe',
    countries: 'Germany & Luxembourg',
    family: 'German Sign Language Family',
    originNote:
      'Evolved independently from German Deaf community schools in Leipzig (1778) and Berlin with a distinct lexical base.',
    alphabetType: 'One-Handed',
    signovaCompatibility:
      'One-handed manual alphabet closely aligned with international 1-hand shapes plus dynamic Ä, Ö, Ü, and ß motions.',
    wordOrder: 'SOV (Verb-final in neutral clauses)',
    legalStatus: 'Legally recognized in Germany since 2002 (Behindertengleichstellungsgesetz).',
    lon: 10.4,
    lat: 51.1,
    relatedIds: ['lsf', 'lse'],
    keyFeatures: [
      'Includes dedicated motion strokes for German umlauts (Ä, Ö, Ü) and Eszett (ß).',
      'Heavy reliance on PAM (Person Agreement Marker) auxiliary sign to show who acts on whom.',
      'Regional lexicon diversity between Northern, Southern, and Bavarian variants.',
    ],
    culturalNotes:
      'DGS has thriving visual poetry, theater, and bilingual Deaf education networks across major German cities.',
    commonSigns: [
      { meaning: 'Hallo', howToSign: 'Open hand waves briskly outward near the ear/temple.' },
      { meaning: 'Danke', howToSign: 'Fingertips touch chin and arc downward cleanly.' },
      { meaning: 'Bitte', howToSign: 'Flat hand sweeps gently outward from chin.' },
      { meaning: 'Verstehen', howToSign: 'Flat hand rises toward temple with brow raise.' },
    ],
  },
  {
    id: 'auslan',
    code: 'Auslan',
    name: 'Australian Sign Language',
    nativeName: 'Auslan',
    region: 'Oceania',
    countries: 'Australia',
    family: 'BANZSL (British, Australian & New Zealand)',
    originNote:
      'Descended from 19th-century British and Irish sign languages brought to Sydney and Melbourne, diverging with unique Northern and Southern Australian dialects.',
    alphabetType: 'Two-Handed',
    signovaCompatibility:
      'Two-handed alphabet identical in structure to BSL; incompatible with single-hand ASL A–Z models without dual-hand adaptation.',
    wordOrder: 'Topic–Comment / Flexible SVO–SOV',
    legalStatus: 'Recognized by Australian Government as a community language (1987 National Policy on Languages).',
    lon: 134,
    lat: -25,
    relatedIds: ['bsl'],
    keyFeatures: [
      'Shares roughly 80%+ lexical similarity with BSL and New Zealand Sign Language (NZSL).',
      'Two-handed vowel pointing alphabet plus distinct Australian sports, geography, and wildlife lexicon.',
      'Two main regional dialects: Northern (NSW/QLD) and Southern (VIC/SA/WA/TAS).',
    ],
    culturalNotes:
      'The term "Auslan" was coined in the early 1980s by linguist Trevor Johnston while documenting the language.',
    commonSigns: [
      { meaning: 'Hello', howToSign: 'Open palm sweeps outward from near the forehead.' },
      { meaning: 'Thank You', howToSign: 'Fingertips touch chin and move straight forward.' },
      { meaning: 'Mate / Friend', howToSign: 'Shaking clasped hands gently in front of torso.' },
      { meaning: 'Good', howToSign: 'Closed fist raises thumb cleanly upward.' },
    ],
  },
  {
    id: 'libras',
    code: 'Libras',
    name: 'Brazilian Sign Language',
    nativeName: 'Língua Brasileira de Sinais',
    region: 'Americas',
    countries: 'Brazil',
    family: 'French Sign Language (LSF) Influenced',
    originNote:
      'Founded in 1857 when French Deaf educator Ernest Huet helped establish the Imperial Institute for Deaf-Mutes (INES) in Rio de Janeiro, blending LSF with local Brazilian signs.',
    alphabetType: 'One-Handed',
    signovaCompatibility:
      'One-handed 26-letter alphabet (including Ç) closely related to LSF/ASL shapes with distinct H, R, and Ç conventions.',
    wordOrder: 'SVO / Topic–Comment',
    legalStatus: 'Legally recognized as an official communication medium in Brazil under Law No. 10.436 (2002).',
    lon: -52,
    lat: -14,
    relatedIds: ['lsf', 'asl'],
    keyFeatures: [
      'One-handed manual alphabet including a shaking C-handshape for Cedilla (Ç).',
      'Strong statutory protection requiring Libras instruction in teacher-training curricula across Brazil.',
      'Rich iconic classifiers and facial non-manual grammatical markers.',
    ],
    culturalNotes:
      'Brazil hosts one of the largest university-trained Libras translation and Deaf-studies communities in Latin America.',
    commonSigns: [
      { meaning: 'Olá / Oi', howToSign: 'Pinched pinky-up hand traces a small greeting wave near the face.' },
      { meaning: 'Obrigado (Thank You)', howToSign: 'Flat palm taps forehead gently and moves outward.' },
      { meaning: 'Por favor', howToSign: 'Hands press cleanly together in front of chest with slight bow.' },
      { meaning: 'Amigo', howToSign: 'Open palm taps lightly over the heart side of the chest.' },
    ],
  },
  {
    id: 'csl',
    code: 'CSL',
    name: 'Chinese Sign Language',
    nativeName: '中国手语 (Zhōngguó Shǒuyǔ)',
    region: 'Asia',
    countries: 'China',
    family: 'Chinese Sign Language Family',
    originNote:
      'Standardized progressively since the 1950s from major urban Deaf school traditions in Shanghai and Beijing.',
    alphabetType: 'Syllabic / Hybrid',
    signovaCompatibility:
      'Uses one-handed Hanyu Pinyin manual alphabet alongside character-shape handforms inspired by Hanzi radicals.',
    wordOrder: 'SVO / Topic–Comment',
    legalStatus: 'National Common Sign Language lexicon published and promoted by China Disabled Persons’ Federation.',
    lon: 104,
    lat: 35,
    relatedIds: ['jsl', 'ipsl'],
    keyFeatures: [
      'Many lexical signs visually replicate common Chinese character structures (such as 人, 中, 山).',
      'Includes a one-handed Pinyin fingerspelling system for phonetic transcription.',
      'Significant regional richness between Northern (Beijing) and Southern (Shanghai) signing varieties.',
    ],
    culturalNotes:
      'CSL blends iconic visual metaphors with traditional cultural hand gestures (including one-handed numbers 1–10 on a single hand).',
    commonSigns: [
      { meaning: 'Nǐ hǎo (Hello)', howToSign: 'Pointing index / thumb-up salute or open wave between chest and brow.' },
      { meaning: 'Xièxie (Thank You)', howToSign: 'Thumb bends twice gently in greeting respect toward listener.' },
      { meaning: 'Péngyou (Friend)', howToSign: 'Hands clasp horizontally in greeting.' },
      { meaning: 'Zhōngguó (China)', howToSign: 'Traces the square + vertical stroke of character 中 in the air.' },
    ],
  },
  {
    id: 'lse',
    code: 'LSE',
    name: 'Spanish Sign Language',
    nativeName: 'Lengua de Signos Española',
    region: 'Europe',
    countries: 'Spain',
    family: 'Iberian / European Sign Languages',
    originNote:
      'Traces heritage back to 16th-century Spanish pioneers Pedro Ponce de León and Juan Pablo Bonet, who published the earliest printed manual alphabet treatise in 1620.',
    alphabetType: 'One-Handed',
    signovaCompatibility:
      'One-handed manual alphabet (27+ letters including Ñ); shares historical lineage with early European handshape charts.',
    wordOrder: 'SOV / Topic–Comment',
    legalStatus: 'Officially recognized under Spanish Law 27/2007 alongside Catalan Sign Language (LSC).',
    lon: -3.7,
    lat: 40.4,
    relatedIds: ['lsf', 'dgs', 'libras'],
    keyFeatures: [
      'Juan Pablo Bonet’s 1620 Madrid treatise is a foundational milestone in modern one-handed alphabets.',
      'Includes dynamic shaking N-shape for the Spanish letter Ñ and double strokes for LL/RR.',
      'Distinct lexical variation across autonomous regions (especially Catalonia’s independent LSC).',
    ],
    culturalNotes:
      'LSE has active broadcast interpretation, bilingual schooling initiatives, and Deaf theater festivals across Spain.',
    commonSigns: [
      { meaning: 'Hola', howToSign: 'Hand moves from temple outward in an open greeting arc.' },
      { meaning: 'Gracias', howToSign: 'Flat palm sweeps forward from chin.' },
      { meaning: 'Por favor', howToSign: 'Palms pressed together slide gently forward.' },
      { meaning: 'Adiós', howToSign: 'Open fingers wave softly downward from wrist.' },
    ],
  },
  {
    id: 'arsl',
    code: 'ArSL',
    name: 'Arab Sign Languages',
    nativeName: 'لغة الإشارة العربية',
    region: 'Middle East & Africa',
    countries: 'Egypt, Saudi Arabia, Jordan, UAE & Levant',
    family: 'Arab & Levant Sign Language Families',
    originNote:
      'Comprises distinct national sign languages (Egyptian, Jordanian, Emirati, Saudi, Tunisian) alongside the Unified Arab Sign Language Alphabet standardized for pan-Arab communication.',
    alphabetType: 'One-Handed',
    signovaCompatibility:
      'Unified Arabic manual alphabet is one-handed (28 Arabic Abjad letters) using clear finger configurations trackable by 21-landmark detectors.',
    wordOrder: 'VSO / SVO flexible spatial syntax',
    legalStatus: 'Supported by Arab League educational frameworks and national disability accessibility charters.',
    lon: 39,
    lat: 24,
    relatedIds: ['ipsl', 'sasl'],
    keyFeatures: [
      '28-letter one-handed Arabic manual alphabet encoding letters like Alif, Ba, Ta, and Ain.',
      'Right-to-left spatial framing when fingerspelling Arabic proper names.',
      'National sign languages retain rich local vocabulary for hospitality, family, and daily idioms.',
    ],
    culturalNotes:
      'Pan-Arab Deaf conferences and media broadcasts use the unified fingerspelling chart while celebrating local national sign traditions.',
    commonSigns: [
      { meaning: 'Marhaban (Welcome)', howToSign: 'Both open hands sweep welcomingly inward toward the chest.' },
      { meaning: 'Shukran (Thank You)', howToSign: 'Open fingertips touch chin/forehead cleanly and extend forward.' },
      { meaning: 'Min fadlak (Please)', howToSign: 'Palm touches chest politely and nods gently.' },
      { meaning: 'Sadiq (Friend)', howToSign: 'Index fingers link securely together.' },
    ],
  },
  {
    id: 'sasl',
    code: 'SASL',
    name: 'South African Sign Language',
    nativeName: 'South African Sign Language',
    region: 'Middle East & Africa',
    countries: 'South Africa',
    family: 'South African Sign Language (Mixed Irish/British & Indigenous Roots)',
    originNote:
      'Developed across 19th-century Deaf schools in Cape Town and Worcester with Irish, British, and local South African community influences, unified nationally post-1994.',
    alphabetType: 'One-Handed',
    signovaCompatibility:
      'Uses a standardized one-handed manual alphabet across schools (though some older two-handed signs persist regionally).',
    wordOrder: 'Topic–Comment / SOV tendencies',
    legalStatus: 'Became South Africa’s 12th Official Constitutional Language in July 2023.',
    lon: 24.5,
    lat: -29,
    relatedIds: ['asl', 'bsl', 'arsl'],
    keyFeatures: [
      'Elevated to full constitutional official-language status in 2023.',
      'Exhibits rich spatial classifier grammar and facial expressions independent of South Africa’s 11 spoken official languages.',
      'Historically bridges influences from both one-handed and two-handed signing communities.',
    ],
    culturalNotes:
      'SASL is taught as an examinable school subject across South Africa and serves as a centerpiece of national Deaf cultural identity.',
    commonSigns: [
      { meaning: 'Hello', howToSign: 'Open palm salutes from brow outward with warm smile.' },
      { meaning: 'Thank You', howToSign: 'Flat palm sweeps forward from chin.' },
      { meaning: 'Together', howToSign: 'Two closed fists touch knuckles side-by-side and move in unison.' },
      { meaning: 'Respect', howToSign: 'R-handshape bows smoothly downward in front of chest.' },
    ],
  },
];

/**
 * Simple equirectangular projection onto a 960 x 460 SVG world viewport.
 */
export function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const width = 960;
  const height = 460;
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return { x, y };
}
