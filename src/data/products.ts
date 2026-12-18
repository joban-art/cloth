export type GarmentKind =
  | 'yellow-slicker'
  | 'navy-long-slicker'
  | 'cloud-poncho'
  | 'stripe-jacket'
  | 'butter-cape'
  | 'quilted-vest'
  | 'frosted-trench'
  | 'yellow-brolly';

export type GarmentSize = 'XS' | 'S' | 'M' | 'L';

export interface Product {
  id: string;
  number: string;
  category: string;
  shortTitle: string;
  name: string;
  price: number;
  tagline: string;
  description: string;
  fullStory: string;
  specs: string[];
  kind: GarmentKind;
  totalUnits: number;
  soldUnits: number;
  swatchColor: string;
  accentColor: string;
  sizes: GarmentSize[];
  weightGrams: number;
  waterColumnMm: number;
}

export const PRODUCTS: Product[] = [
  {
    id: 'yellow-slicker',
    number: '01',
    category: 'SLICKER',
    shortTitle: 'SLICKER',
    name: 'YELLOW SLICKER',
    price: 155,
    tagline: 'Bright as a coastal buoy. Quiet as a library.',
    description: 'High-gloss polyurethane shell with ultrasonic welded seams and deep navy brass snaps.',
    fullStory:
      'Cut generously over knitwear with raglan shoulders that shed downpours straight past the cuff. Every seam is heat-welded in our Porto workshop—zero needle holes, zero leaks, and a finish that catches streetlights through fog.',
    specs: [
      'GLOSSY PU COATED SHELL',
      'ULTRASONIC WELDED SEAMS',
      'NAVY ENAMEL SNAP PLACKET',
      'UNDERARM EYELET VENTS',
    ],
    kind: 'yellow-slicker',
    totalUnits: 300,
    soldUnits: 248,
    swatchColor: '#FFD90F',
    accentColor: '#000540',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 540,
    waterColumnMm: 12000,
  },
  {
    id: 'navy-long-slicker',
    number: '02',
    category: 'COAT',
    shortTitle: 'LONG SLICKER',
    name: 'NAVY LONG SLICKER',
    price: 165,
    tagline: 'Keeps the rain off, the mood on.',
    description: 'Calf-grazing midnight vinyl slicker that turns grey commutes into quiet theatre.',
    fullStory:
      'Our longest silhouette in Drop 07. The glossy navy shell reads almost ink-black in shadow and flashes cobalt under rain clouds. Finished with an internal storm gusset and deep welt pockets big enough for a paperback.',
    specs: [
      'HIGH-SHINE NAVY SHELL',
      'CALF-LENGTH STORM VENT',
      'PEAKED DRAWCORD HOOD',
      'DEEP PATCH POCKETS',
    ],
    kind: 'navy-long-slicker',
    totalUnits: 300,
    soldUnits: 262,
    swatchColor: '#0a144f',
    accentColor: '#FFD90F',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 620,
    waterColumnMm: 15000,
  },
  {
    id: 'cloud-poncho',
    number: '03',
    category: 'PONCHO',
    shortTitle: 'CLOUD PONCHO',
    name: 'CLOUD PONCHO',
    price: 140,
    tagline: 'A portable roof for people who walk slowly.',
    description: 'Sculptural matte off-white A-line rain poncho that drapes effortlessly over any backpack.',
    fullStory:
      'Patterned from a single dramatic sweep of three-layer matte waterproof twill. Side snap gussets convert the drape into sleeves when cycling, while the central kangaroo pocket stays bone-dry behind a storm flap.',
    specs: [
      '3-LAYER MATTE CLOUD TWILL',
      'SIDE SNAP SLEEVE GUSSETS',
      'FRONT STORM KANGAROO',
      'PACKS INTO CHEST POCKET',
    ],
    kind: 'cloud-poncho',
    totalUnits: 300,
    soldUnits: 194,
    swatchColor: '#f6f4eb',
    accentColor: '#000540',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 410,
    waterColumnMm: 10000,
  },
  {
    id: 'stripe-jacket',
    number: '04',
    category: 'JACKET',
    shortTitle: 'STRIPE',
    name: 'STRIPE RAIN JACKET',
    price: 150,
    tagline: 'Sky and white stripes, loud enough for buses.',
    description: 'Sky and white stripes, loud enough for buses. Crisp coated cotton with navy toggle closures.',
    fullStory:
      'Printed in wide 6cm marine bands on dry-hand rubberised cotton before cutting so every pocket aligns seamlessly. Built with a stiffened peaked hood that never collapses over your eyes in crosswinds.',
    specs: [
      'COATED COTTON SHELL',
      'PEAKED STORM HOOD',
      'NAVY ROPE TOGGLE FRONT',
      'TAPED INTERIOR SEAMS',
    ],
    kind: 'stripe-jacket',
    totalUnits: 300,
    soldUnits: 274,
    swatchColor: '#1a8fe3',
    accentColor: '#ffffff',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 510,
    waterColumnMm: 10000,
  },
  {
    id: 'butter-cape',
    number: '05',
    category: 'CAPE',
    shortTitle: 'BUTTER CAPE',
    name: 'BUTTER CAPE',
    price: 145,
    tagline: 'Soft yellow wool-feel outside, stormproof inside.',
    description: 'Wide-swinging butter-yellow weather cape with hidden arm slits and crisp navy piping.',
    fullStory:
      'Inspired by 1960s harbor capes, re-engineered with a whisper-quiet bonded membrane. It swings cleanly when you walk and folds flat into a tote without creasing.',
    specs: [
      'BUTTER MATTE MEMBRANE',
      'CONCEALED ARM SLITS',
      'NAVY CONTRAST PIPING',
      'STRUCTURED STAND COLLAR',
    ],
    kind: 'butter-cape',
    totalUnits: 300,
    soldUnits: 178,
    swatchColor: '#ffe766',
    accentColor: '#000540',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 470,
    waterColumnMm: 11000,
  },
  {
    id: 'quilted-vest',
    number: '06',
    category: 'VEST',
    shortTitle: 'PUDDLE VEST',
    name: 'QUILTED PUDDLE VEST',
    price: 135,
    tagline: 'Insulated core for drizzle days and damp mornings.',
    description: 'Diamond-quilted deep navy water-repellent vest with a heavy yellow two-way zipper.',
    fullStory:
      'Filled with recycled hydrophobic loft that stays warm even in sideways mist. Designed to layer neatly underneath the Frosted Trench or over heavy fleece when the rain turns theatrical.',
    specs: [
      'DIAMOND QUILTED RIPSTOP',
      'RECYCLED HYDROPHOBIC LOFT',
      'YELLOW TWO-WAY ZIPPER',
      'HIGH CHIN-GUARD COLLAR',
    ],
    kind: 'quilted-vest',
    totalUnits: 300,
    soldUnits: 215,
    swatchColor: '#0c1659',
    accentColor: '#FFD90F',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 380,
    waterColumnMm: 8000,
  },
  {
    id: 'frosted-trench',
    number: '07',
    category: 'TRENCH',
    shortTitle: 'FROSTED TRENCH',
    name: 'FROSTED TRENCH',
    price: 180,
    tagline: 'Translucent mist-blue vinyl that lets your outfit whisper through.',
    description: 'Semi-translucent frosted baby-blue double-breasted trench with tie belt and storm yoke.',
    fullStory:
      'Crafted from tactile sandblasted TPU with soft milky opacity so whatever sweater you wear underneath diffuses into a watercolor haze. Heat-pressed lapels keep the tailoring crisp in heavy rain.',
    specs: [
      'FROSTED TRANSLUCENT TPU',
      'DOUBLE-BREASTED STORM YOKE',
      'MATCHING TIE WAIST BELT',
      'HEAT-SEALED CUFF TABS',
    ],
    kind: 'frosted-trench',
    totalUnits: 300,
    soldUnits: 236,
    swatchColor: '#b7dff7',
    accentColor: '#000540',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 560,
    waterColumnMm: 20000,
  },
  {
    id: 'yellow-brolly',
    number: '08',
    category: 'ACCESSORY',
    shortTitle: 'BIG BROLLY',
    name: 'BIG YELLOW BROLLY',
    price: 68,
    tagline: 'A 115cm sun-yellow canopy built for gales.',
    description: 'Fiberglass-ribbed storm umbrella in raincoat yellow with beechwood J-handle and chrome ferrule.',
    fullStory:
      'Tested in 45 mph coastal wind tunnels so it bends without snapping. Features a steam-bent solid beechwood handle, navy edge binding, and a quick-snap strap that dries in five minutes.',
    specs: [
      '115CM STORM CANOPY',
      'FLEX FIBERGLASS RIBS',
      'STEAM-BENT BEECH HANDLE',
      'NAVY EDGE BINDING',
    ],
    kind: 'yellow-brolly',
    totalUnits: 300,
    soldUnits: 289,
    swatchColor: '#FFD90F',
    accentColor: '#000540',
    sizes: ['XS', 'S', 'M', 'L'],
    weightGrams: 490,
    waterColumnMm: 18000,
  },
];

