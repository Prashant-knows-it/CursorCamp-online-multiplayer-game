import { SEASHELL_LOCATIONS } from './constants.js';
import {
  BONGO_DRUMS,
  CATS,
  GARDEN_PLOTS,
  MARSHMALLOW_STICKS,
  SEATS,
  STRUCTURES,
  WATER_RECTS,
  XYLOPHONE_KEYS,
} from './worldData.js';

const FISH_CATCHES = [
  '🐟 Rainbow Trout!',
  '🥾 Soggy Camp Boot!',
  '🦀 Pinchy Beach Crab!',
  '⭐ Glitter Starfish!',
  '🍾 Message in a Bottle!',
  '🐠 Neon Sunfish!',
  '🦆 Tiny Rubber Duck!',
  '💎 Shiny Sea Glass!',
];

const FOUNTAIN_WISHES = [
  "✨ Wished for endless s'mores!",
  '✨ Wished for sunny camp days!',
  '✨ Wished for 100 cozy cats!',
  '✨ Wished for a golden seashell!',
  '✨ Wished for starry campfire nights!',
  '✨ Wished for giant rainbows!',
  '✨ Wished for best camp friends!',
];

export function pickRandomWish() {
  return FOUNTAIN_WISHES[Math.floor(Math.random() * FOUNTAIN_WISHES.length)];
}

export function getCarouselHorsePos(carousel, index) {
  const c = STRUCTURES.carousel;
  const a = carousel.angle + (index * Math.PI * 2) / c.horses;
  return {
    x: c.x + Math.cos(a) * (c.r - 24),
    y: c.y + Math.sin(a) * (c.r - 24),
    angle: a,
  };
}

