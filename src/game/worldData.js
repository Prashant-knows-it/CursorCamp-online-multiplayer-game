import { WORLD_WIDTH } from './constants.js';

// Balanced 4600x3200 Cursor Camp Island:
// Zero empty voids, zero congestion — every district connected by scenic paths & 4 thrilling Ziplines!

export const WATER_RECTS = {
  pool: { x: 2820, y: 1475, w: 640, h: 380, radius: 38 },
  oceanY: 2790,
};

export const RIVER_POINTS = [
  { x: 4265, y: -60 },
  { x: 4225, y: 430 },
  { x: 4165, y: 920 },
  { x: 4220, y: 1420 },
  { x: 4155, y: 1920 },
  { x: 4215, y: 2380 },
  { x: 4185, y: 2720 },
  { x: 4200, y: 2920 },
];
export const RIVER_HALF_WIDTH = 64;

export const BRIDGES = [
  { x: 4085, y: 930, w: 165, h: 74, angle: 0.09 },
  { x: 4075, y: 1930, w: 165, h: 74, angle: -0.08 },
];

export const PIER = { x: 1990, y: 2665, w: 114, h: 355 };

// Clean organized boulevards connecting all 8 districts smoothly!
export const PATHS = [
  // Grand East-West Camp Boulevard (Sports -> Fountain Plaza -> Bounce Park -> Pool Resort -> Lower River Bridge)
  [
    { x: 560, y: 1345 },
    { x: 1520, y: 1345 },
    { x: 2045, y: 1345 },
    { x: 2720, y: 1385 },
    { x: 3520, y: 1955 },
    { x: 4075, y: 1965 },
  ],
  // Grand North-South Spine (Starlight Cinema -> Pinewood Café -> Wishing Fountain -> Campfire -> Pier!)
  [
    { x: 1310, y: 470 },
    { x: 2045, y: 785 },
    { x: 2045, y: 1345 },
    { x: 2045, y: 1850 },
    { x: 2045, y: 2655 },
  ],
  // Northern Scenic Trail (Cave -> Telescope -> Cinema -> Treehouse -> Ferris Wheel -> Carousel -> Upper River Bridge)
  [
    { x: 340, y: 365 },
    { x: 790, y: 360 },
    { x: 1310, y: 470 },
    { x: 2160, y: 430 },
    { x: 2860, y: 460 },
    { x: 3645, y: 470 },
    { x: 4080, y: 965 },
  ],
  // West Sports Loop (Soccer -> Mini-Golf -> Café & Shop)
  [
    { x: 480, y: 1020 },
    { x: 990, y: 1030 },
    { x: 1510, y: 1110 },
    { x: 2045, y: 1110 },
  ],
  // Adventure Slide Park Promenade
  [
    { x: 2450, y: 1180 },
    { x: 3060, y: 1205 },
    { x: 3740, y: 1210 },
  ],
];

// 3 COMPLETELY DIFFERENT SLIDE DESIGNS & CURVES!
export const SLIDES = [
  {
    id: 'zigzag_canyon',
    name: 'Zig-Zag Canyon Slide',
    style: 'zigzag',
    theme: { rail: '#991b1b', track: '#ef4444', hover: '#ff595e', stripe: '#fde047', pad: '#38bdf8' },
    duration: 2.05,
    splashesIntoPool: false,
    points: [
      { x: 2790, y: 710 },
      { x: 3175, y: 730 },
      { x: 3230, y: 830 },
      { x: 2825, y: 905 },
      { x: 2795, y: 1005 },
      { x: 3170, y: 1065 },
      { x: 3255, y: 1140 },
    ],
  },
  {
    id: 'aqua_corkscrew',
    name: 'Aqua 360° Spiral Waterslide',
    style: 'spiral',
    theme: { rail: '#0e7490', track: '#06b6d4', hover: '#22d3ee', stripe: '#ffffff', pad: null },
    duration: 2.15,
    splashesIntoPool: true,
    points: [
      { x: 3745, y: 1345 },
      { x: 3890, y: 1455 },
      { x: 3810, y: 1625 },
      { x: 3620, y: 1580 },
      { x: 3655, y: 1430 },
      { x: 3775, y: 1505 },
      { x: 3700, y: 1700 },
      { x: 3515, y: 1730 },
      { x: 3285, y: 1675 }, // Deep splashdown right inside the swimming pool!
    ],
  },
  {
    id: 'rainbow_camelback',
    name: 'Rainbow Camelback Drop Slide',
    style: 'camelback',
    theme: { rail: '#6d28d9', track: '#a855f7', hover: '#c084fc', stripe: '#ffffff', pad: '#fde047' },
    duration: 1.9,
    splashesIntoPool: false,
    isRainbow: true,
    points: [
      { x: 3485, y: 695 },
      { x: 3560, y: 810 },
      { x: 3635, y: 925 },
      { x: 3720, y: 1030 },
      { x: 3815, y: 1115 },
      { x: 3895, y: 1190 },
    ],
  },
];

