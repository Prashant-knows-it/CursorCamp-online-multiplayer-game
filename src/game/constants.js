export const WORLD_WIDTH = 4600;
export const WORLD_HEIGHT = 3200;

export const FLAGS = [
  { code: 'US', emoji: '🇺🇸', name: 'United States' },
  { code: 'GB', emoji: '🇬🇧', name: 'United Kingdom' },
  { code: 'CA', emoji: '🇨🇦', name: 'Canada' },
  { code: 'JP', emoji: '🇯🇵', name: 'Japan' },
  { code: 'KR', emoji: '🇰🇷', name: 'South Korea' },
  { code: 'DE', emoji: '🇩🇪', name: 'Germany' },
  { code: 'FR', emoji: '🇫🇷', name: 'France' },
  { code: 'BR', emoji: '🇧🇷', name: 'Brazil' },
  { code: 'IN', emoji: '🇮🇳', name: 'India' },
  { code: 'AU', emoji: '🇦🇺', name: 'Australia' },
  { code: 'MX', emoji: '🇲🇽', name: 'Mexico' },
  { code: 'SE', emoji: '🇸🇪', name: 'Sweden' },
  { code: 'NL', emoji: '🇳🇱', name: 'Netherlands' },
  { code: 'ES', emoji: '🇪🇸', name: 'Spain' },
  { code: 'IT', emoji: '🇮🇹', name: 'Italy' },
  { code: 'PH', emoji: '🇵🇭', name: 'Philippines' },
  { code: 'NZ', emoji: '🇳🇿', name: 'New Zealand' },
  { code: 'AR', emoji: '🇦🇷', name: 'Argentina' },
];

export const CAFE_DRINKS = [
  {
    id: 'lemon_juice',
    name: 'Fresh Lemon Juice',
    icon: '🍋',
    color: '#fde047',
    tag: 'Zesty & Refreshing',
    description: 'Chilled hand-squeezed camp lemonade with mint leaves.',
    toast: 'Sipping zesty Fresh Lemon Juice! 🍋✨',
  },
  {
    id: 'berry_smoothie',
    name: 'Berry Blast Smoothie',
    icon: '🍓',
    color: '#fb7185',
    tag: 'Sweet Favorite',
    description: 'Blended wild strawberries, raspberries, and honey.',
    toast: 'Mmmm! Sweet Berry Blast Smoothie! 🍓💖',
  },
  {
    id: 'coconut_water',
    name: 'Chilled Coconut Water',
    icon: '🥥',
    color: '#38bdf8',
    tag: 'Island Chill',
    description: 'Served straight in a palm coconut with a tiny umbrella.',
    toast: 'Tropical Chilled Coconut Water! 🥥🌴',
  },
  {
    id: 'iced_latte',
    name: 'Iced Caramel Latte',
    icon: '☕',
    color: '#d97706',
    tag: 'Speed Pep!',
    description: 'Creamy cold brew caramel latte — gives a peppy glide boost!',
    toast: 'Caramel Latte boost! Zoom zoom! ☕⚡',
    speedBoost: true,
  },
  {
    id: 'watermelon_fizz',
    name: 'Watermelon Fizz',
    icon: '🍉',
    color: '#f43f5e',
    tag: 'Bubbly',
    description: 'Sparkling chilled watermelon spritzer over crushed ice.',
    toast: 'Bubbly Watermelon Fizz! 🍉🫧',
  },
  {
    id: 'matcha_boba',
    name: 'Matcha Boba Tea',
    icon: '🍵',
    color: '#4ade80',
    tag: 'Calm Zen',
    description: 'Velvety ceremonial matcha milk tea with chewy pearls.',
    toast: 'Peaceful Matcha Boba Tea! 🍵🌿',
  },
  {
    id: 'hot_cocoa',
    name: 'Campfire Hot Cocoa',
    icon: '🍫',
    color: '#92400e',
    tag: 'Cozy Warm',
    description: 'Rich hot chocolate topped with toasted mini marshmallows.',
    toast: 'Cozy Campfire Hot Cocoa! 🍫🔥',
  },
  {
    id: 'mango_lassi',
    name: 'Golden Mango Lassi',
    icon: '🥭',
    color: '#fbbf24',
    tag: 'Tropical Gold',
    description: 'Creamy Alphonso mango yogurt swirl with cardamom.',
    toast: 'Delicious Golden Mango Lassi! 🥭✨',
  },
];

