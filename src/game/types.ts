import type { BrailleGrade, DisplayStreamMode } from './braille';

export type GamePhase = 'title' | 'playing';
export type LightingMood = 'golden' | 'dusk' | 'morning';

export type ResourceId =
  | 'tinCaps'
  | 'buttons'
  | 'foil'
  | 'berries'
  | 'tomatoes'
  | 'mint'
  | 'denim'
  | 'yarn'
  | 'cotton';

export interface ResourceDef {
  id: ResourceId;
  name: string;
  category: 'trash' | 'garden' | 'fabric';
  shortNote: string;
}

export const RESOURCES: Record<ResourceId, ResourceDef> = {
  tinCaps: { id: 'tinCaps', name: 'Tin Caps', category: 'trash', shortNote: 'Shiny bottle caps from the bin' },
  buttons: { id: 'buttons', name: 'Vintage Buttons', category: 'trash', shortNote: 'Pearl and brass buttons' },
  foil: { id: 'foil', name: 'Pressed Foil', category: 'trash', shortNote: 'Crinkly bright pie tin scraps' },
  berries: { id: 'berries', name: 'Blackberries', category: 'garden', shortNote: 'Sweet Kentucky bramble berries' },
  tomatoes: { id: 'tomatoes', name: 'Heirloom Tomatoes', category: 'garden', shortNote: 'Warm sun-ripened tomatoes' },
  mint: { id: 'mint', name: 'Garden Mint', category: 'garden', shortNote: 'Fresh fragrant mint sprigs' },
  denim: { id: 'denim', name: 'Patchwork Denim', category: 'fabric', shortNote: 'Soft washed indigo squares' },
  yarn: { id: 'yarn', name: 'Wool Yarn', category: 'fabric', shortNote: 'Cozy spun cream and rust yarn' },
  cotton: { id: 'cotton', name: 'Quilted Cotton', category: 'fabric', shortNote: 'Calico scraps off the line' },
};

export type CraftCategory = 'art' | 'food' | 'clothing';

export type MiniGameVariant =
  | 'mosaic'
  | 'chime'
  | 'stir'
  | 'bake'
  | 'stitch'
  | 'weave';

export interface RecipeDef {
  id: string;
  name: string;
  category: CraftCategory;
  miniGame: MiniGameVariant;
  ingredients: Partial<Record<ResourceId, number>>;
  sellPrice: number;
  brailleEntryId: string; // Primary cell stamped when crafting
  brailleWord: string;
  description: string;
}