// 4-ZIPLINE CAMP NETWORK — Zip effortlessly across every corner of camp!
export const ZIPLINES = [
  {
    id: 'zip_treetop',
    name: 'Treetop Canopy Zipline',
    startX: 2015,
    startY: 365,
    endX: 2245,
    endY: 1190,
    r: 44,
    duration: 1.45,
    color: '#fbbf24',
    accent: '#b45309',
    tag: '⚡ Treetop Zipline → Plaza',
  },
  {
    id: 'zip_sports',
    name: 'Stargazer Cliff Zipline',
    startX: 835,
    startY: 330,
    endX: 795,
    endY: 1215,
    r: 44,
    duration: 1.5,
    color: '#38bdf8',
    accent: '#0369a1',
    tag: '⚡ Cliff Zipline → Sports',
  },
  {
    id: 'zip_lagoon',
    name: 'Carnival Lagoon Zipline',
    startX: 3705,
    startY: 450,
    endX: 3495,
    endY: 1415,
    r: 44,
    duration: 1.55,
    color: '#f472b6',
    accent: '#be185d',
    tag: '⚡ Carnival Zipline → Pool',
  },
  {
    id: 'zip_beach',
    name: 'Sunset Beach Zipline',
    startX: 2395,
    startY: 1815,
    endX: 2665,
    endY: 2515,
    r: 44,
    duration: 1.35,
    color: '#fb923c',
    accent: '#c2410c',
    tag: '⚡ Sunset Zipline → Beach',
  },
];

export function sampleSlideById(slideId, u) {
  const slide = SLIDES.find((s) => s.id === slideId) || SLIDES[0];
  return sampleSpline(slide.points, u);
}