export interface LookbookEntry {
  id: string;
  lookNumber: string;
  modelName: string;
  modelAge: number;
  quote: string;
  productId: string;
  ctaLabel: string;
  price: number;
  bgColor: string;
  textColor: string;
  imagePath: string;
  imageAlt: string;
}

export const LOOKBOOK_ENTRIES: LookbookEntry[] = [
  {
    id: 'look-01',
    lookNumber: 'LOOK 01',
    modelName: 'DANA',
    modelAge: 27,
    quote: 'Keeps the rain off, the mood on. Lightweight, breathable, made for real life.',
    productId: 'navy-long-slicker',
    ctaLabel: 'NAVY LONG SLICKER',
    price: 165,
    bgColor: '#FFD90F',
    textColor: '#000540',
    imagePath: '/src/assets/images/lookbook_dana_navy_slicker_1797569929343.jpg',
    imageAlt: 'Dana, 27, wearing the Puddle glossy navy long slicker holding a white umbrella on yellow backdrop',
  },
  {
    id: 'look-02',
    lookNumber: 'LOOK 02',
    modelName: 'MILES',
    modelAge: 31,
    quote: 'Sky and white stripes that spot a bus two blocks early, even through November fog.',
    productId: 'stripe-jacket',
    ctaLabel: 'STRIPE RAIN JACKET',
    price: 150,
    bgColor: '#cfe9f8',
    textColor: '#000540',
    imagePath: '/src/assets/images/lookbook_miles_stripe_jacket_1797569931464.jpg',
    imageAlt: 'Miles, 31, wearing the Puddle sky-blue and white striped rain jacket on pale blue backdrop',
  },
  {
    id: 'look-03',
    lookNumber: 'LOOK 03',
    modelName: 'SORA',
    modelAge: 24,
    quote: 'Zero chatter, maximum wattage. The slicker does all the talking at the crosswalk.',
    productId: 'yellow-slicker',
    ctaLabel: 'YELLOW SLICKER',
    price: 155,
    bgColor: '#1a8fe3',
    textColor: '#fdfcf5',
    imagePath: '/src/assets/images/lookbook_sora_yellow_slicker_1797569931189.jpg',
    imageAlt: 'Sora, 24, wearing the Puddle glossy yellow slicker with yellow umbrella on sky blue backdrop',
  },
  {
    id: 'look-04',
    lookNumber: 'LOOK 04',
    modelName: 'THEO',
    modelAge: 29,
    quote: 'A sculptural cloud you can slip over your bag and disappear inside until the storm passes.',
    productId: 'cloud-poncho',
    ctaLabel: 'CLOUD PONCHO',
    price: 140,
    bgColor: '#fdfcf5',
    textColor: '#000540',
    imagePath: '/src/assets/images/lookbook_theo_cloud_poncho_1797569933213.jpg',
    imageAlt: 'Theo, 29, wearing the Puddle off-white sculptural cloud poncho on warm cream backdrop',
  },
];