export function spawnSoapBubble(entities, x, y) {
  if (entities.bubbles.length > 26) entities.bubbles.shift();
  entities.bubbles.push({
    id: `bub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    x: x + (Math.random() - 0.5) * 24,
    y: y + (Math.random() - 0.5) * 16,
    vx: (Math.random() - 0.5) * 48 + 18,
    vy: -28 - Math.random() * 34,
    r: 13 + Math.random() * 13,
    life: 9 + Math.random() * 4,
    wobble: Math.random() * Math.PI * 2,
  });
}

export function createBalloons() {
  const b = STRUCTURES.balloonBoard;
  const colors = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#c084fc'];
  return colors.map((color, i) => ({
    id: `bal_${i}`,
    x: b.x + 25 + i * 29,
    y: b.y + 42 + (i % 2) * 18,
    color,
    popped: false,
    bobPhase: i * 1.1,
  }));
}

export function createWorldEntities(savedState) {
  return {
    seashells: SEASHELL_LOCATIONS.map((s) => ({
      ...s,
      collected: savedState.collectedShells.includes(s.id),
      bobPhase: Math.random() * Math.PI * 2,
    })),

    cats: CATS.map((c) => ({
      ...c,
      homeX: c.x,
      homeY: c.y,
      petCooldown: 0,
      happyTimer: 0,
      loveCount: 0,
      followTimer: 0,
      heartEmitTimer: 0,
      tailPhase: Math.random() * Math.PI * 2,
      walkPhase: 0,
    })),

    garden: GARDEN_PLOTS.map((g) => ({
      ...g,
      bloom: savedState.badges.includes('green_thumb') ? 1 : 0,
      targetBloom: savedState.badges.includes('green_thumb') ? 1 : 0,
    })),

    seats: SEATS.map((s) => ({ ...s })),

    marshmallow: {
      active: false,
      stickId: null,
      roastProgress: 0,
      status: 'raw',
    },

    treasure: {
      digs: savedState.badges.includes('treasure_hunter') ? 3 : 0,
      opened: savedState.badges.includes('treasure_hunter'),
    },

    soccer: {
      x: STRUCTURES.soccer.x + STRUCTURES.soccer.w / 2,
      y: STRUCTURES.soccer.y + STRUCTURES.soccer.h / 2,
      vx: 0,
      vy: 0,
      radius: 16,
      spin: 0,
      goalCooldown: 0,
      scoreLeft: 0,
      scoreRight: 0,
      netShakeLeft: 0,
      netShakeRight: 0,
    },

    // Basketball court mini-game!
    basketball: {
      x: STRUCTURES.basketball.x + 190,
      y: STRUCTURES.basketball.y + STRUCTURES.basketball.h / 2,
      vx: 0,
      vy: 0,
      radius: 15,
      spin: 0,
      score: 0,
      cooldown: 0,
      hoopShake: 0,
    },

    // Mini-Golf hole!
    miniGolf: {
      x: STRUCTURES.miniGolf.teeX,
      y: STRUCTURES.miniGolf.teeY,
      vx: 0,
      vy: 0,
      radius: 8,
      holesInOne: 0,
      cooldown: 0,
    },

    // Carnival Balloon Pop target board!
    balloons: createBalloons(),

    // Carnival Ferris Wheel & Carousel
    ferrisWheel: {
      angle: 0,
      riddenGondola: -1,
    },
    carousel: {
      angle: 0,
      riddenHorse: -1,
    },

    // Giant Bubble Machine bubbles
    bubbles: [],
    bubbleAutoTimer: 0,

    // Royal Beach Sandcastle (0..4 build stages!)
    sandcastle: {
      stage: 0,
    },

    // Giant bouncy beach ball on the sunny beach!
    beachBall: {
      x: 1255,
      y: 2610,
      vx: 0,
      vy: 0,
      radius: 28,
      spin: 0,
      bounce: 0,
    },

    // 3 Squeaky Rubber Ducks in the pool & lazy river!
    ducks: [
      { id: 'd1', x: WATER_RECTS.pool.x + 170, y: WATER_RECTS.pool.y + 115, vx: 0, vy: 0, quackTimer: 0, phase: 0, home: 'pool' },
      { id: 'd2', x: WATER_RECTS.pool.x + 455, y: WATER_RECTS.pool.y + 275, vx: 0, vy: 0, quackTimer: 0, phase: 2.1, home: 'pool' },
      { id: 'd3', x: 4205, y: 1280, vx: 0, vy: 0, quackTimer: 0, phase: 4.0, home: 'river' },
    ],

    fountainWishTimer: 0,

    xylophoneGlow: XYLOPHONE_KEYS.map(() => 0),
    bongoBounce: BONGO_DRUMS.map(() => 0),
    trampolineBounce: 0,

    fishing: {
      state: 'idle',
      timer: 0,
      bobberX: STRUCTURES.fishingSpot.x + 38,
      bobberY: STRUCTURES.fishingSpot.y + 34,
    },

    fireworks: [],

    butterflies: Array.from({ length: 24 }, (_, i) => ({
      x: 1320 + (i % 6) * 225 + Math.random() * 75,
      y: 720 + Math.floor(i / 6) * 210 + Math.random() * 55,
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      color: ['#ff8fab', '#ffd166', '#90dbf4', '#cdb4db', '#ff9f1c'][i % 5],
      wingPhase: Math.random() * Math.PI * 2,
    })),

    fireflies: Array.from({ length: 30 }, (_, i) => ({
      baseX: 280 + ((i * 277) % 3960),
      baseY: 190 + ((i * 193) % 1980),
      phase: i * 1.13,
    })),

    flamingo: {
      x: WATER_RECTS.pool.x + 355,
      y: WATER_RECTS.pool.y + 245,
      vx: 0,
      vy: 0,
      bobPhase: 0,
      riddenByPlayer: false,
    },

    gong: {
      shake: 0,
      rings: 0,
      lastRingTime: 0,
    },

    theater: {
      dvdX: 60,
      dvdY: 45,
      dvdVx: 52,
      dvdVy: 38,
      colorIndex: 0,
      filmTime: 0,
    },

    particles: [],
    ripples: [],
    floatingTexts: [],
  };
}

export function launchFirework(entities, startX, startY) {
  const palette = [
    ['#ff6b6b', '#ffd166', '#ffffff'],
    ['#4ecdc4', '#90dbf4', '#ffffff'],
    ['#c77dff', '#ff8fab', '#fef08a'],
    ['#52b788', '#fde047', '#ffffff'],
  ][Math.floor(Math.random() * 4)];

  entities.fireworks.push({
    x: startX,
    y: startY,
    vx: (Math.random() - 0.5) * 48,
    vy: -320 - Math.random() * 80,
    fuse: 0.44 + Math.random() * 0.14,
    colors: palette,
  });
}

export function pickRandomFishCatch() {
  return FISH_CATCHES[Math.floor(Math.random() * FISH_CATCHES.length)];
}

export function spawnRipple(entities, x, y, color = 'rgba(255,255,255,0.65)', maxRadius = 42, lineWidth = 2.5) {
  entities.ripples.push({
    x,
    y,
    radius: 6,
    maxRadius,
    alpha: 0.85,
    color,
    lineWidth,
  });
}

export function spawnParticles(entities, x, y, count, opts = {}) {
  const {
    colors = ['#ffffff', '#ffd166', '#ff6b6b'],
    speedMin = 40,
    speedMax = 140,
    sizeMin = 3,
    sizeMax = 7,
    lifeMin = 0.45,
    lifeMax = 0.95,
    gravity = 0,
    shape = 'circle', // circle | heart | star | flower | ember
  } = opts;

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    entities.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (gravity > 0 ? 55 : 0),
      size: sizeMin + Math.random() * (sizeMax - sizeMin),
      color: colors[Math.floor(Math.random() * colors.length)],
      life: lifeMin + Math.random() * (lifeMax - lifeMin),
      maxLife: lifeMax,
      gravity,
      shape,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
    });
  }
}

export function spawnFloatingText(entities, x, y, text, color = '#1e293b') {
  entities.floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 1.65,
    maxLife: 1.65,
  });
}

export function getFerrisGondolaPos(ferris, index) {
  const fw = STRUCTURES.ferrisWheel;
  const a = ferris.angle + (index * Math.PI * 2) / fw.gondolas;
  return {
    x: fw.x + Math.cos(a) * fw.r,
    y: fw.y + Math.sin(a) * fw.r,
  };
}

export function updateEntities(entities, dt, time, player, campmates, callbacks) {
  // Ripples
  for (let i = entities.ripples.length - 1; i >= 0; i--) {
    const r = entities.ripples[i];
    r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 3.8) + dt * 22;
    r.alpha -= dt * 0.9;
    if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
      entities.ripples.splice(i, 1);
    }
  }

  // Particles
  for (let i = entities.particles.length - 1; i >= 0; i--) {
    const p = entities.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      entities.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.92, dt * 60);
    p.vy *= Math.pow(0.92, dt * 60);
    p.rotation += p.vRot * dt;
  }

  // Floating texts
  for (let i = entities.floatingTexts.length - 1; i >= 0; i--) {
    const ft = entities.floatingTexts[i];
    ft.life -= dt;
    ft.y -= dt * 34;
    if (ft.life <= 0) {
      entities.floatingTexts.splice(i, 1);
    }
  }

  // Fireworks rockets
  for (let i = entities.fireworks.length - 1; i >= 0; i--) {
    const fw = entities.fireworks[i];
    fw.x += fw.vx * dt;
    fw.y += fw.vy * dt;
    fw.vy += 120 * dt;
    fw.fuse -= dt;
    if (Math.random() < 0.7) {
      entities.particles.push({
        x: fw.x,
        y: fw.y,
        vx: (Math.random() - 0.5) * 24,
        vy: 30 + Math.random() * 25,
        size: 2.5,
        color: '#fef08a',
        life: 0.3,
        maxLife: 0.3,
        gravity: 0,
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
    if (fw.fuse <= 0) {
      spawnParticles(entities, fw.x, fw.y, 34, {
        colors: fw.colors,
        speedMin: 80,
        speedMax: 240,
        sizeMin: 3.5,
        sizeMax: 7.5,
        lifeMin: 0.65,
        lifeMax: 1.25,
        gravity: 90,
        shape: 'star',
      });
      spawnRipple(entities, fw.x, fw.y, fw.colors[0], 95, 3.5);
      entities.fireworks.splice(i, 1);
    }
  }

  // Ferris wheel & Carousel gentle rotation
  entities.ferrisWheel.angle += dt * 0.36;
  entities.carousel.angle += dt * 0.72;

  // Giant Poolside Bubble Machine gentle ambient bubbles
  entities.bubbleAutoTimer -= dt;
  if (entities.bubbleAutoTimer <= 0 && entities.bubbles.length < 14) {
    entities.bubbleAutoTimer = 1.1;
    spawnSoapBubble(entities, STRUCTURES.bubbleMachine.x, STRUCTURES.bubbleMachine.y - 16);
  }
  for (let i = entities.bubbles.length - 1; i >= 0; i--) {
    const bub = entities.bubbles[i];
    bub.life -= dt;
    bub.wobble += dt * 3;
    bub.x += (bub.vx + Math.sin(bub.wobble) * 18) * dt;
    bub.y += bub.vy * dt;
    if (bub.life <= 0) entities.bubbles.splice(i, 1);
  }

  // Campfire embers
  if (Math.random() < dt * 7) {
    entities.particles.push({
      x: STRUCTURES.campfire.x + (Math.random() - 0.5) * 26,
      y: STRUCTURES.campfire.y + (Math.random() - 0.5) * 18,
      vx: (Math.random() - 0.5) * 18,
      vy: -35 - Math.random() * 35,
      size: 2.2 + Math.random() * 2.5,
      color: Math.random() > 0.4 ? '#ff9f1c' : '#ffd166',
      life: 0.9 + Math.random() * 0.7,
      maxLife: 1.6,
      gravity: -8,
      shape: 'ember',
      rotation: 0,
      vRot: 0,
    });
  }

  for (let i = 0; i < entities.xylophoneGlow.length; i++) {
    if (entities.xylophoneGlow[i] > 0) entities.xylophoneGlow[i] = Math.max(0, entities.xylophoneGlow[i] - dt * 2.8);
  }
  for (let i = 0; i < entities.bongoBounce.length; i++) {
    if (entities.bongoBounce[i] > 0) entities.bongoBounce[i] = Math.max(0, entities.bongoBounce[i] - dt * 4.5);
  }
  if (entities.trampolineBounce > 0) {
    entities.trampolineBounce = Math.max(0, entities.trampolineBounce - dt * 3.4);
  }
  if (entities.fountainWishTimer > 0) {
    entities.fountainWishTimer = Math.max(0, entities.fountainWishTimer - dt);
  }

  // Pier fishing
  const fish = entities.fishing;
  if (fish.state === 'waiting') {
    fish.timer -= dt;
    if (fish.timer <= 0) {
      fish.state = 'bite';
      fish.timer = 3.2;
      spawnRipple(entities, fish.bobberX, fish.bobberY, '#ffffff', 38, 3);
      spawnFloatingText(entities, fish.bobberX, fish.bobberY - 22, '🎣 BITE! Click now!', '#0284c7');
      callbacks.onFishBite?.();
    }
  } else if (fish.state === 'bite') {
    fish.timer -= dt;
    if (fish.timer <= 0) {
      fish.state = 'idle';
      spawnFloatingText(entities, fish.bobberX, fish.bobberY - 16, 'It slipped away! 🐟', '#64748b');
    }
  }

  // Squeaky rubber ducks
  const pool = WATER_RECTS.pool;
  for (const duck of entities.ducks) {
    duck.phase += dt * 3.2;
    if (duck.quackTimer > 0) duck.quackTimer = Math.max(0, duck.quackTimer - dt);

    const dPlayer = Math.hypot(duck.x - player.x, duck.y - player.y);
    if (dPlayer < 52 && dPlayer > 1) {
      duck.vx += ((duck.x - player.x) / dPlayer) * 110 * dt;
      duck.vy += ((duck.y - player.y) / dPlayer) * 110 * dt;
    }

    if (duck.home === 'pool') {
      duck.vx += Math.cos(time * 0.7 + duck.phase) * 14 * dt;
      duck.vy += Math.sin(time * 0.9 + duck.phase) * 14 * dt;
      duck.x += duck.vx * dt;
      duck.y += duck.vy * dt;
      duck.vx *= Math.pow(0.94, dt * 60);
      duck.vy *= Math.pow(0.94, dt * 60);
      duck.x = Math.max(pool.x + 28, Math.min(pool.x + pool.w - 28, duck.x));
      duck.y = Math.max(pool.y + 28, Math.min(pool.y + pool.h - 28, duck.y));
    } else {
      duck.y += 28 * dt + duck.vy * dt;
      duck.x += Math.sin(time * 1.4) * 12 * dt + duck.vx * dt;
      duck.vx *= 0.92;
      duck.vy *= 0.92;
      if (duck.y > 2680) {
        duck.y = 140;
        duck.x = 4235;
      }
      duck.x = Math.max(4120, Math.min(4280, duck.x));
    }
  }

  // Butterflies
  for (const bf of entities.butterflies) {
    bf.wingPhase += dt * 16;
    bf.vx += (Math.random() - 0.5) * 140 * dt;
    bf.vy += (Math.random() - 0.5) * 140 * dt;
    const dp = Math.hypot(bf.x - player.x, bf.y - player.y);
    if (dp < 85 && dp > 1) {
      bf.vx += ((bf.x - player.x) / dp) * 260 * dt;
      bf.vy += ((bf.y - player.y) / dp) * 260 * dt;
    }
    const spd = Math.hypot(bf.vx, bf.vy);
    if (spd > 95) {
      bf.vx = (bf.vx / spd) * 95;
      bf.vy = (bf.vy / spd) * 95;
    }
    bf.x += bf.vx * dt;
    bf.y += bf.vy * dt;
    if (bf.x < 1280 || bf.x > 2680) bf.vx *= -1;
    if (bf.y < 680 || bf.y > 1640) bf.vy *= -1;
  }

  // Cats & Puppy (including adorable 30-second follow mode when given lots of love!)
  for (const cat of entities.cats) {
    cat.tailPhase += dt * (cat.happyTimer > 0 || cat.followTimer > 0 ? 10 : cat.kind === 'dog' ? 5.5 : 2.2);
    if (cat.petCooldown > 0) cat.petCooldown = Math.max(0, cat.petCooldown - dt);
    if (cat.happyTimer > 0) cat.happyTimer = Math.max(0, cat.happyTimer - dt);

    if (cat.followTimer > 0) {
      cat.followTimer = Math.max(0, cat.followTimer - dt);
      cat.sleeping = false;

      // Follow player playfully, keeping a cute ~48px companion distance!
      const dx = player.x - cat.x;
      const dy = player.y - cat.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 48) {
        const speed = Math.min(340, Math.max(125, dist * 2.4));
        cat.x += (dx / dist) * speed * dt;
        cat.y += (dy / dist) * speed * dt;
        cat.walkPhase += dt * 16;
      } else {
        cat.walkPhase *= 0.85;
      }

      // Emit occasional happy floating hearts while following!
      cat.heartEmitTimer -= dt;
      if (cat.heartEmitTimer <= 0) {
        cat.heartEmitTimer = 1.6 + Math.random() * 1.1;
        spawnParticles(entities, cat.x, cat.y - 12, 2, {
          speedMin: 18,
          speedMax: 45,
          lifeMin: 0.7,
          lifeMax: 1.1,
          shape: 'heart',
        });
      }

      if (cat.followTimer === 0) {
        cat.loveCount = 0;
        spawnFloatingText(entities, cat.x, cat.y - 22, `${cat.name} trotted home~ 🐾`, '#c2410c');
      }
    } else {
      // Gently trot back toward home spot if away from home
      const hdx = cat.homeX - cat.x;
      const hdy = cat.homeY - cat.y;
      const hDist = Math.hypot(hdx, hdy);
      if (hDist > 6) {
        const spd = Math.min(180, hDist * 1.6);
        cat.x += (hdx / hDist) * spd * dt;
        cat.y += (hdy / hDist) * spd * dt;
        cat.walkPhase += dt * 10;
      } else {
        cat.walkPhase = 0;
      }
    }
  }

  // Garden bloom
  for (const plot of entities.garden) {
    if (plot.bloom < plot.targetBloom) {
      plot.bloom = Math.min(plot.targetBloom, plot.bloom + dt * 1.4);
    }
  }

  if (entities.gong.shake > 0) {
    entities.gong.shake = Math.max(0, entities.gong.shake - dt * 2.5);
  }

  // Marshmallow roasting
  const m = entities.marshmallow;
  if (m.active) {
    const distFire = Math.hypot(player.x - STRUCTURES.campfire.x, player.y - STRUCTURES.campfire.y);
    if (distFire > 230) {
      m.active = false;
      m.roastProgress = 0;
      m.status = 'raw';
    } else {
      const roastSpeed = distFire < 120 ? 0.27 : 0.16;
      m.roastProgress = Math.min(1.15, m.roastProgress + dt * roastSpeed);
      if (m.roastProgress < 0.5) {
        m.status = 'raw';
      } else if (m.roastProgress <= 0.92) {
        if (m.status !== 'golden') {
          m.status = 'golden';
          callbacks.onMarshmallowGolden?.();
        }
      } else {
        m.status = 'burnt';
      }
    }
  }

  // Outdoor theater
  const th = entities.theater;
  th.filmTime += dt;
  th.dvdX += th.dvdVx * dt;
  th.dvdY += th.dvdVy * dt;
  const maxW = STRUCTURES.theater.screenW - 84;
  const maxH = STRUCTURES.theater.screenH - 46;
  if (th.dvdX < 18 || th.dvdX > maxW) {
    th.dvdVx *= -1;
    th.dvdX = Math.max(18, Math.min(maxW, th.dvdX));
    th.colorIndex = (th.colorIndex + 1) % 5;
  }
  if (th.dvdY < 18 || th.dvdY > maxH) {
    th.dvdVy *= -1;
    th.dvdY = Math.max(18, Math.min(maxH, th.dvdY));
    th.colorIndex = (th.colorIndex + 1) % 5;
  }

  // Flamingo
  const fl = entities.flamingo;
  fl.bobPhase += dt * 2.6;
  if (fl.riddenByPlayer) {
    const targetX = Math.max(pool.x + 42, Math.min(pool.x + pool.w - 42, player.x));
    const targetY = Math.max(pool.y + 42, Math.min(pool.y + pool.h - 42, player.y));
    fl.x += (targetX - fl.x) * Math.min(1, dt * 8);
    fl.y += (targetY - fl.y) * Math.min(1, dt * 8);
    if (
      player.x < pool.x - 42 ||
      player.x > pool.x + pool.w + 42 ||
      player.y < pool.y - 42 ||
      player.y > pool.y + pool.h + 42
    ) {
      fl.riddenByPlayer = false;
    }
  } else {
    fl.x += Math.cos(time * 0.55) * dt * 10;
    fl.y += Math.sin(time * 0.72) * dt * 8;
    fl.x = Math.max(pool.x + 55, Math.min(pool.x + pool.w - 55, fl.x));
    fl.y = Math.max(pool.y + 55, Math.min(pool.y + pool.h - 55, fl.y));
  }

  // Sports & Mini-Games
  updateBeachBall(entities, dt, player, campmates, callbacks);
  updateSoccer(entities, dt, player, campmates, callbacks);
  updateBasketball(entities, dt, player, campmates, callbacks);
  updateMiniGolf(entities, dt, player, callbacks);
}

function updateBasketball(entities, dt, player, campmates, callbacks) {
  const b = entities.basketball;
  const c = STRUCTURES.basketball;
  if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - dt);
  if (b.hoopShake > 0) b.hoopShake = Math.max(0, b.hoopShake - dt * 3);

  const actors = [
    { x: player.x, y: player.y, vx: player.vx, vy: player.vy, isPlayer: true },
    ...campmates.map((m) => ({ x: m.x, y: m.y, vx: m.vx, vy: m.vy, isPlayer: false })),
  ];
  for (const a of actors) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const hit = b.radius + 16;
    if (dist > 0.1 && dist < hit) {
      const nx = dx / dist;
      const ny = dy / dist;
      const power = Math.max(180, Math.min(540, Math.hypot(a.vx, a.vy) * 1.15 + 160));
      b.vx = nx * power + a.vx * 0.3;
      b.vy = ny * power + a.vy * 0.3;
      b.x = a.x + nx * (hit + 1);
      b.y = a.y + ny * (hit + 1);
      if (a.isPlayer) callbacks.onBasketballDribble?.();
    }
  }

  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.vx *= Math.pow(0.96, dt * 60);
  b.vy *= Math.pow(0.96, dt * 60);
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.04;

  // Hoop score check!
  if (b.cooldown <= 0 && Math.hypot(b.x - c.hoopX, b.y - c.hoopY) < c.hoopR + 4) {
    b.score += 1;
    b.hoopShake = 1;
    b.cooldown = 1.6;
    b.vx *= 0.2;
    b.vy *= 0.2;
    callbacks.onBasketballScore?.(c.hoopX, c.hoopY);
    setTimeout(() => {
      b.x = c.x + 185;
      b.y = c.y + c.h / 2;
      b.vx = 0;
      b.vy = 0;
    }, 900);
  }

  // Bounce off court edges
  const pad = b.radius;
  if (b.x < c.x + pad) {
    b.x = c.x + pad;
    b.vx = Math.abs(b.vx) * 0.8;
  } else if (b.x > c.x + c.w - pad) {
    b.x = c.x + c.w - pad;
    b.vx = -Math.abs(b.vx) * 0.8;
  }
  if (b.y < c.y + pad) {
    b.y = c.y + pad;
    b.vy = Math.abs(b.vy) * 0.8;
  } else if (b.y > c.y + c.h - pad) {
    b.y = c.y + c.h - pad;
    b.vy = -Math.abs(b.vy) * 0.8;
  }
}

function updateMiniGolf(entities, dt, player, callbacks) {
  const g = entities.miniGolf;
  const mg = STRUCTURES.miniGolf;
  if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);

  const dx = g.x - player.x;
  const dy = g.y - player.y;
  const dist = Math.hypot(dx, dy);
  const hit = g.radius + 15;
  if (dist > 0.1 && dist < hit) {
    const nx = dx / dist;
    const ny = dy / dist;
    const power = Math.max(130, Math.min(360, Math.hypot(player.vx, player.vy) * 0.9 + 115));
    g.vx = nx * power;
    g.vy = ny * power;
    g.x = player.x + nx * (hit + 1);
    g.y = player.y + ny * (hit + 1);
    callbacks.onGolfPutt?.();
  }

  g.x += g.vx * dt;
  g.y += g.vy * dt;
  g.vx *= Math.pow(0.955, dt * 60);
  g.vy *= Math.pow(0.955, dt * 60);

  // Center wooden bumper obstacle
  const bx = mg.x + mg.w * 0.5;
  const by = mg.y + mg.h * 0.5;
  if (Math.abs(g.x - bx) < 12 + g.radius && Math.abs(g.y - by) < 36 + g.radius) {
    g.vx = -g.vx * 0.85;
    g.x += Math.sign(g.vx || 1) * 8;
  }

  // Check hole-in-one!
  if (g.cooldown <= 0 && Math.hypot(g.x - mg.holeX, g.y - mg.holeY) < 16) {
    g.holesInOne += 1;
    g.cooldown = 1.8;
    g.vx = 0;
    g.vy = 0;
    callbacks.onGolfScore?.(mg.holeX, mg.holeY);
    setTimeout(() => {
      g.x = mg.teeX;
      g.y = mg.teeY;
    }, 1000);
  }

  // Green bounds
  const pad = g.radius + 8;
  if (g.x < mg.x + pad) {
    g.x = mg.x + pad;
    g.vx = Math.abs(g.vx) * 0.8;
  } else if (g.x > mg.x + mg.w - pad) {
    g.x = mg.x + mg.w - pad;
    g.vx = -Math.abs(g.vx) * 0.8;
  }
  if (g.y < mg.y + pad) {
    g.y = mg.y + pad;
    g.vy = Math.abs(g.vy) * 0.8;
  } else if (g.y > mg.y + mg.h - pad) {
    g.y = mg.y + mg.h - pad;
    g.vy = -Math.abs(g.vy) * 0.8;
  }
}

function updateBeachBall(entities, dt, player, campmates, callbacks) {
  const b = entities.beachBall;
  if (b.bounce > 0) b.bounce = Math.max(0, b.bounce - dt * 2.5);

  const actors = [
    { x: player.x, y: player.y, vx: player.vx, vy: player.vy, isPlayer: true },
    ...campmates.map((c) => ({ x: c.x, y: c.y, vx: c.vx, vy: c.vy, isPlayer: false })),
  ];

  for (const a of actors) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const hitDist = b.radius + 16;
    if (dist > 0.1 && dist < hitDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      const power = Math.max(170, Math.min(440, Math.hypot(a.vx, a.vy) * 1.1 + 155));
      b.vx = nx * power;
      b.vy = ny * power;
      b.bounce = 1;
      b.x = a.x + nx * (hitDist + 2);
      b.y = a.y + ny * (hitDist + 2);
      if (a.isPlayer) callbacks.onBeachBallBump?.();
    }
  }

  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.vx *= Math.pow(0.968, dt * 60);
  b.vy *= Math.pow(0.968, dt * 60);
  b.spin += Math.hypot(b.vx, b.vy) * dt * 0.03;

  if (b.x < 70) {
    b.x = 70;
    b.vx = Math.abs(b.vx) * 0.8;
  } else if (b.x > 4520) {
    b.x = 4520;
    b.vx = -Math.abs(b.vx) * 0.8;
  }
  if (b.y < 2360) {
    b.y = 2360;
    b.vy = Math.abs(b.vy) * 0.8;
  } else if (b.y > 2920) {
    b.y = 2920;
    b.vy = -Math.abs(b.vy) * 0.8;
  }
}

function updateSoccer(entities, dt, player, campmates, callbacks) {
  const ball = entities.soccer;
  const field = STRUCTURES.soccer;

  if (ball.goalCooldown > 0) ball.goalCooldown = Math.max(0, ball.goalCooldown - dt);
  if (ball.netShakeLeft > 0) ball.netShakeLeft = Math.max(0, ball.netShakeLeft - dt * 3);
  if (ball.netShakeRight > 0) ball.netShakeRight = Math.max(0, ball.netShakeRight - dt * 3);

  const actors = [
    { x: player.x, y: player.y, vx: player.vx, vy: player.vy, isPlayer: true },
    ...campmates.map((c) => ({ x: c.x, y: c.y, vx: c.vx, vy: c.vy, isPlayer: false })),
  ];

  for (const a of actors) {
    const dx = ball.x - a.x;
    const dy = ball.y - a.y;
    const dist = Math.hypot(dx, dy);
    const hitDist = ball.radius + 16;
    if (dist > 0.1 && dist < hitDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      const actorSpeed = Math.hypot(a.vx, a.vy);
      const kickPower = Math.max(165, Math.min(560, actorSpeed * 1.2 + 150));
      ball.vx = nx * kickPower + a.vx * 0.35;
      ball.vy = ny * kickPower + a.vy * 0.35;
      ball.x = a.x + nx * (hitDist + 1);
      ball.y = a.y + ny * (hitDist + 1);
      if (a.isPlayer) callbacks.onSoccerKick?.();
    }
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.pow(0.958, dt * 60);
  ball.vx *= friction;
  ball.vy *= friction;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.04;

  const inGoalY = ball.y > field.leftGoal.y + 8 && ball.y < field.leftGoal.y + field.leftGoal.h - 8;
  if (ball.goalCooldown <= 0 && inGoalY) {
    if (ball.x < field.x + 2) {
      ball.scoreRight += 1;
      ball.netShakeLeft = 1;
      ball.goalCooldown = 2.0;
      callbacks.onSoccerGoal?.(field.leftGoal.x + 20, ball.y);
      resetBallDelayed(ball, field);
      return;
    }
    if (ball.x > field.x + field.w - 2) {
      ball.scoreLeft += 1;
      ball.netShakeRight = 1;
      ball.goalCooldown = 2.0;
      callbacks.onSoccerGoal?.(field.rightGoal.x + 12, ball.y);
      resetBallDelayed(ball, field);
      return;
    }
  }

  const pad = ball.radius;
  if (ball.y < field.y + pad) {
    ball.y = field.y + pad;
    ball.vy = Math.abs(ball.vy) * 0.78;
  } else if (ball.y > field.y + field.h - pad) {
    ball.y = field.y + field.h - pad;
    ball.vy = -Math.abs(ball.vy) * 0.78;
  }

  if (!inGoalY) {
    if (ball.x < field.x + pad) {
      ball.x = field.x + pad;
      ball.vx = Math.abs(ball.vx) * 0.78;
    } else if (ball.x > field.x + field.w - pad) {
      ball.x = field.x + field.w - pad;
      ball.vx = -Math.abs(ball.vx) * 0.78;
    }
  } else {
    if (ball.x < field.leftGoal.x + 6) {
      ball.x = field.leftGoal.x + 6;
      ball.vx = Math.abs(ball.vx) * 0.35;
    } else if (ball.x > field.rightGoal.x + field.rightGoal.w - 6) {
      ball.x = field.rightGoal.x + field.rightGoal.w - 6;
      ball.vx = -Math.abs(ball.vx) * 0.35;
    }
  }
}

function resetBallDelayed(ball, field) {
  setTimeout(() => {
    ball.x = field.x + field.w / 2;
    ball.y = field.y + field.h / 2;
    ball.vx = 0;
    ball.vy = 0;
  }, 1250);
}

export function getMarshmallowSticks() {
  return MARSHMALLOW_STICKS;
}