export const BADGES = [
  {
    id: 'cat_person',
    name: 'Cat Person',
    icon: '🐱',
    color: '#f4a261',
    description: 'Make friends with a camp cat or puppy.',
    hint: 'Pet any camp cat or Biscuit the Café puppy (pet 3 times and they follow you!).',
  },
  {
    id: 'cannonball',
    name: 'Cannonball!',
    icon: '💦',
    color: '#48cae4',
    description: 'Leap off the diving board into the camp pool.',
    hint: 'Click the diving board on the west edge of the swimming pool.',
  },
  {
    id: 'goal',
    name: 'Goal!',
    icon: '⚽',
    color: '#52b788',
    description: 'Score a goal on the camp soccer field.',
    hint: 'Kick the soccer ball into either net in the West Sports Complex.',
  },
  {
    id: 'slide',
    name: 'Slide!',
    icon: '🛝',
    color: '#ff6b6b',
    description: 'Zoom down one of the 3 unique camp slides.',
    hint: 'Try the Zig-Zag Canyon Slide, Aqua 360° Spiral Waterslide, or Rainbow Camelback!',
  },
  {
    id: 'beachcomber',
    name: 'Beachcomber',
    icon: '🐚',
    color: '#e9c46a',
    description: 'Collect your first seashell from the shore.',
    hint: 'Wander down to the southern Palm Beach and click a sparkling shell.',
  },
  {
    id: 'smore_please',
    name: "S'more Please",
    icon: '🍡',
    color: '#e76f51',
    description: 'Roast a golden marshmallow at the campfire.',
    hint: 'Click a roasting stick at the campfire south of the Plaza and pull off when golden!',
  },
  {
    id: 'take_a_seat',
    name: 'Take a Seat',
    icon: '🪑',
    color: '#9b72cf',
    description: 'Rest your cursor on a café chair, bench, or towel.',
    hint: 'Click any café patio seat, plaza bench, campfire log, or beach towel.',
  },
  {
    id: 'treasure_hunter',
    name: 'Treasure Hunter',
    icon: '💎',
    color: '#f59e0b',
    description: 'Uncover the camp’s buried beach treasure.',
    hint: 'Look for a suspicious X-marked sand mound near the eastern beach rocks.',
  },
  {
    id: 'green_thumb',
    name: 'Green Thumb',
    icon: '🌻',
    color: '#40916c',
    description: 'Water the camp garden and help wildflowers bloom.',
    hint: 'Visit the Camp Garden beside Pinewood Café and click the watering can or sprouts.',
  },
];

export const SHOP_ITEMS = [
  {
    id: 'camp_cap',
    name: 'Camp Cap',
    cost: 4,
    icon: '🧢',
    category: 'hat',
    description: 'Official Pinewood Cursor Camp ranger cap.',
  },
  {
    id: 'flower_crown',
    name: 'Flower Crown',
    cost: 4,
    icon: '🌸',
    category: 'hat',
    description: 'Fresh woven meadow daisies & blossoms.',
  },
  {
    id: 'cowboy_hat',
    name: 'Camp Cowboy Hat',
    cost: 5,
    icon: '🤠',
    category: 'hat',
    description: 'Yeehaw! Classic trail rider hat for camp adventures.',
  },
  {
    id: 'gold_crown',
    name: 'Golden Crown',
    cost: 7,
    icon: '👑',
    category: 'hat',
    description: 'Royal camp champion crown with gleaming jewels.',
  },
  {
    id: 'sunglasses',
    name: 'Sunglasses',
    cost: 4,
    icon: '🕶️',
    category: 'face',
    description: 'Cool retro shades for sunny boardwalk strolls.',
  },
  {
    id: 'star_shades',
    name: 'Star Shades',
    cost: 5,
    icon: '🤩',
    category: 'face',
    description: 'Funky gold star-shaped festival glasses.',
  },
  {
    id: 'shorts',
    name: 'Camp Shorts',
    cost: 4,
    icon: '🩳',
    category: 'body',
    description: 'Breezy striped swim trunks for pool & beach days.',
  },
  {
    id: 'camp_scarf',
    name: 'Scout Neckerchief',
    cost: 3,
    icon: '🧣',
    category: 'body',
    description: 'Cozy crimson scout scarf worn with pride.',
  },
  {
    id: 'rainbow_trail',
    name: 'Sparkle Trail',
    cost: 6,
    icon: '✨',
    category: 'trail',
    description: 'Leaves a shimmering pastel trail everywhere you glide!',
  },
];