export const RECIPES: RecipeDef[] = [
  // Art (6 Trash Art recipes)
  {
    id: 'tin-mosaic',
    name: 'Tin-Cap Mosaic',
    category: 'art',
    miniGame: 'mosaic',
    ingredients: { tinCaps: 2, foil: 1 },
    sellPrice: 18,
    brailleEntryId: 'g2-st',
    brailleWord: 'star',
    description: 'A sparkling star collage hammered from recycled bottle caps and tin foil.',
  },
  {
    id: 'button-owl',
    name: 'Button Owl',
    category: 'art',
    miniGame: 'mosaic',
    ingredients: { buttons: 2, tinCaps: 1 },
    sellPrice: 20,
    brailleEntryId: 'g2-ow',
    brailleWord: 'owl',
    description: 'A wise tiny owl portrait glued from mismatched pearl and brass buttons.',
  },
  {
    id: 'porch-chime',
    name: 'Bottle-Cap Chime',
    category: 'art',
    miniGame: 'chime',
    ingredients: { tinCaps: 2, buttons: 1, foil: 1 },
    sellPrice: 26,
    brailleEntryId: 'g2-ch',
    brailleWord: 'chime',
    description: 'A softly singing porch wind chime strung on recycled twine.',
  },
  {
    id: 'foil-sunburst',
    name: 'Foil Sunburst',
    category: 'art',
    miniGame: 'chime',
    ingredients: { foil: 2, tinCaps: 1 },
    sellPrice: 22,
    brailleEntryId: 'g2-for',
    brailleWord: 'for you',
    description: 'Embossed pie-tin rays pressed to shimmer in Kentucky golden hour light.',
  },
  {
    id: 'ribbon-wreath',
    name: 'Ribbon Wreath',
    category: 'art',
    miniGame: 'mosaic',
    ingredients: { buttons: 1, cotton: 1, foil: 1 },
    sellPrice: 24,
    brailleEntryId: 'g2-with',
    brailleWord: 'with love',
    description: 'A bright little welcome wreath tied with fabric scraps and shiny tabs.',
  },
  {
    id: 'bottle-vase',
    name: 'Painted Tin Vase',
    category: 'art',
    miniGame: 'chime',
    ingredients: { tinCaps: 2, foil: 1, mint: 1 },
    sellPrice: 25,
    brailleEntryId: 'g2-in',
    brailleWord: 'mint',
    description: 'A cheerful rescued tin holding fresh garden mint sprigs.',
  },

  // Food (6 Gathered Food recipes)
  {
    id: 'berry-tart',
    name: 'Blackberry Tart',
    category: 'food',
    miniGame: 'stir',
    ingredients: { berries: 2, mint: 1 },
    sellPrice: 20,
    brailleEntryId: 'g2-ar',
    brailleWord: 'tart',
    description: 'A warm bubbling tart topped with sweet blackberries and garden mint.',
  },
  {
    id: 'tomato-galette',
    name: 'Tomato Galette',
    category: 'food',
    miniGame: 'bake',
    ingredients: { tomatoes: 2, mint: 1 },
    sellPrice: 22,
    brailleEntryId: 'g2-the',
    brailleWord: 'the hearth',
    description: 'Savory heirloom tomato pastry folded rustic-style over the camp stove.',
  },
  {
    id: 'hearth-jam',
    name: 'Hearth Jam',
    category: 'food',
    miniGame: 'stir',
    ingredients: { berries: 2, tomatoes: 1 },
    sellPrice: 26,
    brailleEntryId: 'g2-ea',
    brailleWord: 'hearth',
    description: 'A small glass jar of bright, cozy orchard-spiced jam.',
  },
  {
    id: 'mint-lemonade',
    name: 'Porch Mint Tea',
    category: 'food',
    miniGame: 'stir',
    ingredients: { mint: 2, berries: 1 },
    sellPrice: 18,
    brailleEntryId: 'g2-and',
    brailleWord: 'mint and tea',
    description: 'Cool refreshing sweet tea steeped with sun-warmed backyard mint.',
  },
  {
    id: 'garden-skewers',
    name: 'Garden Hand Pie',
    category: 'food',
    miniGame: 'bake',
    ingredients: { tomatoes: 2, berries: 1 },
    sellPrice: 24,
    brailleEntryId: 'g2-er',
    brailleWord: 'berry',
    description: 'Flaky pocket pastry baked crisp for hungry evening travelers.',
  },
  {
    id: 'country-cobbler',
    name: 'Bluegrass Cobbler',
    category: 'food',
    miniGame: 'bake',
    ingredients: { berries: 2, mint: 1, tomatoes: 1 },
    sellPrice: 30,
    brailleEntryId: 'g2-of',
    brailleWord: 'bowl of jam',
    description: 'Bubbly purple blackberry cobbler spooned right from the cast-iron pot.',
  },

  // Clothing (6 Wildlife Clothing recipes)
  {
    id: 'quilted-scarf',
    name: 'Quilted Scarf',
    category: 'clothing',
    miniGame: 'stitch',
    ingredients: { cotton: 2, yarn: 1 },
    sellPrice: 22,
    brailleEntryId: 'g2-in',
    brailleWord: 'winter',
    description: 'A soft patchwork scarf stitched from calico cotton and warm wool.',
  },
  {
    id: 'denim-vest',
    name: 'Denim Vest',
    category: 'clothing',
    miniGame: 'stitch',
    ingredients: { denim: 2, buttons: 1 },
    sellPrice: 26,
    brailleEntryId: 'g2-st',
    brailleWord: 'vest',
    description: 'A dapper stitched vest complete with tiny vintage brass buttons.',
  },
  {
    id: 'patchwork-shawl',
    name: 'Patchwork Shawl',
    category: 'clothing',
    miniGame: 'weave',
    ingredients: { cotton: 1, denim: 1, yarn: 2 },
    sellPrice: 30,
    brailleEntryId: 'g2-sh',
    brailleWord: 'shawl',
    description: 'An heirloom Bluegrass quilt shawl woven for chilly porch evenings.',
  },
  {
    id: 'knit-beanie',
    name: 'Acorn Knit Cap',
    category: 'clothing',
    miniGame: 'weave',
    ingredients: { yarn: 2, cotton: 1 },
    sellPrice: 24,
    brailleEntryId: 'g2-en',
    brailleWord: 'acorn',
    description: 'A snug ribbed beanie knitted with a jaunty little top tuft.',
  },
  {
    id: 'calico-bandana',
    name: 'Plaid Bandana',
    category: 'clothing',
    miniGame: 'stitch',
    ingredients: { cotton: 2, buttons: 1 },
    sellPrice: 20,
    brailleEntryId: 'g2-ed',
    brailleWord: 'red',
    description: 'A cheerful red-and-black bandana inspired by Denver himself!',
  },
  {
    id: 'redbud-sunhat',
    name: 'Redbud Sunhat',
    category: 'clothing',
    miniGame: 'weave',
    ingredients: { denim: 1, yarn: 1, foil: 1 },
    sellPrice: 28,
    brailleEntryId: 'g2-wh',
    brailleWord: 'white',
    description: 'A woven brimmed garden hat accented with a shimmering tin brooch.',
  },
];