export interface ManifestoToken {
  text: string;
  kind: 'word' | 'blue' | 'script' | 'umbrella' | 'boot';
}

export const MANIFESTO_TOKENS: ManifestoToken[] = [
  { text: 'WE', kind: 'word' },
  { text: 'MAKE', kind: 'word' },
  { text: 'LOUD', kind: 'blue' },
  { text: 'UMBRELLA', kind: 'umbrella' },
  { text: 'COATS', kind: 'word' },
  { text: 'FOR', kind: 'word' },
  { text: 'quiet', kind: 'script' },
  { text: 'PEOPLE.', kind: 'word' },
  { text: 'THE', kind: 'word' },
  { text: 'ONES', kind: 'word' },
  { text: 'WHO', kind: 'word' },
  { text: 'STAND', kind: 'word' },
  { text: 'AT', kind: 'word' },
  { text: 'THE', kind: 'word' },
  { text: 'BACK,', kind: 'word' },
  { text: 'SAY', kind: 'word' },
  { text: 'LITTLE,', kind: 'word' },
  { text: 'AND', kind: 'word' },
  { text: 'LET', kind: 'word' },
  { text: 'A', kind: 'word' },
  { text: 'BOOT', kind: 'boot' },
  { text: 'RAINCOAT', kind: 'word' },
  { text: 'DO', kind: 'word' },
  { text: 'THE', kind: 'word' },
  { text: 'SHOUTING.', kind: 'blue' },
];