export const ZONES = [
  { id: 'cave', name: 'Mysterious Cave', x: 110, y: 80, w: 460, h: 360 },
  { id: 'telescope', name: 'Stargazer Cliff', x: 600, y: 80, w: 420, h: 350 },
  { id: 'theater', name: 'Starlight Cinema', x: 1040, y: 90, w: 600, h: 420 },
  { id: 'treehouse', name: 'Pine Treehouse', x: 1890, y: 90, w: 500, h: 390 },
  { id: 'carnival', name: 'Carnival & Carousel', x: 2640, y: 80, w: 1260, h: 470 },
  { id: 'sports', name: 'West Sports Complex', x: 100, y: 690, w: 1140, h: 980 },
  { id: 'cafe', name: 'Pinewood Café & Garden', x: 1300, y: 660, w: 1380, h: 400 },
  { id: 'plaza', name: 'Fountain Village Plaza', x: 1320, y: 1100, w: 1360, h: 550 },
  { id: 'campfire', name: 'Campfire Circle', x: 1680, y: 1660, w: 780, h: 460 },
  { id: 'playground', name: 'Adventure Slide Park', x: 2660, y: 610, w: 1340, h: 660 },
  { id: 'pool', name: 'Aquatic Pool Resort', x: 2680, y: 1290, w: 1280, h: 780 },
  { id: 'river', name: 'Willow Lazy River', x: 3980, y: 0, w: 560, h: 2780 },
  { id: 'beach', name: 'Tropical Palm Beach', x: 0, y: 2340, w: 4600, h: 460 },
  { id: 'ocean', name: 'Sparkling Bay', x: 0, y: 2790, w: 4600, h: 410 },
];

export const SEASHELL_LOCATIONS = [
  { id: 'shell_1', x: 195, y: 2560, variant: 0 },
  { id: 'shell_2', x: 460, y: 2685, variant: 1 },
  { id: 'shell_3', x: 745, y: 2525, variant: 2 },
  { id: 'shell_4', x: 1035, y: 2715, variant: 0 },
  { id: 'shell_5', x: 1325, y: 2585, variant: 1 },
  { id: 'shell_6', x: 1610, y: 2725, variant: 2 },
  { id: 'shell_7', x: 1875, y: 2535, variant: 0 },
  { id: 'shell_8', x: 2245, y: 2680, variant: 1 },
  { id: 'shell_9', x: 2535, y: 2535, variant: 2 },
  { id: 'shell_10', x: 2985, y: 2715, variant: 0 },
  { id: 'shell_11', x: 3260, y: 2585, variant: 1 },
  { id: 'shell_12', x: 3520, y: 2720, variant: 2 },
  { id: 'shell_13', x: 3790, y: 2545, variant: 0 },
  { id: 'shell_14', x: 4010, y: 2690, variant: 1 },
  { id: 'shell_15', x: 4295, y: 2555, variant: 2 },
  { id: 'shell_16', x: 4455, y: 2705, variant: 0 },
  { id: 'shell_17', x: 4510, y: 2595, variant: 1 },
  // 8 hidden explorer shells across the 8 districts!
  { id: 'shell_18', x: 2047, y: 2995, variant: 2 }, // Pier tip
  { id: 'shell_19', x: 4125, y: 1410, variant: 0 }, // Willow river bank
  { id: 'shell_20', x: 1515, y: 1675, variant: 1 }, // Behind ice cream stand
  { id: 'shell_21', x: 2045, y: 1245, variant: 2 }, // By the Wishing Fountain!
  { id: 'shell_22', x: 2875, y: 1945, variant: 0 }, // By the Bubble Machine
  { id: 'shell_23', x: 3645, y: 485, variant: 1 },  // By the Merry-Go-Round Carousel
  { id: 'shell_24', x: 565, y: 365, variant: 2 },   // Near northern cave
  { id: 'shell_25', x: 4410, y: 2110, variant: 0 }, // Far eastern willow grove
];

export const RADIO_STATIONS = [
  {
    freq: 88.7,
    name: 'Pinewood Static',
    type: 'static',
    transcript: '...[soft crackle]... faint wind whistling through the pine needles...',
  },
  {
    freq: 94.3,
    name: 'Campfire Lo-Fi',
    type: 'music',
    transcript: '♪ Gentle acoustic chimes and summer evening crickets drift from the speaker ♪',
  },
  {
    freq: 101.5,
    name: 'Transmission: Harold #1',
    type: 'harold1',
    transcript:
      '"...if anyone finds this frequency—check the cave drawings north of the sports complex. The convergence point lines up at 8:47. Ring the gong three times if you hear me..."',
  },
  {
    freq: 107.9,
    name: 'Transmission: Harold #2',
    type: 'harold2',
    transcript:
      '"...we left our lemon juice recipes at the café and notes in the treehouse. Gather at the big fire south of the fountain. Don’t forget the purple beach tent..."',
  },
];