export type StationId =
  | 'trash'
  | 'garden'
  | 'clothesline'
  | 'art'
  | 'stove'
  | 'sewing'
  | 'market';

export interface StationDef {
  id: StationId;
  name: string;
  shortLabel: string;
  hotkey: string; // '1'..'7'
  x: number;
  z: number;
  interactRadius: number;
  color: string;
  description: string;
  brailleCue: string;
}

export const STATIONS: StationDef[] = [
  {
    id: 'trash',
    name: 'Galvanized Trash Bins',
    shortLabel: 'Trash Bins',
    hotkey: '1',
    x: -11.4,
    z: 6.2,
    interactRadius: 2.8,
    color: '#9db3c2',
    description: 'Rummage for tin caps, vintage buttons, and bright foil scraps.',
    brailleCue: 'Gather art supplies',
  },
  {
    id: 'garden',
    name: 'Raised Garden Bed',
    shortLabel: 'Garden Bed',
    hotkey: '2',
    x: -2.2,
    z: 11.4,
    interactRadius: 3.0,
    color: '#7cc476',
    description: 'Pick wild blackberries, heirloom tomatoes, and fresh mint.',
    brailleCue: 'Gather food ingredients',
  },
  {
    id: 'clothesline',
    name: 'Yard Clothesline',
    shortLabel: 'Clothesline',
    hotkey: '3',
    x: 6.2,
    z: 10.6,
    interactRadius: 2.9,
    color: '#7cb2e0',
    description: 'Gather patchwork denim, quilted cotton, and wool yarn.',
    brailleCue: 'Gather sewing fabric',
  },
  {
    id: 'art',
    name: 'Backyard Art Easel',
    shortLabel: 'Art Easel',
    hotkey: '4',
    x: -9.6,
    z: 0.6,
    interactRadius: 2.9,
    color: '#f2a154',
    description: 'Assemble rescued trash into sparkling wildlife art.',
    brailleCue: 'Craft trash art',
  },
  {
    id: 'stove',
    name: 'Outdoor Camp Stove',
    shortLabel: 'Camp Stove',
    hotkey: '5',
    x: -4.2,
    z: 4.6,
    interactRadius: 2.7,
    color: '#dc7f99',
    description: 'Bake tarts, galettes, and warm hearth jam.',
    brailleCue: 'Cook gathered food',
  },
  {
    id: 'sewing',
    name: 'Porch Sewing Table',
    shortLabel: 'Sewing Table',
    hotkey: '6',
    x: 3.2,
    z: 2.0,
    interactRadius: 2.8,
    color: '#7cb2e0',
    description: 'Stitch cozy scarves, denim vests, and patchwork shawls.',
    brailleCue: 'Sew wildlife clothes',
  },
  {
    id: 'market',
    name: 'Porch Market Stall',
    shortLabel: 'Market Stall',
    hotkey: '7',
    x: 11.2,
    z: 4.6,
    interactRadius: 3.2,
    color: '#f2b149',
    description: 'Sell crafted art, food, and clothes to visiting wildlife.',
    brailleCue: 'Visit wildlife customers',
  },
];

export type WildlifeSpecies = 'cardinal' | 'turtle' | 'fox' | 'owl' | 'rabbit';

export interface WildlifeOrder {
  id: string;
  customerName: string;
  species: WildlifeSpecies;
  recipeId: string;
  bonusAcorns: number;
  greeting: string;
  thankYou: string;
}

export const WILDLIFE_CUSTOMERS: Array<{
  name: string;
  species: WildlifeSpecies;
  greeting: string;
  thankYou: string;
}> = [
  {
    name: 'Clara the Cardinal',
    species: 'cardinal',
    greeting: 'Bright evening from Winchester! Something warm or sparkly would make my nest sing.',
    thankYou: 'Cheer-cheer! Oh, this is lovely, and the embossed Braille tag feels so crisp.',
  },
  {
    name: 'Barnaby the Box Turtle',
    species: 'turtle',
    greeting: 'I ambled up the limestone wall looking for a fine handmade treasure.',
    thankYou: 'Well, bless my shell. Fine Kentucky craftsmanship right on this porch.',
  },
  {
    name: 'Mabel the Red Fox',
    species: 'fox',
    greeting: 'The dusk air carries wonderful scents from your yard tonight.',
    thankYou: 'Splendid work! I will tell every creature down by the redbud grove.',
  },
  {
    name: 'Orson the Barn Owl',
    species: 'owl',
    greeting: 'Good twilight, maker. I hear Denver keeping watch by the lantern.',
    thankYou: 'Hoo-hoo, remarkably made. May your porch stay warm and bright.',
  },
  {
    name: 'Clover the Cottontail',
    species: 'rabbit',
    greeting: 'Hello! I hopped past the garden bed hoping to trade for something cozy.',
    thankYou: 'Oh, how soft and wonderful! Thank you and sweet Denver too.',
  },
];