export function sampleSpline(pts, u) {
  const clamped = Math.max(0, Math.min(1, u));
  const segCount = pts.length - 1;
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const t = scaled - idx;

  const p0 = pts[Math.max(0, idx - 1)];
  const p1 = pts[idx];
  const p2 = pts[Math.min(pts.length - 1, idx + 1)];
  const p3 = pts[Math.min(pts.length - 1, idx + 2)];

  const t2 = t * t;
  const t3 = t2 * t;

  const catmull = (v0, v1, v2, v3) =>
    0.5 *
    (2 * v1 +
      (-v0 + v2) * t +
      (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 +
      (-v0 + 3 * v1 - 3 * v2 + v3) * t3);

  const dCatmull = (v0, v1, v2, v3) =>
    0.5 *
    ((-v0 + v2) +
      2 * (2 * v0 - 5 * v1 + 4 * v2 - v3) * t +
      3 * (-v0 + 3 * v1 - 3 * v2 + v3) * t2);

  const x = catmull(p0.x, p1.x, p2.x, p3.x);
  const y = catmull(p0.y, p1.y, p2.y, p3.y);
  const dx = dCatmull(p0.x, p1.x, p2.x, p3.x);
  const dy = dCatmull(p0.y, p1.y, p2.y, p3.y);
  return { x, y, angle: Math.atan2(dy, dx) };
}

export const XYLOPHONE_KEYS = [
  { id: 'x0', note: 'C', freq: 523.25, color: '#ef4444', x: 2340, y: 825, w: 32, h: 100 },
  { id: 'x1', note: 'D', freq: 587.33, color: '#f97316', x: 2378, y: 829, w: 32, h: 92 },
  { id: 'x2', note: 'E', freq: 659.25, color: '#eab308', x: 2416, y: 833, w: 32, h: 84 },
  { id: 'x3', note: 'F', freq: 698.46, color: '#22c55e', x: 2454, y: 837, w: 32, h: 76 },
  { id: 'x4', note: 'G', freq: 783.99, color: '#06b6d4', x: 2492, y: 841, w: 32, h: 68 },
  { id: 'x5', note: 'A', freq: 880.0, color: '#3b82f6', x: 2530, y: 845, w: 32, h: 60 },
  { id: 'x6', note: 'B', freq: 987.77, color: '#8b5cf6', x: 2568, y: 849, w: 32, h: 52 },
  { id: 'x7', note: 'C2', freq: 1046.5, color: '#ec4899', x: 2606, y: 853, w: 32, h: 44 },
];

export const BONGO_DRUMS = [
  { id: 'b0', x: 1855, y: 1880, r: 22, pitch: 150 },
  { id: 'b1', x: 1898, y: 1903, r: 19, pitch: 215 },
  { id: 'b2', x: 1865, y: 1931, r: 16, pitch: 285 },
];

export const STRUCTURES = {
  // Grand Village Plaza & Ornate Wishing Fountain
  plaza: { x: 2045, y: 1345, rx: 255, ry: 190 },
  fountain: { x: 2045, y: 1345, r: 72 },

  // Sunny Pinewood Café
  cafe: {
    x: 1850,
    y: 730,
    w: 390,
    h: 230,
    door: { x: 2045, y: 965, r: 52 },
    label: 'Pinewood Café',
  },

  treehouse: {
    x: 2040,
    y: 165,
    w: 240,
    h: 210,
    door: { x: 2160, y: 375, r: 48 },
    label: 'Treehouse',
  },
  ferrisWheel: {
    x: 2860,
    y: 290,
    r: 128,
    gondolas: 8,
  },
  balloonBoard: {
    x: 3175,
    y: 315,
    w: 170,
    h: 112,
  },
  carousel: {
    x: 3645,
    y: 315,
    r: 112,
    horses: 6,
  },
  shop: {
    x: 1365,
    y: 1225,
    w: 295,
    h: 175,
    door: { x: 1512, y: 1410, r: 52 },
    label: 'Camp Boutique',
  },
  iceCream: {
    x: 1445,
    y: 1525,
    w: 135,
    h: 105,
    r: 56,
    label: 'Ice Cream Stand',
  },
  cave: {
    x: 190,
    y: 145,
    w: 270,
    h: 175,
    door: { x: 325, y: 305, r: 54 },
    label: 'Mysterious Cave',
  },
  telescope: {
    x: 790,
    y: 235,
    r: 46,
    label: 'Star Telescope',
  },
  theater: {
    screenX: 1120,
    screenY: 150,
    screenW: 380,
    screenH: 155,
    projectorX: 1310,
    projectorY: 425,
  },
  campfire: {
    x: 2045,
    y: 1850,
    r: 48,
  },
  gong: {
    x: 2260,
    y: 1775,
    r: 38,
  },
  divingBoard: {
    x: 2775,
    y: 1645,
    w: 88,
    h: 28,
    splashX: 2995,
    splashY: 1660,
  },
  trampoline: {
    x: 2545,
    y: 1365,
    r: 52,
  },
  bubbleMachine: {
    x: 2775,
    y: 1950,
    r: 42,
  },
  // Kept for backward-compat references; full network lives in ZIPLINES!
  zipline: ZIPLINES[0],
  // West Sports Complex: Soccer, Basketball & Mini-Golf!
  soccer: {
    x: 155,
    y: 740,
    w: 580,
    h: 350,
    leftGoal: { x: 128, y: 855, w: 32, h: 120 },
    rightGoal: { x: 730, y: 855, w: 32, h: 120 },
  },
  basketball: {
    x: 195,
    y: 1270,
    w: 490,
    h: 315,
    hoopX: 650,
    hoopY: 1428,
    hoopR: 22,
  },
  miniGolf: {
    x: 845,
    y: 785,
    w: 320,
    h: 210,
    holeX: 1110,
    holeY: 890,
    teeX: 900,
    teeY: 890,
  },
  garden: {
    x: 1370,
    y: 765,
    w: 320,
    h: 215,
    canX: 1715,
    canY: 870,
  },
  fireworks: {
    x: 1815,
    y: 2635,
    r: 40,
  },
  sandcastle: {
    x: 2790,
    y: 2585,
    r: 52,
  },
  fishingSpot: {
    x: 2098,
    y: 2955,
    r: 44,
  },
  treasureSpot: {
    x: 3765,
    y: 2585,
    r: 38,
  },
};

export const TENTS = [
  { x: 1755, y: 1765, color: '#e76f51', accent: '#f4a261', angle: -0.14 },
  { x: 2345, y: 1915, color: '#2a9d8f', accent: '#95d5b2', angle: 0.14 },
  { x: 1785, y: 2035, color: '#e9c46a', accent: '#f4e4c1', angle: -0.06 },
  { x: 1465, y: 2505, color: '#6d597a', accent: '#b56576', angle: 0.05 }, // purple lore tent
  { x: 2525, y: 2495, color: '#38bdf8', accent: '#bae6fd', angle: -0.06 },
];

export const SEATS = [
  // Sunny Café Patio Chairs!
  { id: 'cafe_1', x: 1935, y: 1005, kind: 'chair', color: '#4ade80' },
  { id: 'cafe_2', x: 2155, y: 1005, kind: 'chair', color: '#fbbf24' },
  // Fountain Plaza Stone Benches
  { id: 'plaza_1', x: 1885, y: 1345, kind: 'bench', angle: Math.PI / 2 },
  { id: 'plaza_2', x: 2205, y: 1345, kind: 'bench', angle: Math.PI / 2 },
  // Campfire Logs
  { id: 'log_1', x: 1960, y: 1810, kind: 'log', angle: -0.55 },
  { id: 'log_2', x: 2130, y: 1810, kind: 'log', angle: 0.55 },
  { id: 'log_3', x: 1965, y: 1920, kind: 'log', angle: 0.45 },
  { id: 'log_4', x: 2125, y: 1920, kind: 'log', angle: -0.45 },
  // Outdoor Theater Chairs
  { id: 'cinema_1', x: 1205, y: 380, kind: 'chair', color: '#e76f51' },
  { id: 'cinema_2', x: 1275, y: 370, kind: 'chair', color: '#2a9d8f' },
  { id: 'cinema_3', x: 1355, y: 377, kind: 'chair', color: '#e9c46a' },
  { id: 'cinema_4', x: 1425, y: 387, kind: 'chair', color: '#48cae4' },
  // Poolside Loungers
  { id: 'pool_1', x: 2940, y: 1415, kind: 'lounger', color: '#ff8fab' },
  { id: 'pool_2', x: 3065, y: 1415, kind: 'lounger', color: '#ffd166' },
  { id: 'pool_3', x: 3190, y: 1415, kind: 'lounger', color: '#72efdd' },
  // Beach Towels
  { id: 'towel_1', x: 820, y: 2580, kind: 'towel', color: '#ff6b6b' },
  { id: 'towel_2', x: 2415, y: 2600, kind: 'towel', color: '#4ecdc4' },
  { id: 'towel_3', x: 3255, y: 2585, kind: 'towel', color: '#ffd166' },
  // Pier Bench
  { id: 'pier_bench', x: 2047, y: 2850, kind: 'bench', angle: 0 },
];

export const CATS = [
  { id: 'cat_cafe', name: 'Marmalade', kind: 'cat', x: 1885, y: 965, color: '#f4a261', stripe: '#c96c2a', sleeping: true },
  { id: 'pup_cafe', name: 'Biscuit', kind: 'dog', x: 2205, y: 970, color: '#eab308', stripe: '#a16207', sleeping: false },
  { id: 'cat_treehouse', name: 'Shadow', kind: 'cat', x: 1965, y: 370, color: '#3b3a4a', stripe: '#1f1e29', sleeping: false },
  { id: 'cat_shop', name: 'Mochi', kind: 'cat', x: 1685, y: 1395, color: '#f8f5f0', stripe: '#d6ccc2', sleeping: true },
  { id: 'cat_beach', name: 'Pebble', kind: 'cat', x: 3035, y: 2570, color: '#9ca3af', stripe: '#4b5563', sleeping: false },
  { id: 'cat_ferris', name: 'Cotton', kind: 'cat', x: 3505, y: 425, color: '#fda4af', stripe: '#e11d48', sleeping: false },
];

export const GARDEN_PLOTS = [
  { id: 'g1', x: 1430, y: 825, bloom: 0, flowerColor: '#ff6b6b' },
  { id: 'g2', x: 1530, y: 825, bloom: 0, flowerColor: '#ffd166' },
  { id: 'g3', x: 1630, y: 825, bloom: 0, flowerColor: '#c77dff' },
  { id: 'g4', x: 1430, y: 920, bloom: 0, flowerColor: '#48cae4' },
  { id: 'g5', x: 1530, y: 920, bloom: 0, flowerColor: '#ff9f1c' },
  { id: 'g6', x: 1630, y: 920, bloom: 0, flowerColor: '#ff8fab' },
];

export const MARSHMALLOW_STICKS = [
  { id: 'm1', x: 2002, y: 1842, angle: 0.15 },
  { id: 'm2', x: 2090, y: 1840, angle: Math.PI - 0.15 },
  { id: 'm3', x: 2042, y: 1898, angle: -Math.PI / 2 },
];

function mulberry32(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isClearForTree(x, y) {
  if (x > 4020 && x < 4370) return false;
  if (y > 2280) return false;

  const blocked = [
    { x: 95, y: 690, w: 710, h: 455 }, // soccer
    { x: 130, y: 1215, w: 615, h: 430 }, // basketball
    { x: 785, y: 725, w: 440, h: 330 }, // mini-golf
    { x: 1310, y: 660, w: 1370, h: 390 }, // garden + café + xylophone
    { x: 1300, y: 1120, w: 1120, h: 550 }, // shop, ice cream, grand fountain plaza
    { x: 1680, y: 1680, w: 770, h: 440 }, // campfire circle & tents
    { x: 2425, y: 1255, w: 255, h: 245 }, // trampoline bounce park
    { x: 2690, y: 615, w: 1295, h: 635 }, // zig-zag & rainbow slides
    { x: 2700, y: 1280, w: 1250, h: 760 }, // pool, spiral slide & bubble machine
    { x: 120, y: 90, w: 395, h: 315 }, // cave
    { x: 665, y: 120, w: 265, h: 255 }, // telescope
    { x: 1050, y: 95, w: 540, h: 385 }, // cinema
    { x: 1930, y: 105, w: 420, h: 335 }, // treehouse
    { x: 2670, y: 95, w: 1185, h: 430 }, // ferris wheel, balloons & carousel
  ];
  for (const b of blocked) {
    if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return false;
  }
  // Keep all 4 zipline launch/landing pads clear of trees!
  for (const z of ZIPLINES) {
    if (Math.hypot(x - z.startX, y - z.startY) < 95) return false;
    if (Math.hypot(x - z.endX, y - z.endY) < 90) return false;
  }
  if (Math.abs(y - 1345) < 88 && x > 480 && x < 2800) return false;
  if (Math.abs(x - 2045) < 98 && y > 690 && y < 2360) return false;
  if (Math.abs(y - 430) < 84 && x > 290 && x < 3950) return false;
  return true;
}

export const TREES = [];
export const WILDFLOWERS = [];
export const BEACH_UMBRELLAS = [
  { x: 620, y: 2530, color: '#ff6b6b', stripe: '#fff' },
  { x: 2345, y: 2555, color: '#4ecdc4', stripe: '#fff' },
  { x: 3180, y: 2535, color: '#ffd166', stripe: '#fff' },
  { x: 3560, y: 2550, color: '#c77dff', stripe: '#fff' },
];

(function populateScenery() {
  const rand = mulberry32(202688);

  // 1. Cherry Blossoms framing the Fountain Plaza, Café & Garden!
  const plazaBlossoms = [
    [1790, 1180],
    [2305, 1180],
    [1790, 1520],
    [2305, 1520],
    [1295, 785],
    [1305, 990],
    [1785, 760],
    [2305, 755],
  ];
  for (const [bx, by] of plazaBlossoms) {
    TREES.push({ x: bx, y: by, radius: 43 + rand() * 8, kind: 'blossom', swayOffset: rand() * Math.PI * 2 });
  }

  // 2. Tropical Coconut Palms lining the Beach & Aquatic Pool Resort!
  for (let x = 165; x < WORLD_WIDTH - 130; x += 255) {
    if (Math.abs(x - 2045) < 200) continue;
    if (x > 4020 && x < 4370) continue;
    TREES.push({
      x: x + (rand() - 0.5) * 55,
      y: 2370 + (rand() - 0.5) * 40,
      radius: 42 + rand() * 9,
      kind: 'palm',
      swayOffset: rand() * Math.PI * 2,
    });
  }
  const poolPalms = [
    [2955, 1935],
    [3255, 1945],
    [3540, 1925],
    [3840, 1875],
  ];
  for (const [px, py] of poolPalms) {
    TREES.push({ x: px, y: py, radius: 42, kind: 'palm', swayOffset: rand() * Math.PI * 2 });
  }

  // 3. Weeping Willows draping gracefully along the Lazy River banks!
  for (let y = 240; y < 2240; y += 265) {
    if (Math.abs(y - 965) < 120 || Math.abs(y - 1965) < 120) continue;
    TREES.push({ x: 4005 + rand() * 24, y: y + (rand() - 0.5) * 35, radius: 45 + rand() * 8, kind: 'willow', swayOffset: rand() * Math.PI * 2 });
    TREES.push({ x: 4395 + rand() * 34, y: y + 80 + (rand() - 0.5) * 35, radius: 45 + rand() * 8, kind: 'willow', swayOffset: rand() * Math.PI * 2 });
  }

  // 4. Biome-matched forest & meadow trees across the balanced 4600x3200 island!
  for (let i = 0; i < 380; i++) {
    const x = 75 + rand() * (WORLD_WIDTH - 150);
    const y = 85 + rand() * 2150;
    if (!isClearForTree(x, y)) continue;
    if (TREES.some((t) => Math.hypot(t.x - x, t.y - y) < 92)) continue;

    let kind = 'oak';
    if (y < 620) {
      kind = rand() < 0.72 ? 'pine' : 'maple';
    } else if (x < 1260 && y < 1980) {
      const r = rand();
      kind = r < 0.44 ? 'maple' : r < 0.8 ? 'oak' : 'pine';
    } else if (x > 2600 && y < 1220) {
      const r = rand();
      kind = r < 0.36 ? 'blossom' : r < 0.72 ? 'oak' : 'maple';
    } else if (y > 2050) {
      kind = rand() < 0.62 ? 'palm' : 'oak';
    } else {
      const r = rand();
      kind = r < 0.54 ? 'oak' : r < 0.82 ? 'pine' : 'blossom';
    }

    TREES.push({
      x,
      y,
      radius: 36 + rand() * 19,
      kind,
      swayOffset: rand() * Math.PI * 2,
    });
  }

  for (let i = 0; i < 230; i++) {
    const x = 75 + rand() * (WORLD_WIDTH - 150);
    const y = 85 + rand() * 2150;
    if (x > 2760 && x < 3520 && y > 1400 && y < 1920) continue;
    WILDFLOWERS.push({
      x,
      y,
      color: ['#ffffff', '#ffd166', '#ff8fab', '#90dbf4', '#cdb4db'][Math.floor(rand() * 5)],
      size: 3 + rand() * 3.5,
    });
  }
})();

export function getRiverSample(x, y) {
  let minDist = Infinity;
  let flowX = 0;
  let flowY = 1;

  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const a = RIVER_POINTS[i];
    const b = RIVER_POINTS[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    let t = ((x - a.x) * dx + (y - a.y) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < minDist) {
      minDist = d;
      const len = Math.sqrt(lenSq) || 1;
      flowX = dx / len;
      flowY = dy / len;
    }
  }
  return { dist: minDist, inRiver: minDist < RIVER_HALF_WIDTH, flowX, flowY };
}

export function isOnBridge(x, y) {
  for (const b of BRIDGES) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return true;
  }
  return false;
}

export function isOnPier(x, y) {
  return x >= PIER.x && x <= PIER.x + PIER.w && y >= PIER.y && y <= PIER.y + PIER.h;
}

export function isInPool(x, y) {
  const p = WATER_RECTS.pool;
  return x >= p.x + 8 && x <= p.x + p.w - 8 && y >= p.y + 8 && y <= p.y + p.h - 8;
}

export function isInOcean(x, y) {
  if (isOnPier(x, y)) return false;
  return y > WATER_RECTS.oceanY;
}

export function getWaterState(x, y, onBridgeAllowed = true) {
  if (isInPool(x, y)) return { inWater: true, kind: 'pool', flowX: 0, flowY: 0 };
  if (isInOcean(x, y)) return { inWater: true, kind: 'ocean', flowX: 0, flowY: 0 };
  const river = getRiverSample(x, y);
  if (river.inRiver && !(onBridgeAllowed && isOnBridge(x, y))) {
    return { inWater: true, kind: 'river', flowX: river.flowX, flowY: river.flowY };
  }
  return { inWater: false, kind: null, flowX: 0, flowY: 0 };
}
