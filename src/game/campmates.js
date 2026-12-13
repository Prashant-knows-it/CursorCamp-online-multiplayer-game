import { FLAGS, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';
import { getWaterState, SEATS, STRUCTURES, WATER_RECTS } from './worldData.js';

const WAYPOINTS = [
  { x: 2045, y: 1455, zone: 'fountain' },
  { x: 1915, y: 1345, zone: 'fountain' },
  { x: 2175, y: 1345, zone: 'fountain' },
  { x: 2045, y: 1005, zone: 'cafe' },
  { x: 2045, y: 1850, zone: 'campfire' },
  { x: 1965, y: 1915, zone: 'campfire' },
  { x: 1310, y: 380, zone: 'theater' },
  { x: 2480, y: 875, zone: 'xylophone' },
  { x: 3090, y: 1640, zone: 'pool' },
  { x: 3240, y: 1685, zone: 'pool' },
  { x: 445, y: 915, zone: 'soccer' },
  { x: 440, y: 1428, zone: 'basketball' },
  { x: 2545, y: 1365, zone: 'trampoline' },
  { x: 2775, y: 1940, zone: 'bubbles' },
  { x: 2790, y: 730, zone: 'slide_zigzag' },
  { x: 3745, y: 1365, zone: 'slide_spiral' },
  { x: 3485, y: 720, zone: 'slide_rainbow' },
  { x: 2860, y: 440, zone: 'ferris' },
  { x: 3645, y: 455, zone: 'carousel' },
  { x: 1530, y: 875, zone: 'garden' },
  { x: 1005, y: 890, zone: 'minigolf' },
  { x: 1515, y: 1435, zone: 'shop' },
  { x: 1515, y: 1615, zone: 'icecream' },
  { x: 1815, y: 2625, zone: 'fireworks' },
  { x: 2790, y: 2595, zone: 'sandcastle' },
  { x: 2047, y: 2835, zone: 'pier' },
  { x: 3090, y: 2600, zone: 'beach' },
  { x: 2160, y: 395, zone: 'treehouse' },
  { x: 790, y: 275, zone: 'telescope' },
  { x: 335, y: 340, zone: 'cave' },
  { x: 4195, y: 1420, zone: 'river' },
];

const BOT_COSMETIC_LOADOUTS = [
  ['camp_cap'],
  ['sunglasses'],
  ['shorts', 'camp_cap'],
  ['flower_crown'],
  ['cowboy_hat', 'camp_scarf'],
  ['gold_crown', 'star_shades'],
  ['star_shades', 'shorts'],
  [],
];

export function createCampmates(count = 18) {
  const mates = [];
  for (let i = 0; i < count; i++) {
    const flag = FLAGS[(i * 3 + 1) % FLAGS.length];
    const startWp = WAYPOINTS[i % WAYPOINTS.length];
    const cosmetics = [...BOT_COSMETIC_LOADOUTS[i % BOT_COSMETIC_LOADOUTS.length]];

    mates.push({
      id: `bot_${i}`,
      isRemoteHuman: false,
      flag: flag.emoji,
      flagCode: flag.code,
      x: startWp.x + (Math.random() - 0.5) * 150,
      y: startWp.y + (Math.random() - 0.5) * 150,
      vx: 0,
      vy: 0,
      targetX: startWp.x,
      targetY: startWp.y,
      speed: 110 + Math.random() * 60,
      waitTimer: 1 + Math.random() * 4,
      wiggleTimer: 0,
      wigglePhase: Math.random() * Math.PI * 2,
      emote: null,
      emoteTimer: 0,
      cosmetics,
      inWater: false,
      sittingSeatId: null,
      role: i < 2 ? 'soccer' : i < 4 ? 'pool' : i < 6 ? 'campfire' : i < 8 ? 'basketball' : 'wander',
      rippleTimer: Math.random(),
    });
  }
  return mates;
}

export function triggerBotAffectionNear(mates, x, y, radius = 260) {
  let reacted = 0;
  for (const m of mates) {
    if (Math.hypot(m.x - x, m.y - y) < radius) {
      m.wiggleTimer = 1.6;
      m.emote = ['🥰', '💖', '🤗', '💐', '✨'][Math.floor(Math.random() * 5)];
      m.emoteTimer = 2.6;
      reacted++;
    }
  }
  return reacted;
}

export function updateCampmates(mates, dt, time, player, entities, spawnRippleFn) {
  for (const m of mates) {
    if (m.isRemoteHuman) continue;

    m.wigglePhase += dt * 18;
    if (m.emoteTimer > 0) {
      m.emoteTimer = Math.max(0, m.emoteTimer - dt);
      if (m.emoteTimer === 0) m.emote = null;
    }

    const distPlayer = Math.hypot(m.x - player.x, m.y - player.y);
    if (player.isWiggling && distPlayer < 240 && m.wiggleTimer <= 0) {
      m.wiggleTimer = 1.4 + Math.random() * 0.9;
      m.emote = ['👋', '✨', '💛', '⛺', '🎵', '🥰'][Math.floor(Math.random() * 6)];
      m.emoteTimer = 2.2;
    }

    if (m.wiggleTimer > 0) {
      m.wiggleTimer = Math.max(0, m.wiggleTimer - dt);
      const wx = Math.cos(m.wigglePhase) * 90;
      const wy = Math.sin(m.wigglePhase * 1.4) * 55;
      m.vx = wx;
      m.vy = wy;
      m.x += wx * dt;
      m.y += wy * dt;
      continue;
    }

    if (m.role === 'soccer') {
      const ball = entities.soccer;
      const goalX = m.id === 'bot_0' ? STRUCTURES.soccer.rightGoal.x : STRUCTURES.soccer.leftGoal.x;
      const dxGoal = goalX - ball.x;
      const dyGoal = STRUCTURES.soccer.y + STRUCTURES.soccer.h / 2 - ball.y;
      const len = Math.hypot(dxGoal, dyGoal) || 1;
      m.targetX = ball.x - (dxGoal / len) * 18 + Math.sin(time + m.wigglePhase * 0.05) * 18;
      m.targetY = ball.y - (dyGoal / len) * 18 + Math.cos(time * 0.9) * 18;
      m.waitTimer = 0;
    } else if (m.role === 'basketball') {
      const ball = entities.basketball;
      const c = STRUCTURES.basketball;
      const dx = c.hoopX - ball.x;
      const dy = c.hoopY - ball.y;
      const len = Math.hypot(dx, dy) || 1;
      m.targetX = ball.x - (dx / len) * 20;
      m.targetY = ball.y - (dy / len) * 20;
      m.waitTimer = 0;
    } else if (m.waitTimer > 0) {
      m.waitTimer -= dt;
      m.vx *= 0.85;
      m.vy *= 0.85;
      m.x += Math.sin(time * 1.3 + m.wigglePhase * 0.01) * dt * 4;
      m.y += Math.cos(time * 1.1 + m.wigglePhase * 0.01) * dt * 4;
      if (m.waitTimer <= 0) {
        pickNewTarget(m);
      }
      continue;
    }

    const dx = m.targetX - m.x;
    const dy = m.targetY - m.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 16) {
      m.waitTimer = 2.0 + Math.random() * 5.0;
      m.vx = 0;
      m.vy = 0;
      if (Math.random() < 0.45) {
        spawnRippleFn(entities, m.x, m.y, 'rgba(255,255,255,0.55)', 26, 2);
      }
      continue;
    }

    const water = getWaterState(m.x, m.y, true);
    m.inWater = water.inWater;
    const speedMult = water.inWater ? 0.62 : 1.0;

    const desiredVx = (dx / dist) * m.speed * speedMult + water.flowX * 26;
    const desiredVy = (dy / dist) * m.speed * speedMult + water.flowY * 26;

    m.vx += (desiredVx - m.vx) * Math.min(1, dt * 5.5);
    m.vy += (desiredVy - m.vy) * Math.min(1, dt * 5.5);
    m.x = Math.max(40, Math.min(WORLD_WIDTH - 40, m.x + m.vx * dt));
    m.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, m.y + m.vy * dt));

    if (m.inWater) {
      m.rippleTimer -= dt;
      if (m.rippleTimer <= 0) {
        m.rippleTimer = 0.42 + Math.random() * 0.35;
        spawnRippleFn(entities, m.x, m.y, 'rgba(255,255,255,0.45)', 24, 1.8);
      }
    }
  }
}

function pickNewTarget(m) {
  if (m.role === 'pool' && Math.random() < 0.7) {
    const p = WATER_RECTS.pool;
    m.targetX = p.x + 50 + Math.random() * (p.w - 100);
    m.targetY = p.y + 50 + Math.random() * (p.h - 100);
    return;
  }
  if (m.role === 'campfire' && Math.random() < 0.65) {
    const angle = Math.random() * Math.PI * 2;
    const r = 75 + Math.random() * 65;
    m.targetX = STRUCTURES.campfire.x + Math.cos(angle) * r;
    m.targetY = STRUCTURES.campfire.y + Math.sin(angle) * r;
    return;
  }
  if (Math.random() < 0.24) {
    const seat = SEATS[Math.floor(Math.random() * SEATS.length)];
    m.targetX = seat.x;
    m.targetY = seat.y;
    return;
  }
  const wp = WAYPOINTS[Math.floor(Math.random() * WAYPOINTS.length)];
  m.targetX = wp.x + (Math.random() - 0.5) * 180;
  m.targetY = wp.y + (Math.random() - 0.5) * 160;
}