export interface PorchUpgradeDef {
  id: 'stringLights' | 'barnStar' | 'geraniums' | 'lanterns' | 'windChimes';
  name: string;
  cost: number;
  description: string;
}

export const PORCH_UPGRADES: PorchUpgradeDef[] = [
  {
    id: 'stringLights',
    name: 'Porch String Lights',
    cost: 25,
    description: 'Warm amber cafe bulbs strung across the old wraparound porch.',
  },
  {
    id: 'geraniums',
    name: 'Potted Geraniums',
    cost: 35,
    description: 'Terracotta planters overflowing with red blooms by the porch steps.',
  },
  {
    id: 'barnStar',
    name: 'Painted Quilt Barn Star',
    cost: 45,
    description: 'A classic Kentucky quilt star hung proudly on the clapboard gable.',
  },
  {
    id: 'lanterns',
    name: 'Limestone Path Lanterns',
    cost: 55,
    description: 'Cozy glowing lanterns lighting the stepping stones after sunset.',
  },
  {
    id: 'windChimes',
    name: 'Brass Wind Chimes',
    cost: 65,
    description: 'Gentle musical chimes hanging beside the front porch column.',
  },
];

export interface PlayerProgress {
  acorns: number;
  inventory: Record<ResourceId, number>;
  crafted: Record<string, number>;
  upgrades: Record<PorchUpgradeDef['id'], boolean>;
  masteredBrailleIds: string[];
  ordersCompleted: number;
  activeOrder: WildlifeOrder;
}

export interface AccessibilitySettings {
  brailleGrade: BrailleGrade;
  displayStreamMode: DisplayStreamMode;
  highContrast: boolean;
  muted: boolean;
  ambientEnabled: boolean;
  showTouchControls: boolean;
  lightingMood: LightingMood;
}

export interface EngineSnapshot {
  playerX: number;
  playerZ: number;
  nearestStationId: StationId | null;
  nearestStationDist: number;
  denverStatus: string;
  walkingToStationId: StationId | null;
  isMoving: boolean;
}

export function createInitialProgress(): PlayerProgress {
  return {
    acorns: 12,
    inventory: {
      tinCaps: 2,
      buttons: 1,
      foil: 1,
      berries: 2,
      tomatoes: 1,
      mint: 1,
      denim: 1,
      yarn: 1,
      cotton: 2,
    },
    crafted: {},
    upgrades: {
      stringLights: false,
      barnStar: false,
      geraniums: false,
      lanterns: false,
      windChimes: false,
    },
    masteredBrailleIds: [],
    ordersCompleted: 0,
    activeOrder: makeOrder(0, 'berry-tart'),
  };
}

export function makeOrder(seedIndex: number, forceRecipeId?: string): WildlifeOrder {
  const customer = WILDLIFE_CUSTOMERS[seedIndex % WILDLIFE_CUSTOMERS.length];
  const recipe =
    RECIPES.find((r) => r.id === forceRecipeId) ??
    RECIPES[(seedIndex * 2 + 1) % RECIPES.length];
  return {
    id: `order-${seedIndex}-${recipe.id}`,
    customerName: customer.name,
    species: customer.species,
    recipeId: recipe.id,
    bonusAcorns: 6 + (seedIndex % 4) * 2,
    greeting: customer.greeting,
    thankYou: customer.thankYou,
  };
}

export function compassDirectionAndDistance(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
): string {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1.8) return 'right beside you';
  const angle = Math.atan2(dz, dx) * (180 / Math.PI);
  // In our isometric view: -Z is north (toward house), +Z is south (garden), -X west, +X east
  let dir = 'east';
  if (angle >= -157.5 && angle < -112.5) dir = 'northwest';
  else if (angle >= -112.5 && angle < -67.5) dir = 'north';
  else if (angle >= -67.5 && angle < -22.5) dir = 'northeast';
  else if (angle >= -22.5 && angle < 22.5) dir = 'east';
  else if (angle >= 22.5 && angle < 67.5) dir = 'southeast';
  else if (angle >= 67.5 && angle < 112.5) dir = 'south';
  else if (angle >= 112.5 && angle < 157.5) dir = 'southwest';
  else dir = 'west';
  return `${Math.round(dist)} paces ${dir}`;
}
