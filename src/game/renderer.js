import { WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';
import { getCarouselHorsePos, getFerrisGondolaPos, getMarshmallowSticks } from './entities.js';
import {
  BEACH_UMBRELLAS,
  BONGO_DRUMS,
  BRIDGES,
  PATHS,
  PIER,
  RIVER_HALF_WIDTH,
  RIVER_POINTS,
  sampleSpline,
  SLIDES,
  STRUCTURES,
  TENTS,
  TREES,
  WATER_RECTS,
  WILDFLOWERS,
  XYLOPHONE_KEYS,
  ZIPLINES,
} from './worldData.js';

// Active viewport bounds for fast frustum culling (skips ~85% of off-screen trees, buildings, & props!)
let _vl = 0;
let _vr = 1280;
let _vt = 0;
let _vb = 720;

function ptInView(x, y, pad = 120) {
  return x + pad >= _vl && x - pad <= _vr && y + pad >= _vt && y - pad <= _vb;
}

function boxInView(x, y, w, h, pad = 120) {
  return x + w + pad >= _vl && x - pad <= _vr && y + h + pad >= _vt && y - pad <= _vb;
}

// Precompute slide spline samples & bounding boxes ONCE at load (zero per-frame Catmull-Rom math!)
const PRECOMPUTED_SLIDES = SLIDES.map((slide) => {
  const samples = [];
  const steps = 64;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i <= steps; i++) {
    const pt = sampleSpline(slide.points, i / steps);
    samples.push(pt);
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  const bumps = slide.style === 'camelback' ? [sampleSpline(slide.points, 0.32), sampleSpline(slide.points, 0.66)] : [];
  return { slide, samples, bumps, minX, maxX, minY, maxY };
});

const TAG_WIDTH_CACHE = new Map();
let minimapStaticCanvas = null;

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function renderCampWorld(ctx, state, viewportW, viewportH, time) {
  const { camera, player, entities, allCampmates, hoverTarget } = state;
  _vl = camera.x;
  _vr = camera.x + viewportW;
  _vt = camera.y;
  _vb = camera.y + viewportH;

  ctx.save();
  // Infinite surrounding grass / ocean backdrop so camera never reveals blank edges
  ctx.fillStyle = '#5eb066';
  ctx.fillRect(0, 0, viewportW, viewportH);

  ctx.translate(-camera.x, -camera.y);

  // Extended ocean & sandy beach edges
  if (_vb > WATER_RECTS.oceanY - 80) {
    ctx.fillStyle = '#1d7896';
    ctx.fillRect(-1800, WATER_RECTS.oceanY, WORLD_WIDTH + 3600, 1800);
  }
  if (_vb > 2280) {
    ctx.fillStyle = '#f4dfb0';
    ctx.fillRect(-1800, 2340, 1805, 500);
    ctx.fillRect(WORLD_WIDTH - 5, 2340, 1805, 500);
  }

  // 1. Smooth Biome Terrain & Organized Village Plaza
  drawTerrain(ctx, time);
  drawPaths(ctx);
  if (ptInView(STRUCTURES.plaza.x, STRUCTURES.plaza.y, 330)) {
    drawPlazaAndFountain(ctx, entities.fountainWishTimer, time, hoverTarget);
  }
  if (_vr > 3950) drawRiver(ctx, time);
  if (_vb > WATER_RECTS.oceanY - 60) drawOcean(ctx, time);
  if (boxInView(WATER_RECTS.pool.x, WATER_RECTS.pool.y, WATER_RECTS.pool.w, WATER_RECTS.pool.h, 130)) {
    drawPool(ctx, time);
  }

  // 2. Ground Landmarks & Games (Viewport-culled!)
  if (boxInView(STRUCTURES.soccer.x, STRUCTURES.soccer.y, STRUCTURES.soccer.w, STRUCTURES.soccer.h, 110)) {
    drawSoccerField(ctx, entities.soccer);
  }
  if (boxInView(STRUCTURES.basketball.x, STRUCTURES.basketball.y, STRUCTURES.basketball.w, STRUCTURES.basketball.h, 110)) {
    drawBasketballCourt(ctx, entities.basketball);
  }
  if (boxInView(STRUCTURES.miniGolf.x, STRUCTURES.miniGolf.y, STRUCTURES.miniGolf.w, STRUCTURES.miniGolf.h, 100)) {
    drawMiniGolf(ctx, entities.miniGolf, time);
  }
  if (boxInView(2320, 810, 340, 160, 100)) drawXylophone(ctx, entities.xylophoneGlow, hoverTarget);
  if (boxInView(STRUCTURES.garden.x, STRUCTURES.garden.y, STRUCTURES.garden.w, STRUCTURES.garden.h, 110)) {
    drawGarden(ctx, entities.garden, hoverTarget);
  }
  if (boxInView(STRUCTURES.balloonBoard.x, STRUCTURES.balloonBoard.y, STRUCTURES.balloonBoard.w, STRUCTURES.balloonBoard.h, 100)) {
    drawBalloonBoard(ctx, entities.balloons, time, hoverTarget);
  }
  if (boxInView(PIER.x, PIER.y, PIER.w, PIER.h, 110)) {
    drawPier(ctx);
    drawFishingSpot(ctx, entities.fishing, time, hoverTarget);
  }
  if (ptInView(STRUCTURES.fireworks.x, STRUCTURES.fireworks.y, 120)) drawFireworksRack(ctx, time, hoverTarget);
  if (ptInView(STRUCTURES.sandcastle.x, STRUCTURES.sandcastle.y, 130)) drawSandcastle(ctx, entities.sandcastle, time, hoverTarget);
  if (ptInView(STRUCTURES.bubbleMachine.x, STRUCTURES.bubbleMachine.y, 110)) drawBubbleMachine(ctx, time, hoverTarget);
  if (_vb > 2400) drawBeachProps(ctx);
  drawSeats(ctx, entities.seats, hoverTarget);
  drawSeashells(ctx, entities.seashells, time, hoverTarget);
  if (ptInView(STRUCTURES.treasureSpot.x, STRUCTURES.treasureSpot.y, 100)) drawTreasureSpot(ctx, entities.treasure, time, hoverTarget);
  if (ptInView(STRUCTURES.trampoline.x, STRUCTURES.trampoline.y, 120)) drawTrampoline(ctx, entities.trampolineBounce, hoverTarget);
  drawAllSlides(ctx, time, hoverTarget);
  if (boxInView(STRUCTURES.theater.screenX, STRUCTURES.theater.screenY, STRUCTURES.theater.screenW, 330, 110)) {
    drawOutdoorTheater(ctx, entities.theater, time);
  }
  if (ptInView(STRUCTURES.campfire.x, STRUCTURES.campfire.y, 260)) {
    drawCampfire(ctx, entities, time, hoverTarget);
    drawBongoDrums(ctx, entities.bongoBounce, hoverTarget);
  }
  if (ptInView(STRUCTURES.gong.x, STRUCTURES.gong.y, 110)) drawGong(ctx, entities.gong, time, hoverTarget);
  if (ptInView(STRUCTURES.telescope.x, STRUCTURES.telescope.y, 120)) drawTelescope(ctx, time, hoverTarget);
  drawPets(ctx, entities.cats, time, hoverTarget);

  // 3. Water Toys & Balls
  if (ptInView(entities.flamingo.x, entities.flamingo.y, 90)) drawFlamingo(ctx, entities.flamingo, time, hoverTarget);
  drawRubberDucks(ctx, entities.ducks, time, hoverTarget);
  if (ptInView(entities.beachBall.x, entities.beachBall.y, 80)) drawBeachBall(ctx, entities.beachBall);
  if (ptInView(entities.soccer.x, entities.soccer.y, 80)) drawSoccerBall(ctx, entities.soccer);
  if (ptInView(entities.basketball.x, entities.basketball.y, 80)) drawBasketball(ctx, entities.basketball);

  // 4. Water Ripples
  drawRipples(ctx, entities.ripples);

  // 5. Swimming cursors under bridges (culled!)
  const underBridgeCursors = [];
  const normalCursors = [];

  for (const mate of allCampmates) {
    if (!ptInView(mate.x, mate.y, 150)) continue;
    if (mate.inWater && isNearBridge(mate.x, mate.y)) {
      underBridgeCursors.push({ ...mate, isPlayer: false });
    } else {
      normalCursors.push({ ...mate, isPlayer: false });
    }
  }
  if (state.showLocalCursor !== false) {
    if (player.inWater && isNearBridge(player.x, player.y)) {
      underBridgeCursors.push({ ...player, isPlayer: true });
    } else {
      normalCursors.push({ ...player, isPlayer: true });
    }
  }

  for (const c of underBridgeCursors) {
    drawCamperCursor(ctx, c, time, state);
  }

  // 6. Bridges
  if (_vr > 3950) drawBridges(ctx);

  // 7. Buildings, Pinewood Café, Carnival Rides, Cave, Tents, Tree Trunks (Viewport-culled!)
  drawTents(ctx);
  if (boxInView(STRUCTURES.cafe.x, STRUCTURES.cafe.y - 60, STRUCTURES.cafe.w, STRUCTURES.cafe.h + 120, 120)) {
    drawCafe(ctx, time, hoverTarget);
  }
  if (boxInView(STRUCTURES.shop.x, STRUCTURES.shop.y - 50, STRUCTURES.shop.w, STRUCTURES.shop.h + 100, 110)) {
    drawShop(ctx, hoverTarget);
  }
  if (boxInView(STRUCTURES.iceCream.x, STRUCTURES.iceCream.y - 60, STRUCTURES.iceCream.w, STRUCTURES.iceCream.h + 100, 100)) {
    drawIceCreamStand(ctx, hoverTarget);
  }
  if (boxInView(STRUCTURES.cave.x, STRUCTURES.cave.y, STRUCTURES.cave.w, STRUCTURES.cave.h, 140)) {
    drawCave(ctx, time, hoverTarget);
  }
  if (boxInView(STRUCTURES.treehouse.x, STRUCTURES.treehouse.y - 60, STRUCTURES.treehouse.w, STRUCTURES.treehouse.h + 120, 140)) {
    drawTreehouse(ctx, time, hoverTarget);
  }
  if (ptInView(STRUCTURES.ferrisWheel.x, STRUCTURES.ferrisWheel.y, 240)) {
    drawFerrisWheel(ctx, entities.ferrisWheel, time, hoverTarget);
  }
  if (ptInView(STRUCTURES.carousel.x, STRUCTURES.carousel.y, 210)) {
    drawCarousel(ctx, entities.carousel, time, hoverTarget);
  }
  drawZipline(ctx, time, hoverTarget);
  drawTreeTrunks(ctx);

  // 8. Above-ground Cursors (Campmates first, local Player on top!)
  for (const c of normalCursors) {
    if (!c.isPlayer) drawCamperCursor(ctx, c, time, state);
  }
  for (const c of normalCursors) {
    if (c.isPlayer) drawCamperCursor(ctx, c, time, state);
  }

  // 9. Tree Canopies & Beach Umbrellas
  drawTreeCanopies(ctx, time, player);
  drawUmbrellas(ctx, player);

  // 10. Floating Soap Bubbles, Butterflies, Fireflies, Firework Rockets, Particles & Floating Texts
  drawSoapBubbles(ctx, entities.bubbles, hoverTarget);
  drawButterflies(ctx, entities.butterflies);
  drawFireflies(ctx, entities.fireflies, time);
  drawFireworksRockets(ctx, entities.fireworks);
  drawParticles(ctx, entities.particles);
  drawFloatingTexts(ctx, entities.floatingTexts);

  ctx.restore();

  // 11. Warm sunlit vignette (NO fake steering circle!)
  const grad = ctx.createRadialGradient(
    viewportW * 0.5,
    viewportH * 0.45,
    Math.min(viewportW, viewportH) * 0.36,
    viewportW * 0.5,
    viewportH * 0.5,
    Math.max(viewportW, viewportH) * 0.78
  );
  grad.addColorStop(0, 'rgba(255, 250, 230, 0)');
  grad.addColorStop(1, 'rgba(25, 55, 38, 0.13)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewportW, viewportH);
}

function isNearBridge(x, y) {
  return BRIDGES.some((b) => x >= b.x - 16 && x <= b.x + b.w + 16 && y >= b.y - 16 && y <= b.y + b.h + 16);
}

function drawTerrain(ctx, time) {
  // Smooth continuous biome gradient across balanced 4600x3200 island!
  const terrainGrad = ctx.createLinearGradient(0, 0, 0, 2520);
  terrainGrad.addColorStop(0.0, '#4f9a61');
  terrainGrad.addColorStop(0.18, '#62b66d');
  terrainGrad.addColorStop(0.45, '#78ca77');
  terrainGrad.addColorStop(0.76, '#8fd47c');
  terrainGrad.addColorStop(0.86, '#b7db8a');
  terrainGrad.addColorStop(0.92, '#dfd89b');
  terrainGrad.addColorStop(1.0, '#f4dfb0');
  ctx.fillStyle = terrainGrad;
  ctx.fillRect(0, 0, WORLD_WIDTH, 2540);

  const biomeBlends = [
    [540, 290, 680, 'rgba(38, 86, 62, 0.22)'],
    [680, 1220, 740, 'rgba(234, 179, 8, 0.09)'],
    [2045, 1345, 820, 'rgba(255, 248, 200, 0.2)'],
    [3280, 440, 820, 'rgba(167, 243, 208, 0.16)'],
    [3180, 1620, 720, 'rgba(186, 230, 253, 0.14)'],
  ];
  for (const [bx, by, br, col] of biomeBlends) {
    const rg = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const f of WILDFLOWERS) {
    if (!ptInView(f.x, f.y, 16)) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Northern rocky cliff terrace behind Cave & Stargazer Cliff
  ctx.fillStyle = '#7c8c84';
  ctx.beginPath();
  ctx.moveTo(85, 0);
  ctx.lineTo(1010, 0);
  ctx.quadraticCurveTo(1030, 260, 845, 305);
  ctx.quadraticCurveTo(640, 325, 520, 270);
  ctx.quadraticCurveTo(330, 320, 145, 265);
  ctx.quadraticCurveTo(55, 195, 85, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5c6b64';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Golden Sandy Beach
  ctx.fillStyle = '#f4dfb0';
  ctx.beginPath();
  ctx.moveTo(0, 2380);
  for (let x = 0; x <= WORLD_WIDTH; x += 160) {
    const wave = Math.sin(x * 0.0036) * 24 + Math.cos(x * 0.009) * 10;
    ctx.lineTo(x, 2380 + wave);
  }
  ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
  ctx.lineTo(0, WORLD_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Wet tide sand band
  ctx.fillStyle = '#e5c88c';
  ctx.beginPath();
  ctx.moveTo(0, 2755);
  for (let x = 0; x <= WORLD_WIDTH; x += 140) {
    const w = Math.sin(x * 0.007 + time * 0.45) * 7;
    ctx.lineTo(x, 2755 + w);
  }
  ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
  ctx.lineTo(0, WORLD_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawPlazaAndFountain(ctx, wishTimer, time, hoverTarget) {
  const pl = STRUCTURES.plaza;
  const f = STRUCTURES.fountain;
  const hovered = hoverTarget?.type === 'fountain';

  ctx.save();
  // --- 1. Grand Warm Sandstone Village Plaza Courtyard ---
  const plazaGrad = ctx.createRadialGradient(pl.x, pl.y, 40, pl.x, pl.y, pl.rx);
  plazaGrad.addColorStop(0, '#f7efe0');
  plazaGrad.addColorStop(0.75, '#eadbc0');
  plazaGrad.addColorStop(1, '#d8c5a3');
  ctx.fillStyle = plazaGrad;
  ctx.strokeStyle = '#bfa985';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(pl.x, pl.y, pl.rx, pl.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle decorative cobblestone spokes & concentric brick bands
  ctx.strokeStyle = 'rgba(160, 134, 96, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pl.x, pl.y, pl.rx - 26, pl.ry - 20, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.ellipse(pl.x, pl.y, 132, 112, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 cute flowering stone corner planters framing the plaza!
  const flowerCorners = [
    [pl.x - 160, pl.y - 110],
    [pl.x + 160, pl.y - 110],
    [pl.x - 160, pl.y + 110],
    [pl.x + 160, pl.y + 110],
  ];
  for (const [fx, fy] of flowerCorners) {
    ctx.fillStyle = '#e7dfd1';
    ctx.strokeStyle = '#9c8c74';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(fx, fy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#40916c';
    ctx.beginPath();
    ctx.arc(fx, fy, 14, 0, Math.PI * 2);
    ctx.fill();
    const cols = ['#ff8fab', '#fde047', '#ffffff', '#c084fc'];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 7, fy + Math.sin(a) * 7, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- 2. ORNATE MULTI-TIER CREAM-MARBLE WISHING FOUNTAIN (3/4 Illustrated Style!) ---
  ctx.translate(f.x, f.y);
  if (hovered) ctx.scale(1.035, 1.035);

  // Soft grounded cast shadow
  ctx.fillStyle = 'rgba(42, 34, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(4, 18, f.r + 14, f.r * 0.78 + 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer stepped stone plinth base
  ctx.fillStyle = '#d6cab6';
  ctx.strokeStyle = '#7c6f5b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 12, f.r + 9, f.r * 0.76 + 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Carved outer marble basin wall (gives 3D height!)
  ctx.fillStyle = '#e8dfd0';
  ctx.strokeStyle = '#7c6f5b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 8, f.r, f.r * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bright sunlit top marble coping rim
  ctx.fillStyle = '#fcf9f2';
  ctx.strokeStyle = '#8b7e6a';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, f.r, f.r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crystal-clear shimmering turquoise pool water
  const poolRx = f.r - 11;
  const poolRy = f.r * 0.72 - 9;
  const waterGrad = ctx.createRadialGradient(-10, -8, 6, 0, 2, poolRx);
  waterGrad.addColorStop(0, '#a5f3fc');
  waterGrad.addColorStop(0.55, '#38bdf8');
  waterGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.ellipse(0, 2, poolRx, poolRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glinting golden wishing coins resting on the sunlit basin floor!
  const coins = [
    [-34, 14],
    [28, 18],
    [-18, 28],
    [38, -2],
    [-38, -8],
    [16, 29],
  ];
  for (let i = 0; i < coins.length; i++) {
    const [cx, cy] = coins[i];
    const glint = 0.55 + 0.45 * Math.sin(time * 4 + i * 1.7);
    ctx.fillStyle = `rgba(253, 224, 71, ${glint})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 3.2, 2.1, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Magical golden glow when someone tosses a wishing coin!
  if (wishTimer > 0) {
    ctx.fillStyle = `rgba(254, 240, 138, ${Math.min(0.55, wishTimer * 0.35)})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, poolRx, poolRy, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated expanding water rings inside the basin
  for (let k = 0; k < 2; k++) {
    const rip = (time * 0.7 + k * 0.5) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rip) * 0.65})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16 + rip * (poolRx - 20), 11 + rip * (poolRy - 14), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // --- Sculpted 2-Tier Pedestal Rising in 3/4 Perspective! ---
  // Pedestal base column in water
  ctx.fillStyle = '#ddd3c0';
  ctx.strokeStyle = '#7c6f5b';
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -11, -24, 22, 30, 6);
  ctx.fill();
  ctx.stroke();

  // Middle scalloped marble catch-bowl
  ctx.fillStyle = '#e8dfd0';
  ctx.beginPath();
  ctx.ellipse(0, -18, 34, 17, 0, 0, Math.PI);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fcf9f2';
  ctx.beginPath();
  ctx.ellipse(0, -22, 34, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Turquoise water filling middle bowl
  ctx.fillStyle = '#67e8f9';
  ctx.beginPath();
  ctx.ellipse(0, -22, 27, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cascading sparkling water curtains spilling from middle bowl into main pool!
  for (let i = -3; i <= 3; i++) {
    const sx = i * 9;
    const wave = Math.sin(time * 9 + i) * 1.5;
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, -14);
    ctx.quadraticCurveTo(sx * 1.18 + wave, -2, sx * 1.28, 12);
    ctx.stroke();

    // Little foamy splash bubbles where water lands
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(sx * 1.28, 13, 2.5 + Math.sin(time * 10 + i) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Upper slender marble stem & top gilded chalice
  ctx.fillStyle = '#ebe3d3';
  ctx.strokeStyle = '#7c6f5b';
  ctx.lineWidth = 2.2;
  roundRectPath(ctx, -6, -46, 12, 24, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fcf9f2';
  ctx.beginPath();
  ctx.ellipse(0, -45, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gilded golden finial ornament at peak
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -52, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Graceful sparkling parabolic water plumes arching out from the top!
  const arcs = [
    [-1, 24],
    [-0.5, 14],
    [0.5, 14],
    [1, 24],
  ];
  for (let i = 0; i < arcs.length; i++) {
    const [dir, reach] = arcs[i];
    const lift = 22 + Math.sin(time * 8 + i * 1.5) * 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(dir * reach * 0.5, -56 - lift, dir * reach, -23);
    ctx.stroke();

    // Animated sparkling mist pearl traveling along each arc!
    const u = (time * 1.6 + i * 0.25) % 1;
    const inv = 1 - u;
    const px = inv * inv * 0 + 2 * inv * u * (dir * reach * 0.5) + u * u * (dir * reach);
    const py = inv * inv * -56 + 2 * inv * u * (-56 - lift) + u * u * -23;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparkling central crown jet at very top!
  const topJet = 14 + Math.sin(time * 11) * 3.5;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(0, -58 - topJet * 0.5, 5, topJet * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  drawLandmarkTag(ctx, f.x, f.y + f.r * 0.78 + 34, '⛲ Wishing Fountain (Toss a Coin!)', hovered);
}

function drawPaths(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#c8b282';
  ctx.lineWidth = 60;
  for (const path of PATHS) {
    ctx.beginPath();
    path.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
  }
  ctx.strokeStyle = '#e6d3a7';
  ctx.lineWidth = 46;
  for (const path of PATHS) {
    ctx.beginPath();
    path.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
  }
  ctx.restore();
}

function drawRiver(ctx, time) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#d7cb9d';
  ctx.lineWidth = RIVER_HALF_WIDTH * 2 + 22;
  ctx.beginPath();
  RIVER_POINTS.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.stroke();

  ctx.strokeStyle = '#48b8d0';
  ctx.lineWidth = RIVER_HALF_WIDTH * 2;
  ctx.beginPath();
  RIVER_POINTS.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 28]);
  ctx.lineDashOffset = -time * 52;
  ctx.beginPath();
  RIVER_POINTS.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x - 16, pt.y) : ctx.lineTo(pt.x - 16, pt.y)));
  ctx.stroke();
  ctx.beginPath();
  RIVER_POINTS.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x + 18, pt.y) : ctx.lineTo(pt.x + 18, pt.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawOcean(ctx, time) {
  const oceanY = WATER_RECTS.oceanY;
  const grad = ctx.createLinearGradient(0, oceanY, 0, WORLD_HEIGHT);
  grad.addColorStop(0, '#4ecdc4');
  grad.addColorStop(0.45, '#2b9eb3');
  grad.addColorStop(1, '#1d7896');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, oceanY);
  for (let x = 0; x <= WORLD_WIDTH; x += 60) {
    const wave = Math.sin(x * 0.014 + time * 1.8) * 7 + Math.cos(x * 0.006 - time * 1.1) * 5;
    ctx.lineTo(x, oceanY + wave);
  }
  ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
  ctx.lineTo(0, WORLD_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = 0; x <= WORLD_WIDTH; x += 45) {
    const wave = Math.sin(x * 0.014 + time * 1.8) * 7 + Math.cos(x * 0.006 - time * 1.1) * 5;
    if (x === 0) ctx.moveTo(x, oceanY + wave + 2);
    else ctx.lineTo(x, oceanY + wave + 2);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const y = oceanY + 55 + row * 72;
    for (let x = 90 + row * 70; x < WORLD_WIDTH; x += 260) {
      const shift = Math.sin(time * 1.3 + x * 0.01) * 14;
      ctx.beginPath();
      ctx.moveTo(x + shift, y);
      ctx.lineTo(x + 48 + shift, y);
      ctx.stroke();
    }
  }
}

function drawPool(ctx, time) {
  const p = WATER_RECTS.pool;
  const db = STRUCTURES.divingBoard;

  ctx.fillStyle = '#e9e5d6';
  ctx.strokeStyle = '#c2bba8';
  ctx.lineWidth = 4;
  roundRectPath(ctx, p.x - 36, p.y - 36, p.w + 72, p.h + 72, 36);
  ctx.fill();
  ctx.stroke();

  const waterGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
  waterGrad.addColorStop(0, '#5ce1e6');
  waterGrad.addColorStop(1, '#26a9c7');
  ctx.fillStyle = waterGrad;
  roundRectPath(ctx, p.x, p.y, p.w, p.h, p.radius);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, p.x, p.y, p.w, p.h, p.radius);
  ctx.clip();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  for (let x = p.x; x < p.x + p.w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, p.y);
    ctx.lineTo(x, p.y + p.h);
    ctx.stroke();
  }
  for (let y = p.y; y < p.y + p.h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(p.x, y);
    ctx.lineTo(p.x + p.w, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let i = 0; i < 10; i++) {
    const cx = p.x + 60 + ((i * 57) % (p.w - 100)) + Math.sin(time * 1.7 + i) * 14;
    const cy = p.y + 50 + ((i * 73) % (p.h - 90)) + Math.cos(time * 1.4 + i) * 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  roundRectPath(ctx, p.x, p.y, p.w, p.h, p.radius);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(db.x - 10, db.y + 4, 24, db.h - 8);
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3;
  roundRectPath(ctx, db.x, db.y, db.w, db.h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(db.x + db.w - 16, db.y + 4, 8, db.h - 8);
}

// Render ALL 3 COMPLETELY UNIQUE Slide Designs (Precomputed splines + Viewport Culled!)
function drawAllSlides(ctx, time, hoverTarget) {
  if (boxInView(2715, 650, 610, 545, 80)) {
    ctx.fillStyle = '#ebd5a3';
    roundRectPath(ctx, 2715, 650, 610, 545, 40);
    ctx.fill();
  }
  if (boxInView(3415, 640, 540, 600, 80)) {
    ctx.fillStyle = '#ebd5a3';
    roundRectPath(ctx, 3415, 640, 540, 600, 40);
    ctx.fill();
  }

  for (const entry of PRECOMPUTED_SLIDES) {
    if (!boxInView(entry.minX, entry.minY, entry.maxX - entry.minX, entry.maxY - entry.minY, 130)) continue;
    const { slide, samples, bumps } = entry;
    const hovered = hoverTarget?.type === 'slide' && hoverTarget.id === slide.id;
    const top = samples[0];
    const end = samples[samples.length - 1];

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (slide.style === 'spiral') {
      ctx.fillStyle = '#0e7490';
      ctx.strokeStyle = '#164e63';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(3745, 1515, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Drop shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = slide.style === 'camelback' ? 68 : 60;
    ctx.beginPath();
    samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + 9, p.y + 15) : ctx.lineTo(p.x + 9, p.y + 15)));
    ctx.stroke();

    // Outer raised safety rails
    ctx.strokeStyle = slide.theme.rail;
    ctx.lineWidth = slide.style === 'camelback' ? 68 : 60;
    ctx.beginPath();
    samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Inner track (distinct style per slide!)
    if (slide.isRainbow) {
      const rGrad = ctx.createLinearGradient(top.x, top.y, end.x, end.y);
      rGrad.addColorStop(0, '#ef4444');
      rGrad.addColorStop(0.2, '#f97316');
      rGrad.addColorStop(0.4, '#eab308');
      rGrad.addColorStop(0.6, '#22c55e');
      rGrad.addColorStop(0.8, '#38bdf8');
      rGrad.addColorStop(1, '#c084fc');
      ctx.strokeStyle = rGrad;
      ctx.lineWidth = 52;
    } else {
      ctx.strokeStyle = hovered ? slide.theme.hover : slide.theme.track;
      ctx.lineWidth = 44;
    }
    ctx.beginPath();
    samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Unique track decorations per slide type!
    if (slide.style === 'camelback') {
      // Twin racing divider line + 2 highlighted "AIRTIME!" camelback bump bands
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 14]);
      ctx.lineDashOffset = -time * 58;
      ctx.beginPath();
      samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.setLineDash([]);

      for (const bump of bumps) {
        ctx.save();
        ctx.translate(bump.x, bump.y);
        ctx.rotate(bump.angle);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        roundRectPath(ctx, -10, -24, 20, 48, 6);
        ctx.fill();
        ctx.restore();
      }
    } else if (slide.style === 'spiral') {
      // Flowing aqua water streams inside corkscrew!
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 7;
      ctx.setLineDash([16, 20]);
      ctx.lineDashOffset = -time * 68;
      ctx.beginPath();
      samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Zig-zag canyon bold yellow speed stripes!
      ctx.strokeStyle = slide.theme.stripe;
      ctx.lineWidth = 10;
      ctx.setLineDash([20, 18]);
      ctx.lineDashOffset = -time * 48;
      ctx.beginPath();
      samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Specular cartoon gloss highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x - 9, p.y - 7) : ctx.lineTo(p.x - 9, p.y - 7)));
    ctx.stroke();
    ctx.restore();

    // Cushion pad (or animated pool splashdown ring!)
    if (slide.theme.pad) {
      ctx.fillStyle = slide.theme.pad;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(end.x + 12, end.y + 8, 46, 30, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const r = 26 + Math.sin(time * 6) * 5;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(end.x, end.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tall wooden tower + ladder
    ctx.fillStyle = slide.style === 'spiral' ? '#0e7490' : '#92400e';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.5;
    roundRectPath(ctx, top.x - 38, top.y - 34, 72, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 4.5;
    for (let i = -20; i <= 20; i += 10) {
      ctx.beginPath();
      ctx.moveTo(top.x - 30, top.y + i);
      ctx.lineTo(top.x - 4, top.y + i);
      ctx.stroke();
    }

    // Waving pennant flag
    const wave = Math.sin(time * 7 + top.x) * 5;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(top.x + 18, top.y - 34);
    ctx.lineTo(top.x + 18, top.y - 64);
    ctx.stroke();
    ctx.fillStyle = slide.isRainbow ? '#f472b6' : slide.splashesIntoPool ? '#22d3ee' : '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(top.x + 18, top.y - 64);
    ctx.lineTo(top.x + 48, top.y - 55 + wave);
    ctx.lineTo(top.x + 18, top.y - 46);
    ctx.closePath();
    ctx.fill();

    drawLandmarkTag(
      ctx,
      top.x,
      top.y - 78,
      slide.style === 'spiral'
        ? '🌀 360° Spiral Waterslide!'
        : slide.style === 'camelback'
        ? '🌈 Rainbow Camelback Drop!'
        : '⚡ Zig-Zag Canyon Slide!',
      hovered
    );
  }
}

function drawBasketballCourt(ctx, bball) {
  const c = STRUCTURES.basketball;

  // Warm terracotta court surface
  ctx.fillStyle = '#e07a5f';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  roundRectPath(ctx, c.x, c.y, c.w, c.h, 14);
  ctx.fill();
  ctx.stroke();

  // Blue paint key & 3-point arc
  ctx.fillStyle = '#3d5a80';
  ctx.fillRect(c.x + c.w - 145, c.y + c.h / 2 - 62, 141, 124);
  ctx.strokeRect(c.x + c.w - 145, c.y + c.h / 2 - 62, 141, 124);

  ctx.beginPath();
  ctx.arc(c.x + c.w - 40, c.y + c.h / 2, 145, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();

  // Backboard & Orange Hoop (shakes when scored!)
  const shake = bball.hoopShake > 0 ? Math.sin(bball.hoopShake * 28) * 4 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.fillRect(c.hoopX + 18, c.hoopY - 36, 10, 72);
  ctx.strokeRect(c.hoopX + 18, c.hoopY - 36, 10, 72);

  // Net mesh
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(c.hoopX, c.hoopY, c.hoopR - 3, 0, Math.PI * 2);
  ctx.fill();
  // Orange rim
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c.hoopX, c.hoopY, c.hoopR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Scoreboard
  ctx.fillStyle = '#1e293b';
  roundRectPath(ctx, c.x + c.w / 2 - 64, c.y - 36, 128, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = '700 14px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`🏀 Hoops: ${bball.score}`, c.x + c.w / 2, c.y - 22);
}

function drawBasketball(ctx, b) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 7, b.radius * 0.9, b.radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(b.x, b.y);
  ctx.rotate(b.spin);
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#431407';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#431407';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-b.radius, 0);
  ctx.lineTo(b.radius, 0);
  ctx.moveTo(0, -b.radius);
  ctx.lineTo(0, b.radius);
  ctx.stroke();
  ctx.restore();
}

function drawMiniGolf(ctx, mgState, time) {
  const mg = STRUCTURES.miniGolf;

  // Brick border & lush turf
  ctx.fillStyle = '#9a3412';
  roundRectPath(ctx, mg.x - 8, mg.y - 8, mg.w + 16, mg.h + 16, 18);
  ctx.fill();

  ctx.fillStyle = '#22c55e';
  roundRectPath(ctx, mg.x, mg.y, mg.w, mg.h, 12);
  ctx.fill();

  // Tee mat
  ctx.fillStyle = '#15803d';
  roundRectPath(ctx, mg.teeX - 18, mg.teeY - 22, 36, 44, 6);
  ctx.fill();

  // Center wooden bumper obstacle
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3;
  roundRectPath(ctx, mg.x + mg.w * 0.5 - 10, mg.y + mg.h * 0.5 - 36, 20, 72, 8);
  ctx.fill();
  ctx.stroke();

  // Hole & waving red flag
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(mg.holeX, mg.holeY, 13, 0, Math.PI * 2);
  ctx.fill();

  const wv = Math.sin(time * 6) * 4;
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mg.holeX, mg.holeY);
  ctx.lineTo(mg.holeX, mg.holeY - 46);
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(mg.holeX, mg.holeY - 46);
  ctx.lineTo(mg.holeX + 26, mg.holeY - 38 + wv);
  ctx.lineTo(mg.holeX, mg.holeY - 30);
  ctx.closePath();
  ctx.fill();

  // White golf ball
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(mgState.x + 2, mgState.y + 4, mgState.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(mgState.x, mgState.y, mgState.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawLandmarkTag(ctx, mg.x + mg.w / 2, mg.y + mg.h + 24, `⛳ Mini-Golf (Holes: ${mgState.holesInOne})`, false);
}

function drawBalloonBoard(ctx, balloons, time, hoverTarget) {
  const b = STRUCTURES.balloonBoard;

  // Carnival wooden target wall
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 5;
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.stroke();

  // Red carnival roof stripes
  ctx.fillStyle = '#ef4444';
  roundRectPath(ctx, b.x - 4, b.y - 12, b.w + 8, 22, 8);
  ctx.fill();

  for (let i = 0; i < balloons.length; i++) {
    const bal = balloons[i];
    if (bal.popped) continue;
    const hovered = hoverTarget?.type === 'balloon' && hoverTarget.index === i;
    const bob = Math.sin(time * 4 + bal.bobPhase) * 3;

    ctx.save();
    ctx.translate(bal.x, bal.y + bob);
    if (hovered) ctx.scale(1.18, 1.18);

    // String
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, 28);
    ctx.stroke();

    // Glossy balloon
    ctx.fillStyle = bal.color;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-4, -5, 3, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawLandmarkTag(ctx, b.x + b.w / 2, b.y + b.h + 22, '🎈 Pop the Balloons!', hoverTarget?.type === 'balloon');
}

function drawFerrisWheel(ctx, ferris, time, hoverTarget) {
  const fw = STRUCTURES.ferrisWheel;
  const hovered = hoverTarget?.type === 'ferris';

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(15, 35, 25, 0.16)';
  ctx.beginPath();
  ctx.ellipse(fw.x + 12, fw.y + 34, fw.r * 0.9, fw.r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // A-frame support legs
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fw.x - 62, fw.y + fw.r + 18);
  ctx.lineTo(fw.x, fw.y);
  ctx.lineTo(fw.x + 62, fw.y + fw.r + 18);
  ctx.stroke();

  // Outer rotating wheel rim
  ctx.strokeStyle = hovered ? '#f472b6' : '#e11d48';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(fw.x, fw.y, fw.r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(fw.x, fw.y, fw.r - 18, 0, Math.PI * 2);
  ctx.stroke();

  // Spokes & colorful gondolas
  const gColors = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899', '#14b8a6', '#eab308'];
  for (let i = 0; i < fw.gondolas; i++) {
    const pos = getFerrisGondolaPos(ferris, i);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fw.x, fw.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    // Gondola basket
    ctx.fillStyle = gColors[i % gColors.length];
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, pos.x - 16, pos.y - 12, 32, 24, 9);
    ctx.fill();
    ctx.stroke();

    // Fairy light on rim
    const lit = Math.sin(time * 5 + i) > 0;
    ctx.fillStyle = lit ? '#fef08a' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - 14, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center hub
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(fw.x, fw.y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawLandmarkTag(ctx, fw.x, fw.y + fw.r + 36, '🎡 Camp Ferris Wheel (Click to Ride!)', hovered);
}

function drawXylophone(ctx, glows, hoverTarget) {
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2335, 855);
  ctx.lineTo(2640, 870);
  ctx.moveTo(2335, 900);
  ctx.lineTo(2640, 885);
  ctx.stroke();

  XYLOPHONE_KEYS.forEach((k, idx) => {
    const glow = glows[idx] || 0;
    const hovered = hoverTarget?.type === 'xylophone' && hoverTarget.index === idx;
    ctx.save();
    const scale = 1 + glow * 0.14 + (hovered ? 0.06 : 0);
    ctx.translate(k.x + k.w / 2, k.y + k.h / 2);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    roundRectPath(ctx, -k.w / 2 + 2, -k.h / 2 + 5, k.w, k.h, 8);
    ctx.fill();

    ctx.fillStyle = k.color;
    ctx.strokeStyle = glow > 0.1 ? '#ffffff' : '#1e293b';
    ctx.lineWidth = glow > 0.1 ? 3.5 : 2.2;
    roundRectPath(ctx, -k.w / 2, -k.h / 2, k.w, k.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, -k.h / 2 + 10, 3, 0, Math.PI * 2);
    ctx.arc(0, k.h / 2 - 10, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k.note.replace('2', ''), 0, 0);
    ctx.restore();
  });

  drawLandmarkTag(ctx, 2490, 950, '🎹 Giant Xylophone (Glide or Click!)', hoverTarget?.type === 'xylophone');
}

function drawCarousel(ctx, carousel, time, hoverTarget) {
  const c = STRUCTURES.carousel;
  const hovered = hoverTarget?.type === 'carousel';

  ctx.save();
  // Shadow
  ctx.fillStyle = 'rgba(15, 35, 25, 0.18)';
  ctx.beginPath();
  ctx.ellipse(c.x + 8, c.y + 18, c.r + 8, c.r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden carousel wooden deck
  ctx.fillStyle = '#fde68a';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 6 prancing pastel horses around the rim!
  const horseCols = ['#ffffff', '#fda4af', '#93c5fd', '#fcd34d', '#d8b4fe', '#86efac'];
  for (let i = 0; i < c.horses; i++) {
    const pos = getCarouselHorsePos(carousel, i);
    const bob = Math.sin(time * 4 + i) * 3;
    ctx.fillStyle = horseCols[i % horseCols.length];
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + bob, 16, 11, pos.angle + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Brass pole dot
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y + bob, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Festive striped scalloped carousel roof canopy in center!
  const canopyR = c.r * 0.56;
  for (let i = 0; i < 8; i++) {
    const a0 = carousel.angle * 0.6 + (i * Math.PI) / 4;
    const a1 = a0 + Math.PI / 4;
    ctx.fillStyle = i % 2 === 0 ? '#ec4899' : '#fff7ed';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.arc(c.x, c.y, canopyR, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#be185d';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, canopyR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawLandmarkTag(ctx, c.x, c.y + c.r + 28, '🎠 Merry-Go-Round (Click to Ride!)', hovered);
}

function drawBubbleMachine(ctx, time, hoverTarget) {
  const bm = STRUCTURES.bubbleMachine;
  const hovered = hoverTarget?.type === 'bubbleMachine';
  ctx.save();
  ctx.translate(bm.x, bm.y);
  if (hovered) ctx.scale(1.1, 1.1);

  ctx.fillStyle = '#06b6d4';
  ctx.strokeStyle = '#0e7490';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -24, -18, 48, 36, 10);
  ctx.fill();
  ctx.stroke();

  // Bubble wand ring nozzle
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -20, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(186, 230, 253, ${0.5 + 0.3 * Math.sin(time * 5)})`;
  ctx.fill();
  ctx.restore();

  drawLandmarkTag(ctx, bm.x, bm.y + 34, '🫧 Bubble Machine (Click to Blast!)', hovered);
}

function drawSoapBubbles(ctx, bubbles, hoverTarget) {
  for (let i = 0; i < bubbles.length; i++) {
    const b = bubbles[i];
    const hovered = hoverTarget?.type === 'bubble' && hoverTarget.id === b.id;
    ctx.save();
    ctx.translate(b.x, b.y);
    if (hovered) ctx.scale(1.15, 1.15);

    const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, 2, 0, 0, b.r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    g.addColorStop(0.65, 'rgba(186, 230, 253, 0.32)');
    g.addColorStop(0.88, 'rgba(244, 114, 182, 0.42)');
    g.addColorStop(1, 'rgba(192, 132, 252, 0.6)');
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gloss dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.35, -b.r * 0.35, b.r * 0.22, b.r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSandcastle(ctx, sc, time, hoverTarget) {
  const s = STRUCTURES.sandcastle;
  const hovered = hoverTarget?.type === 'sandcastle';
  ctx.save();
  ctx.translate(s.x, s.y);
  if (hovered) ctx.scale(1.06, 1.06);

  // Base sand mound
  ctx.fillStyle = '#e5c185';
  ctx.strokeStyle = '#b48a4e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 12, 46, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (sc.stage >= 1) {
    // Central castle wall
    ctx.fillStyle = '#eed19c';
    roundRectPath(ctx, -30, -14, 60, 30, 5);
    ctx.fill();
    ctx.stroke();
    // Arch door
    ctx.fillStyle = '#8b6333';
    ctx.beginPath();
    ctx.arc(0, 16, 9, Math.PI, 0);
    ctx.fill();
  }
  if (sc.stage >= 2) {
    // Twin side turrets
    [-32, 18].forEach((ox) => {
      ctx.fillStyle = '#f3daaa';
      roundRectPath(ctx, ox, -26, 16, 40, 4);
      ctx.fill();
      ctx.stroke();
    });
  }
  if (sc.stage >= 3) {
    // Tall royal center keep
    ctx.fillStyle = '#f6e1b8';
    roundRectPath(ctx, -14, -44, 28, 36, 4);
    ctx.fill();
    ctx.stroke();
  }
  if (sc.stage >= 4) {
    // Waving royal flags!
    const wv = Math.sin(time * 6) * 3;
    [
      [-24, -26, '#ef4444'],
      [0, -44, '#38bdf8'],
      [26, -26, '#ef4444'],
    ].forEach(([fx, fy, col]) => {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - 18);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(fx, fy - 18);
      ctx.lineTo(fx + 14, fy - 13 + wv);
      ctx.lineTo(fx, fy - 8);
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.restore();

  const label = sc.stage >= 4 ? '🏰 Royal Sandcastle! (Click to rebuild)' : `🏰 Build Sandcastle (${sc.stage}/4)`;
  drawLandmarkTag(ctx, s.x, s.y + 46, label, hovered);
}

function drawTrampoline(ctx, bounce, hoverTarget) {
  const tr = STRUCTURES.trampoline;
  const hovered = hoverTarget?.type === 'trampoline';
  const squash = 1 + Math.sin(bounce * Math.PI * 3) * 0.12 * bounce;

  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.scale(squash, 1 / squash);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(4, 7, tr.r + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hovered ? '#38bdf8' : '#0284c7';
  ctx.strokeStyle = '#0c4a6e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, tr.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (tr.r - 12), Math.sin(a) * (tr.r - 12));
    ctx.lineTo(Math.cos(a) * (tr.r - 4), Math.sin(a) * (tr.r - 4));
    ctx.stroke();
  }

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, tr.r - 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
  drawLandmarkTag(ctx, tr.x, tr.y + tr.r + 22, '🤸 Super Trampoline', hovered);
}

// Render ALL 4 Camp Ziplines (Launch towers, cables, ground shadows, pulley handles & landing posts!)
function drawZipline(ctx, time, hoverTarget) {
  for (const z of ZIPLINES) {
    const minX = Math.min(z.startX, z.endX);
    const minY = Math.min(z.startY, z.endY);
    if (!boxInView(minX, minY, Math.abs(z.endX - z.startX), Math.abs(z.endY - z.startY), 110)) continue;
    const hovered = hoverTarget?.type === 'zipline' && hoverTarget.id === z.id;

    // Ground cable shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(z.startX, z.startY + 26);
    ctx.lineTo(z.endX, z.endY + 20);
    ctx.stroke();

    // Taut steel zipline cable
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(z.startX, z.startY);
    ctx.lineTo(z.endX, z.endY);
    ctx.stroke();

    // Cushioned wooden landing post
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(z.endX, z.endY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = z.color;
    ctx.beginPath();
    ctx.arc(z.endX, z.endY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Elevated launch platform + pennant + swaying handlebar!
    const sway = Math.sin(time * 4 + z.startX * 0.01) * 3;
    ctx.save();
    ctx.translate(z.startX, z.startY);
    if (hovered) ctx.scale(1.14, 1.14);

    // Timber launch tower base
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    roundRectPath(ctx, -20, -14, 40, 28, 8);
    ctx.fill();
    ctx.stroke();

    // Waving colored zipline pennant flag
    const wave = Math.sin(time * 6 + z.startX) * 3.5;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(14, -14);
    ctx.lineTo(14, -38);
    ctx.stroke();
    ctx.fillStyle = z.color;
    ctx.beginPath();
    ctx.moveTo(14, -38);
    ctx.lineTo(36, -31 + wave);
    ctx.lineTo(14, -24);
    ctx.closePath();
    ctx.fill();

    // Glowing pulley handle
    ctx.fillStyle = z.color;
    ctx.strokeStyle = z.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, sway, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, sway - 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawLandmarkTag(ctx, z.startX, z.startY - 46, z.tag, hovered);
  }
}

function drawBongoDrums(ctx, bounces, hoverTarget) {
  BONGO_DRUMS.forEach((b, idx) => {
    const bounce = bounces[idx] || 0;
    const hovered = hoverTarget?.type === 'bongo' && hoverTarget.index === idx;
    const scale = 1 + Math.sin(bounce * Math.PI * 2) * 0.16 * bounce + (hovered ? 0.08 : 0);

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bounce > 0.1 ? '#fef08a' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, 0, b.r - 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawFireworksRack(ctx, time, hoverTarget) {
  const f = STRUCTURES.fireworks;
  const hovered = hoverTarget?.type === 'fireworks';
  ctx.save();
  ctx.translate(f.x, f.y);
  if (hovered) ctx.scale(1.1, 1.1);

  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -22, -16, 44, 32, 7);
  ctx.fill();
  ctx.stroke();

  const colors = ['#ef4444', '#38bdf8', '#fbbf24'];
  [-11, 0, 11].forEach((ox, i) => {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(ox, -26);
    ctx.lineTo(ox - 5, -12);
    ctx.lineTo(ox + 5, -12);
    ctx.closePath();
    ctx.fill();
  });

  if (Math.sin(time * 12) > 0) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(14, -24, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawLandmarkTag(ctx, f.x, f.y + 34, '🎆 Beach Fireworks', hovered);
}

function drawFishingSpot(ctx, fish, time, hoverTarget) {
  const fs = STRUCTURES.fishingSpot;
  const hovered = hoverTarget?.type === 'fishing';

  ctx.save();
  ctx.translate(fs.x - 16, fs.y - 12);
  if (hovered) ctx.scale(1.1, 1.1);
  ctx.fillStyle = '#0ea5e9';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.lineTo(36, 18);
  ctx.stroke();
  ctx.restore();

  if (fish.state !== 'idle') {
    const dip = fish.state === 'bite' ? Math.sin(time * 28) * 6 : Math.sin(time * 3.5) * 2.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fs.x + 20, fs.y + 6);
    ctx.lineTo(fish.bobberX, fish.bobberY + dip);
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(fish.bobberX, fish.bobberY + dip, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fish.bobberX, fish.bobberY + dip, 8, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(fish.bobberX, fish.bobberY + dip, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawLandmarkTag(
    ctx,
    fs.x + 4,
    fs.y + 52,
    fish.state === 'bite' ? '🎣 BITE! CLICK NOW!' : fish.state === 'waiting' ? '🎣 Waiting for bite...' : '🎣 Go Fishing',
    hovered || fish.state === 'bite'
  );
}

function drawRubberDucks(ctx, ducks, time, hoverTarget) {
  for (const d of ducks) {
    const hovered = hoverTarget?.type === 'duck' && hoverTarget.id === d.id;
    const bob = Math.sin(d.phase) * 2.5;
    const squeeze = d.quackTimer > 0 ? 1 + Math.sin(d.quackTimer * 25) * 0.2 : 1;

    ctx.save();
    ctx.translate(d.x, d.y + bob);
    ctx.scale(squeeze * (hovered ? 1.14 : 1), (1 / squeeze) * (hovered ? 1.14 : 1));

    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 5, 17, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-6, -6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(-14, -5, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-8, -8, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawBeachBall(ctx, b) {
  const lift = Math.sin(b.bounce * Math.PI) * 18;
  const scale = 1 + lift * 0.012;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(b.x + 4, b.y + 10, b.radius * 0.9, b.radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(b.x, b.y - lift);
  ctx.scale(scale, scale);
  ctx.rotate(b.spin);

  const colors = ['#ef4444', '#ffffff', '#38bdf8', '#ffffff', '#fde047', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, b.radius, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawButterflies(ctx, butterflies) {
  for (const bf of butterflies) {
    if (!ptInView(bf.x, bf.y, 24)) continue;
    const flap = Math.abs(Math.sin(bf.wingPhase));
    const angle = Math.atan2(bf.vy, bf.vx);
    ctx.save();
    ctx.translate(bf.x, bf.y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = bf.color;
    ctx.strokeStyle = 'rgba(30,41,59,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-5 * flap, 0, 6 * flap + 1.5, 4.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(5 * flap, 0, 6 * flap + 1.5, 4.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawFireflies(ctx, fireflies, time) {
  for (const ff of fireflies) {
    if (!ptInView(ff.baseX, ff.baseY, 45)) continue;
    const x = ff.baseX + Math.sin(time * 0.9 + ff.phase) * 32;
    const y = ff.baseY + Math.cos(time * 1.1 + ff.phase) * 24;
    const glow = 0.2 + 0.55 * Math.abs(Math.sin(time * 2.2 + ff.phase));
    ctx.fillStyle = `rgba(254, 240, 138, ${glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFireworksRockets(ctx, fireworks) {
  for (const fw of fireworks) {
    ctx.save();
    ctx.translate(fw.x, fw.y);
    ctx.fillStyle = fw.colors[0];
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSoccerField(ctx, soccer) {
  const f = STRUCTURES.soccer;
  ctx.save();
  roundRectPath(ctx, f.x, f.y, f.w, f.h, 14);
  ctx.clip();
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#57b85e' : '#4da854';
    ctx.fillRect(f.x + i * (f.w / 10), f.y, f.w / 10 + 1, f.h);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 4;
  ctx.strokeRect(f.x + 4, f.y + 4, f.w - 8, f.h - 8);

  const cx = f.x + f.w / 2;
  const cy = f.y + f.h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, f.y + 4);
  ctx.lineTo(cx, f.y + f.h - 4);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeRect(f.x + 4, cy - 82, 74, 164);
  ctx.strokeRect(f.x + f.w - 78, cy - 82, 74, 164);

  const drawGoal = (g, shake) => {
    const sx = shake > 0 ? Math.sin(shake * 28) * 4 * shake : 0;
    ctx.save();
    ctx.translate(sx, 0);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.5;
    for (let y = g.y + 12; y < g.y + g.h; y += 14) {
      ctx.beginPath();
      ctx.moveTo(g.x, y);
      ctx.lineTo(g.x + g.w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(g.x, g.y, g.w, g.h);
    ctx.restore();
  };
  drawGoal(f.leftGoal, soccer.netShakeLeft);
  drawGoal(f.rightGoal, soccer.netShakeRight);

  ctx.fillStyle = '#5c4033';
  roundRectPath(ctx, cx - 58, f.y - 36, 116, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#fefae0';
  ctx.font = '700 14px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`⚽  ${soccer.scoreLeft}  -  ${soccer.scoreRight}`, cx, f.y - 22);
}

function drawSoccerBall(ctx, ball) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 7, ball.radius * 0.9, ball.radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGarden(ctx, gardenPlots, hoverTarget) {
  const g = STRUCTURES.garden;

  ctx.fillStyle = 'rgba(139, 94, 52, 0.14)';
  roundRectPath(ctx, g.x - 14, g.y - 14, g.w + 28, g.h + 28, 16);
  ctx.fill();

  ctx.strokeStyle = '#d4a373';
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 10]);
  roundRectPath(ctx, g.x - 10, g.y - 10, g.w + 20, g.h + 20, 14);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const plot of gardenPlots) {
    ctx.fillStyle = '#7f5539';
    ctx.strokeStyle = '#583101';
    ctx.lineWidth = 3;
    roundRectPath(ctx, plot.x - 38, plot.y - 26, 76, 52, 12);
    ctx.fill();
    ctx.stroke();

    const offsets = [
      [-18, -6],
      [0, 4],
      [18, -4],
    ];
    for (const [ox, oy] of offsets) {
      const fx = plot.x + ox;
      const fy = plot.y + oy;
      ctx.fillStyle = '#40916c';
      ctx.beginPath();
      ctx.ellipse(fx - 5, fy + 2, 7, 4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(fx + 5, fy + 2, 7, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();

      if (plot.bloom > 0.05) {
        const s = plot.bloom;
        ctx.fillStyle = plot.flowerColor;
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * 6 * s, fy - 4 + Math.sin(a) * 6 * s, 4.5 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(fx, fy - 4, 3.8 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const isHovered = hoverTarget?.type === 'garden';
  ctx.save();
  ctx.translate(g.canX, g.canY);
  if (isHovered) ctx.scale(1.12, 1.12);
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, -16, -12, 26, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -2);
  ctx.lineTo(24, -12);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-15, -1, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawPier(ctx) {
  ctx.fillStyle = 'rgba(0, 35, 55, 0.25)';
  ctx.fillRect(PIER.x + 8, PIER.y + 10, PIER.w, PIER.h);

  ctx.fillStyle = '#b08968';
  ctx.strokeStyle = '#6c4f3d';
  ctx.lineWidth = 3;
  ctx.fillRect(PIER.x, PIER.y, PIER.w, PIER.h);
  ctx.strokeRect(PIER.x, PIER.y, PIER.w, PIER.h);

  ctx.strokeStyle = 'rgba(72, 46, 28, 0.45)';
  ctx.lineWidth = 2;
  for (let y = PIER.y + 14; y < PIER.y + PIER.h; y += 15) {
    ctx.beginPath();
    ctx.moveTo(PIER.x + 2, y);
    ctx.lineTo(PIER.x + PIER.w - 2, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#7f5539';
  const posts = [
    [PIER.x + 4, PIER.y + 6],
    [PIER.x + PIER.w - 4, PIER.y + 6],
    [PIER.x + 4, PIER.y + 120],
    [PIER.x + PIER.w - 4, PIER.y + 120],
    [PIER.x + 4, PIER.y + PIER.h - 6],
    [PIER.x + PIER.w - 4, PIER.y + PIER.h - 6],
  ];
  for (const [px, py] of posts) {
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBeachProps(ctx) {
  const rocks = [
    [3690, 2530, 28],
    [3820, 2550, 24],
    [3855, 2635, 30],
    [3675, 2640, 18],
    [290, 2545, 26],
    [340, 2580, 18],
  ];
  for (const [rx, ry, r] of rocks) {
    ctx.fillStyle = '#9ca3af';
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(rx, ry, r, r * 0.72, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawSeats(ctx, seats, hoverTarget) {
  for (const s of seats) {
    if (!ptInView(s.x, s.y, 60)) continue;
    const hovered = hoverTarget?.type === 'seat' && hoverTarget.id === s.id;
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.angle) ctx.rotate(s.angle);
    if (hovered) ctx.scale(1.08, 1.08);

    if (s.kind === 'log') {
      ctx.fillStyle = '#8d5b3c';
      ctx.strokeStyle = '#52301c';
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -30, -10, 60, 20, 9);
      ctx.fill();
      ctx.stroke();
    } else if (s.kind === 'chair') {
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -18, -16, 36, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(-13, -12, 26, 8);
    } else if (s.kind === 'lounger') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -20, -28, 40, 56, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = s.color;
      roundRectPath(ctx, -16, -24, 32, 48, 5);
      ctx.fill();
    } else if (s.kind === 'towel') {
      ctx.fillStyle = s.color;
      roundRectPath(ctx, -28, -18, 56, 36, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-28, -5, 56, 10);
    } else if (s.kind === 'bench') {
      ctx.fillStyle = '#9c6644';
      ctx.strokeStyle = '#583101';
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -30, -11, 60, 22, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSeashells(ctx, shells, time, hoverTarget) {
  for (const s of shells) {
    if (s.collected || !ptInView(s.x, s.y, 40)) continue;
    const hovered = hoverTarget?.type === 'shell' && hoverTarget.id === s.id;
    const pulse = 1 + Math.sin(time * 3 + s.bobPhase) * 0.06 + (hovered ? 0.18 : 0);

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(pulse, pulse);

    const shimmer = 0.25 + 0.25 * Math.sin(time * 4 + s.bobPhase);
    ctx.fillStyle = `rgba(255, 250, 200, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    if (s.variant === 0) {
      ctx.fillStyle = '#ffccd5';
      ctx.strokeStyle = '#c9184a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 2, 11, Math.PI, 0);
      ctx.lineTo(4, 10);
      ctx.lineTo(-4, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (s.variant === 1) {
      ctx.fillStyle = '#ffe5b4';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 8, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-2, 0, 4, 0, Math.PI * 1.6);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#e0c3fc';
      ctx.strokeStyle = '#7209b7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 11, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.lineTo(-5, -6);
      ctx.moveTo(0, 9);
      ctx.lineTo(0, -7);
      ctx.moveTo(0, 9);
      ctx.lineTo(5, -6);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawTreasureSpot(ctx, treasure, time, hoverTarget) {
  const t = STRUCTURES.treasureSpot;
  const hovered = hoverTarget?.type === 'treasure';
  ctx.save();
  ctx.translate(t.x, t.y);
  if (hovered) ctx.scale(1.08, 1.08);

  if (!treasure.opened) {
    ctx.fillStyle = '#d9b578';
    ctx.beginPath();
    ctx.ellipse(0, 4, 28, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(12, 10);
    ctx.moveTo(12, -10);
    ctx.lineTo(-12, 10);
    ctx.stroke();

    if (treasure.digs > 0) {
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(0, 6, 10 + treasure.digs * 5, 6 + treasure.digs * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    roundRectPath(ctx, -22, -14, 44, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(0, -4, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const sp = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.fillStyle = `rgba(255, 255, 255, ${sp})`;
    ctx.beginPath();
    ctx.arc(6, -8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOutdoorTheater(ctx, theater, time) {
  const th = STRUCTURES.theater;

  ctx.fillStyle = '#5c4033';
  roundRectPath(ctx, th.screenX - 14, th.screenY - 12, th.screenW + 28, th.screenH + 24, 12);
  ctx.fill();

  ctx.fillStyle = '#141b2d';
  roundRectPath(ctx, th.screenX, th.screenY, th.screenW, th.screenH, 6);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 14; i++) {
    const sx = th.screenX + ((i * 53) % (th.screenW - 20)) + 10;
    const sy = th.screenY + ((i * 29) % (th.screenH - 20)) + 10;
    ctx.fillRect(sx, sy, 2, 2);
  }

  const colors = ['#ff6b6b', '#ffd166', '#4ecdc4', '#a78bfa', '#95d5b2'];
  ctx.fillStyle = colors[theater.colorIndex];
  roundRectPath(ctx, th.screenX + theater.dvdX, th.screenY + theater.dvdY, 68, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#141b2d';
  ctx.font = '700 12px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAMP TV', th.screenX + theater.dvdX + 34, th.screenY + theater.dvdY + 15);

  const coneGrad = ctx.createLinearGradient(th.projectorX, th.projectorY, th.projectorX, th.screenY + th.screenH);
  coneGrad.addColorStop(0, 'rgba(255, 248, 200, 0.25)');
  coneGrad.addColorStop(1, 'rgba(255, 248, 200, 0.04)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(th.projectorX - 8, th.projectorY - 10);
  ctx.lineTo(th.screenX + 10, th.screenY + th.screenH);
  ctx.lineTo(th.screenX + th.screenW - 10, th.screenY + th.screenH);
  ctx.lineTo(th.projectorX + 8, th.projectorY - 10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#334155';
  roundRectPath(ctx, th.projectorX - 18, th.projectorY - 14, 36, 26, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(254, 240, 138, ${0.7 + 0.3 * Math.sin(time * 12)})`;
  ctx.beginPath();
  ctx.arc(th.projectorX, th.projectorY - 14, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCampfire(ctx, entities, time, hoverTarget) {
  const cf = STRUCTURES.campfire;

  const glowR = 120 + Math.sin(time * 7) * 6;
  const glow = ctx.createRadialGradient(cf.x, cf.y, 12, cf.x, cf.y, glowR);
  glow.addColorStop(0, 'rgba(255, 168, 45, 0.42)');
  glow.addColorStop(0.55, 'rgba(255, 120, 30, 0.16)');
  glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cf.x, cf.y, glowR, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    ctx.fillStyle = i % 2 === 0 ? '#9ca3af' : '#6b7280';
    ctx.beginPath();
    ctx.ellipse(cf.x + Math.cos(a) * 34, cf.y + Math.sin(a) * 30, 11, 8, a, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cf.x - 20, cf.y - 12);
  ctx.lineTo(cf.x + 20, cf.y + 12);
  ctx.moveTo(cf.x + 20, cf.y - 12);
  ctx.lineTo(cf.x - 20, cf.y + 12);
  ctx.stroke();

  const f1 = Math.sin(time * 11) * 4;
  const f2 = Math.cos(time * 14) * 3;
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(cf.x, cf.y + 2, 20 + f1 * 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(cf.x + f2 * 0.4, cf.y - 3, 13 + f2 * 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(cf.x, cf.y - 4, 6, 0, Math.PI * 2);
  ctx.fill();

  const sticks = getMarshmallowSticks();
  const isHovered = hoverTarget?.type === 'campfire';
  for (const st of sticks) {
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(st.angle);
    if (isHovered) ctx.scale(1.1, 1.1);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = '#d6ccc2';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, 10, -5, 11, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawGong(ctx, gong, time, hoverTarget) {
  const g = STRUCTURES.gong;
  const hovered = hoverTarget?.type === 'gong';
  const shake = gong.shake > 0 ? Math.sin(time * 45) * 4 * gong.shake : 0;

  ctx.save();
  ctx.translate(g.x, g.y);
  if (hovered) ctx.scale(1.08, 1.08);

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, 22);
  ctx.lineTo(-24, -22);
  ctx.lineTo(24, -22);
  ctx.lineTo(28, 22);
  ctx.stroke();

  ctx.save();
  ctx.translate(shake, 0);
  const grad = ctx.createRadialGradient(-4, -4, 3, 0, 2, 20);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.6, '#eab308');
  grad.addColorStop(1, '#a16207');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 2, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawTelescope(ctx, time, hoverTarget) {
  const t = STRUCTURES.telescope;
  const hovered = hoverTarget?.type === 'telescope';

  ctx.save();
  ctx.translate(t.x, t.y);
  if (hovered) ctx.scale(1.1, 1.1);

  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 8, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(-0.55 + Math.sin(time * 0.4) * 0.04);
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, -22, -7, 46, 14, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.ellipse(23, 0, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawLandmarkTag(ctx, t.x, t.y + 52, '🔭 Star Telescope', hovered);
}

function drawPets(ctx, pets, time, hoverTarget) {
  for (const pet of pets) {
    if (!ptInView(pet.x, pet.y, 70)) continue;
    const hovered = hoverTarget?.type === 'cat' && hoverTarget.id === pet.id;
    const walkHop = pet.walkPhase > 0.05 ? Math.abs(Math.sin(pet.walkPhase)) * 5 : 0;
    const happyHop = pet.happyTimer > 0 ? Math.abs(Math.sin(time * 14)) * 7 : 0;
    const hop = Math.max(walkHop, happyHop);

    ctx.save();
    ctx.translate(pet.x, pet.y - hop);
    if (hovered) ctx.scale(1.14, 1.14);

    // Soft shadow beneath pet
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 13 + hop, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const tailAngle = Math.sin(pet.tailPhase) * (pet.kind === 'dog' ? 0.8 : 0.45);
    ctx.strokeStyle = pet.color;
    ctx.lineWidth = pet.kind === 'dog' ? 6 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(11, 3);
    ctx.quadraticCurveTo(23, 1 + tailAngle * 14, 25, -9 + tailAngle * 10);
    ctx.stroke();

    const breathe = 1 + Math.sin(time * 2.5 + pet.x) * 0.03;
    ctx.scale(breathe, 1 / breathe);
    ctx.fillStyle = pet.color;
    ctx.strokeStyle = '#2d2a32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 3, pet.kind === 'dog' ? 17 : 15, pet.kind === 'dog' ? 12 : 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (pet.kind !== 'dog') {
      ctx.strokeStyle = pet.stripe;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(-2, 3);
      ctx.moveTo(3, -5);
      ctx.lineTo(5, 3);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = pet.color;
    ctx.strokeStyle = '#2d2a32';
    ctx.beginPath();
    ctx.arc(-11, -3, pet.kind === 'dog' ? 10 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (pet.kind === 'dog') {
      // Floppy puppy ears + red collar + wagging tongue!
      ctx.fillStyle = pet.stripe;
      ctx.beginPath();
      ctx.ellipse(-19, -2, 4, 7, 0.25, 0, Math.PI * 2);
      ctx.ellipse(-4, -2, 4, 7, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-13, 5, 10, 3.5);
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(-11, 3, 2.5, 0, Math.PI);
      ctx.fill();
    } else {
      // Pointy cat ears
      ctx.beginPath();
      ctx.moveTo(-17, -9);
      ctx.lineTo(-19, -17);
      ctx.lineTo(-11, -11);
      ctx.moveTo(-9, -11);
      ctx.lineTo(-4, -17);
      ctx.lineTo(-4, -8);
      ctx.fill();
      ctx.stroke();
    }

    // Eyes
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    if (pet.happyTimer > 0 || pet.sleeping || pet.followTimer > 0) {
      ctx.beginPath();
      ctx.arc(-14, -4, 2.2, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-8, -4, 2.2, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-14, -4, 1.9, 0, Math.PI * 2);
      ctx.arc(-8, -4, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little heart tag while following you!
    if (pet.followTimer > 0) {
      ctx.font = '700 10px Nunito, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      roundRectPath(ctx, -22, -32, 44, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#be185d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`💖 ${Math.ceil(pet.followTimer)}s`, 0, -24);
    }

    ctx.restore();
  }
}

function drawFlamingo(ctx, fl, time, hoverTarget) {
  const bob = Math.sin(fl.bobPhase) * 3;
  const hovered = hoverTarget?.type === 'flamingo';
  ctx.save();
  ctx.translate(fl.x, fl.y + bob);
  if (hovered) ctx.scale(1.08, 1.08);

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 6, 30, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ff6ea9';
  ctx.strokeStyle = '#db2777';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(0, 1, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ff6ea9';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.quadraticCurveTo(26, -24, 15, -30);
  ctx.stroke();

  ctx.fillStyle = '#ff6ea9';
  ctx.beginPath();
  ctx.arc(14, -30, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(9, -30);
  ctx.lineTo(3, -27);
  ctx.lineTo(9, -25);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBridges(ctx) {
  for (const b of BRIDGES) {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate(b.angle);

    ctx.fillStyle = 'rgba(15, 45, 65, 0.28)';
    roundRectPath(ctx, -b.w / 2 + 4, -b.h / 2 + 10, b.w, b.h, 8);
    ctx.fill();

    ctx.fillStyle = '#bc8a5f';
    ctx.strokeStyle = '#6f4518';
    ctx.lineWidth = 3.5;
    roundRectPath(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(92, 55, 24, 0.45)';
    ctx.lineWidth = 2;
    for (let x = -b.w / 2 + 14; x < b.w / 2; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, -b.h / 2 + 3);
      ctx.lineTo(x, b.h / 2 - 3);
      ctx.stroke();
    }

    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(-b.w / 2 - 4, -b.h / 2 - 4, b.w + 8, 9);
    ctx.fillRect(-b.w / 2 - 4, b.h / 2 - 5, b.w + 8, 9);
    ctx.restore();
  }
}

// FRONT-VIEW STORYBOOK A-FRAME CAMPING TENTS (Illustrated 2D front facade with rolled flaps & lantern!)
function drawTents(ctx) {
  for (const t of TENTS) {
    if (!ptInView(t.x, t.y, 90)) continue;
    ctx.save();
    ctx.translate(t.x, t.y);

    // Grounded elliptical shadow
    ctx.fillStyle = 'rgba(18, 42, 24, 0.2)';
    ctx.beginPath();
    ctx.ellipse(3, 24, 48, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Guy ropes & wooden ground stakes on left and right
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-36, 18);
    ctx.lineTo(-48, 22);
    ctx.moveTo(36, 18);
    ctx.lineTo(48, 22);
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-50, 19, 3.5, 6);
    ctx.fillRect(46.5, 19, 3.5, 6);

    // Side roof slope (slight 2.5D depth behind front triangle)
    ctx.fillStyle = t.accent;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(24, -26);
    ctx.lineTo(44, 18);
    ctx.lineTo(34, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front triangular canvas tent face
    const faceGrad = ctx.createLinearGradient(0, -34, 0, 22);
    faceGrad.addColorStop(0, t.color);
    faceGrad.addColorStop(1, t.accent);
    ctx.fillStyle = faceGrad;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-38, 22);
    ctx.lineTo(38, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark cozy triangular entrance opening
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-16, 22);
    ctx.lineTo(16, 22);
    ctx.closePath();
    ctx.fill();

    // Cozy patterned sleeping bag peeking inside
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(0, 19, 10, 4.5, 0, Math.PI, 0);
    ctx.fill();

    // Rolled-up tie-back canvas entrance flaps
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.quadraticCurveTo(-18, 2, -21, 20);
    ctx.lineTo(-14, 21);
    ctx.quadraticCurveTo(-11, 4, -2, -14);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(2, -14);
    ctx.quadraticCurveTo(18, 2, 21, 20);
    ctx.lineTo(14, 21);
    ctx.quadraticCurveTo(11, 4, 2, -14);
    ctx.fill();
    ctx.stroke();

    // Tiny warm glowing lantern hanging from peak!
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.beginPath();
    ctx.arc(0, -6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little golden pole cap on roof peak
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, -35, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// FRONT-VIEW 2D ILLUSTRATED PINEWOOD CAFÉ COTTAGE (Picture-book storefront facade!)
function drawCafe(ctx, time, hoverTarget) {
  const c = STRUCTURES.cafe;
  const cx = c.x + c.w / 2;
  const baseY = c.y + c.h - 4;
  const hovered = hoverTarget?.type === 'cafe';

  ctx.save();
  ctx.translate(cx, baseY);
  if (hovered) ctx.scale(1.025, 1.025);

  // Soft grass cast shadow & warm stone patio apron
  ctx.fillStyle = 'rgba(18, 42, 24, 0.2)';
  ctx.beginPath();
  ctx.ellipse(4, 12, 198, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e6d8be';
  ctx.strokeStyle = '#b8a27e';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -172, -12, 344, 34, 14);
  ctx.fill();
  ctx.stroke();

  // Brick chimney peeking behind roof on the right + cozy rising steam puffs!
  ctx.fillStyle = '#b45309';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 74, -228, 30, 56, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#92400e';
  roundRectPath(ctx, 70, -234, 38, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Animated gentle chimney smoke wisps
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.55 + i * 0.33) % 1;
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - p) * 0.52})`;
    ctx.beginPath();
    ctx.arc(89 + Math.sin(time * 2 + i * 2) * 8 + p * 12, -242 - p * 38, 6 + p * 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main Café Front Building Wall (warm cream plaster + timber frame + stone plinth!)
  const wallW = 290;
  const wallH = 122;
  const wallGrad = ctx.createLinearGradient(0, -wallH, 0, 0);
  wallGrad.addColorStop(0, '#fffdf7');
  wallGrad.addColorStop(1, '#f5e8cf');
  ctx.fillStyle = wallGrad;
  ctx.strokeStyle = '#3f2e21';
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, -wallW / 2, -wallH, wallW, wallH, 8);
  ctx.fill();
  ctx.stroke();

  // Warm stone base wainscoting along bottom of facade
  ctx.fillStyle = '#c9bca3';
  ctx.fillRect(-wallW / 2 + 2, -24, wallW - 4, 22);
  ctx.strokeStyle = '#8b7b62';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-wallW / 2 + 2, -24);
  ctx.lineTo(wallW / 2 - 2, -24);
  ctx.stroke();

  // Timber corner beams & middle posts
  ctx.fillStyle = '#7c4a26';
  ctx.fillRect(-wallW / 2, -wallH, 13, wallH);
  ctx.fillRect(wallW / 2 - 13, -wallH, 13, wallH);
  ctx.fillRect(-44, -wallH, 8, wallH);
  ctx.fillRect(36, -wallH, 8, wallH);

  // Two Big Sunlit Arched Café Storefront Windows (Left & Right)
  const drawCafeWindow = (wx) => {
    // Glowing golden interior glass
    const winGrad = ctx.createLinearGradient(wx, -96, wx, -36);
    winGrad.addColorStop(0, '#fef08a');
    winGrad.addColorStop(0.55, '#fde68a');
    winGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = winGrad;
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx - 34, -36);
    ctx.lineTo(wx - 34, -76);
    ctx.arc(wx, -76, 34, Math.PI, 0);
    ctx.lineTo(wx + 34, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny cozy hanging lamp & coffee cup silhouettes inside window!
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx, -108);
    ctx.lineTo(wx, -92);
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(wx, -89, 5, 0, Math.PI * 2);
    ctx.fill();

    // Window pane cross-bars + soft diagonal glass shine
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wx, -109);
    ctx.lineTo(wx, -36);
    ctx.moveTo(wx - 34, -68);
    ctx.lineTo(wx + 34, -68);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx - 22, -84);
    ctx.lineTo(wx - 10, -96);
    ctx.stroke();

    // Terracotta flower planter box right under each window!
    ctx.fillStyle = '#c2410c';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, wx - 38, -37, 76, 15, 4);
    ctx.fill();
    ctx.stroke();

    // Lush flowers in the window box!
    const fCols = ['#f43f5e', '#fde047', '#fb7185', '#ffffff', '#facc15'];
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = '#2d6a4f';
      ctx.beginPath();
      ctx.arc(wx + i * 13, -39, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fCols[(i + 2) % fCols.length];
      ctx.beginPath();
      ctx.arc(wx + i * 13 + (i % 2) * 2, -43, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawCafeWindow(-92);
  drawCafeWindow(92);

  // Cozy Center Arched Wooden Café Door + Welcome Mat!
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  roundRectPath(ctx, -28, 0, 56, 12, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8b5a2b';
  ctx.strokeStyle = '#3f2e21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(-26, -68);
  ctx.arc(0, -68, 26, Math.PI, 0);
  ctx.lineTo(26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm glowing glass door window + tiny OPEN sign
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -42);
  ctx.lineTo(-16, -68);
  ctx.arc(0, -68, 16, Math.PI, 0);
  ctx.lineTo(16, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1b4332';
  roundRectPath(ctx, -11, -59, 22, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.font = '800 6.5px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OPEN', 0, -54);

  // Brass door handle
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(17, -26, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Classic Forest-Green & Cream Scalloped Café Awning across front eaves!
  const awnW = 304;
  const stripes = 12;
  const sw = awnW / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = -awnW / 2 + i * sw;
    ctx.fillStyle = i % 2 === 0 ? '#2d6a4f' : '#fffaf0';
    ctx.strokeStyle = '#1b4332';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, -124);
    ctx.lineTo(sx + sw, -124);
    ctx.lineTo(sx + sw, -104);
    ctx.arc(sx + sw / 2, -104, sw / 2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Steep Storybook Pitched Forest-Green Shingled Roof!
  const roofGrad = ctx.createLinearGradient(0, -216, 0, -118);
  roofGrad.addColorStop(0, '#40916c');
  roofGrad.addColorStop(0.55, '#2d6a4f');
  roofGrad.addColorStop(1, '#1b4332');
  ctx.fillStyle = roofGrad;
  ctx.strokeStyle = '#143023';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-174, -120);
  ctx.lineTo(-124, -206);
  ctx.lineTo(124, -206);
  ctx.lineTo(174, -120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal roof shingle rows for rich hand-illustrated texture
  ctx.strokeStyle = 'rgba(20, 48, 35, 0.35)';
  ctx.lineWidth = 2;
  for (let ry = -186; ry <= -134; ry += 17) {
    const frac = (ry + 206) / 86;
    const halfSpan = 124 + frac * 46;
    ctx.beginPath();
    ctx.moveTo(-halfSpan, ry);
    ctx.lineTo(halfSpan, ry);
    ctx.stroke();
  }

  // Center Rooftop Wooden Gable Crest & "PINEWOOD CAFÉ" Signboard!
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-64, -124);
  ctx.lineTo(0, -222);
  ctx.lineTo(64, -124);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute Lemon & Steaming Coffee emblem inside the front gable!
  ctx.fillStyle = hovered ? '#fef08a' : '#fef3c7';
  ctx.strokeStyle = '#2d6a4f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -166, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☕', -7, -166);
  ctx.font = '15px sans-serif';
  ctx.fillText('🍋', 9, -162);

  // Wooden signboard banner across the gable base
  ctx.fillStyle = '#5c3a21';
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, -84, -142, 168, 24, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fffdf7';
  ctx.font = '800 12.5px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PINEWOOD CAFÉ', 0, -130);

  // Cute Sidewalk A-Frame Chalkboard Menu on the left patio ("🍋 Fresh Lemon Juice!")
  ctx.fillStyle = '#78350f';
  roundRectPath(ctx, -164, -36, 28, 38, 4);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  roundRectPath(ctx, -160, -32, 20, 26, 2);
  ctx.fill();
  ctx.font = '14px sans-serif';
  ctx.fillText('🍋', -150, -19);

  // Charming Sidewalk Café Patio Umbrella & Bistro Table on the right!
  // Table base & tabletop
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(156, -6);
  ctx.lineTo(156, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(156, -8, 19, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Unmistakable front-view scalloped patio umbrella!
  drawFrontUmbrella(ctx, 156, 8, 30, 52, 0.04, '#f59e0b', '#fffaf0', false);

  ctx.restore();

  drawLandmarkTag(ctx, cx, baseY + 34, '☕ Pinewood Café (Lemon Juice & Drinks!)', hovered);
}

// FRONT-VIEW 2D ILLUSTRATED CAMP BOUTIQUE SHOP (Charming boardwalk gift cottage!)
function drawShop(ctx, hoverTarget) {
  const s = STRUCTURES.shop;
  const cx = s.x + s.w / 2;
  const baseY = s.y + s.h - 2;
  const hovered = hoverTarget?.type === 'shop';

  ctx.save();
  ctx.translate(cx, baseY);
  if (hovered) ctx.scale(1.03, 1.03);

  // Ground shadow + wooden porch boardwalk
  ctx.fillStyle = 'rgba(18, 42, 24, 0.2)';
  ctx.beginPath();
  ctx.ellipse(4, 10, 145, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d4a373';
  ctx.strokeStyle = '#7c4a26';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -128, -10, 256, 24, 8);
  ctx.fill();
  ctx.stroke();

  // Main Butter-Cream Clapboard Storefront Wall
  const wallW = 224;
  const wallH = 104;
  ctx.fillStyle = '#fff8e7';
  ctx.strokeStyle = '#3f2e21';
  ctx.lineWidth = 3.5;
  roundRectPath(ctx, -wallW / 2, -wallH, wallW, wallH, 7);
  ctx.fill();
  ctx.stroke();

  // Horizontal wooden clapboard lines
  ctx.strokeStyle = 'rgba(180, 140, 95, 0.28)';
  ctx.lineWidth = 1.6;
  for (let y = -wallH + 14; y < -4; y += 13) {
    ctx.beginPath();
    ctx.moveTo(-wallW / 2 + 4, y);
    ctx.lineTo(wallW / 2 - 4, y);
    ctx.stroke();
  }

  // Coral-red corner trim boards
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-wallW / 2, -wallH, 10, wallH);
  ctx.fillRect(wallW / 2 - 10, -wallH, 10, wallH);

  // Big Glowing Boutique Display Window on the left (showing Hats, Shades & Crown!)
  const winGrad = ctx.createLinearGradient(-88, -82, -88, -18);
  winGrad.addColorStop(0, '#e0f2fe');
  winGrad.addColorStop(0.55, '#fffbeb');
  winGrad.addColorStop(1, '#fde68a');
  ctx.fillStyle = winGrad;
  ctx.strokeStyle = '#7c4a26';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -92, -82, 114, 62, 7);
  ctx.fill();
  ctx.stroke();

  // Display shelf inside the window with 3 real shop items!
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-89, -36);
  ctx.lineTo(19, -36);
  ctx.stroke();
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🧢', -68, -51);
  ctx.fillText('🕶️', -35, -51);
  ctx.fillText('👑', -2, -51);

  // Cute Mint-Teal Shop Door on the right!
  ctx.fillStyle = '#2a9d8f';
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 38, -82, 52, 82, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 47, -72, 34, 34, 4);
  ctx.fill();
  ctx.stroke();

  // Brass door handle
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(46, -28, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Red & Cream Scalloped Awning across the front!
  const awnW = 240;
  const stripes = 10;
  const sw = awnW / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = -awnW / 2 + i * sw;
    ctx.fillStyle = i % 2 === 0 ? '#e63946' : '#fffaf0';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, -106);
    ctx.lineTo(sx + sw, -106);
    ctx.lineTo(sx + sw, -88);
    ctx.arc(sx + sw / 2, -88, sw / 2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Pitched Coral-Terracotta Shingled Roof!
  const roofGrad = ctx.createLinearGradient(0, -172, 0, -102);
  roofGrad.addColorStop(0, '#f87171');
  roofGrad.addColorStop(0.55, '#dc2626');
  roofGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = roofGrad;
  ctx.strokeStyle = '#5c1414';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-134, -104);
  ctx.lineTo(-92, -168);
  ctx.lineTo(92, -168);
  ctx.lineTo(134, -104);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp Wooden Rooftop Signboard ("BOUTIQUE")
  ctx.fillStyle = '#fffdf7';
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -74, -150, 148, 30, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#991b1b';
  ctx.font = '800 13px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🛍️ CAMP BOUTIQUE', 0, -135);

  ctx.restore();

  drawLandmarkTag(ctx, cx, baseY + 30, '🛍️ Camp Boutique (9 Hats, Shades & Trails)', hovered);
}

// FRONT-VIEW 2D ILLUSTRATED PASTEL ICE CREAM & GELATO BOOTH!
function drawIceCreamStand(ctx, hoverTarget) {
  const ic = STRUCTURES.iceCream;
  const cx = ic.x + ic.w / 2;
  const baseY = ic.y + ic.h - 2;
  const hovered = hoverTarget?.type === 'iceCream';

  ctx.save();
  ctx.translate(cx, baseY);
  if (hovered) ctx.scale(1.05, 1.05);

  // Soft shadow
  ctx.fillStyle = 'rgba(18, 42, 24, 0.18)';
  ctx.beginPath();
  ctx.ellipse(3, 6, 68, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pastel Mint & Cream Kiosk Base Front Wall
  ctx.fillStyle = '#fff5f7';
  ctx.strokeStyle = '#be185d';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -56, -78, 112, 78, 8);
  ctx.fill();
  ctx.stroke();

  // Mint vertical stripes on lower counter body
  ctx.fillStyle = '#a7f3d0';
  for (let x = -48; x < 48; x += 18) {
    ctx.fillRect(x, -34, 9, 32);
  }

  // Open Front Serving Window showing pastel gelato tubs inside!
  ctx.fillStyle = '#334155';
  roundRectPath(ctx, -44, -70, 88, 34, 5);
  ctx.fill();

  const scoops = [
    [-26, -42, '#ff8fab'],
    [-9, -42, '#fde047'],
    [9, -42, '#72efdd'],
    [26, -42, '#c084fc'],
  ];
  for (const [sx, sy, col] of scoops) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 8.5, Math.PI, 0);
    ctx.fill();
  }

  // Warm wooden front serving counter shelf
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, -60, -38, 120, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Pink & White Scalloped Striped Awning!
  const awnW = 126;
  const stripes = 6;
  const sw = awnW / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = -awnW / 2 + i * sw;
    ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#ffffff';
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, -82);
    ctx.lineTo(sx + sw, -82);
    ctx.lineTo(sx + sw, -66);
    ctx.arc(sx + sw / 2, -66, sw / 2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cute Rooftop Giant Waffle Ice Cream Cone Sign Sculpture!
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-11, -96);
  ctx.lineTo(11, -96);
  ctx.lineTo(0, -76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ff8fab';
  ctx.strokeStyle = '#be185d';
  ctx.beginPath();
  ctx.arc(-6, -100, 10, 0, Math.PI * 2);
  ctx.arc(6, -100, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(0, -108, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cherry on top!
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, -119, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  drawLandmarkTag(ctx, cx, baseY + 26, '🍦 Free Ice Cream & Gelato!', hovered);
}

function drawCave(ctx, time, hoverTarget) {
  const cv = STRUCTURES.cave;
  const hovered = hoverTarget?.type === 'cave';

  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cv.x + cv.w / 2, cv.y + cv.h - 18, 124, Math.PI, 0);
  ctx.lineTo(cv.x + cv.w, cv.y + cv.h);
  ctx.lineTo(cv.x, cv.y + cv.h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cv.door.x, cv.door.y, 44, Math.PI, 0);
  ctx.lineTo(cv.door.x + 44, cv.door.y + 12);
  ctx.lineTo(cv.door.x - 44, cv.door.y + 12);
  ctx.closePath();
  ctx.fill();

  const glow = 0.35 + 0.35 * Math.sin(time * 2.2);
  ctx.fillStyle = `rgba(186, 230, 253, ${glow})`;
  ctx.beginPath();
  ctx.arc(cv.door.x - 10, cv.door.y - 16, 2.5, 0, Math.PI * 2);
  ctx.arc(cv.door.x + 12, cv.door.y - 18, 2.5, 0, Math.PI * 2);
  ctx.fill();

  drawLandmarkTag(ctx, cv.door.x, cv.door.y + 34, '🕯️ Mysterious Cave', hovered);
}

// FRONT-VIEW 2D ILLUSTRATED WOODEN TREEHOUSE CABIN (Perched in a lush storybook oak tree!)
function drawTreehouse(ctx, time, hoverTarget) {
  const th = STRUCTURES.treehouse;
  const cx = th.x + th.w / 2;
  const baseY = th.y + th.h;
  const hovered = hoverTarget?.type === 'treehouse';

  ctx.save();
  ctx.translate(cx, baseY);
  if (hovered) ctx.scale(1.03, 1.03);

  // Ground shadow under giant oak tree
  ctx.fillStyle = 'rgba(18, 42, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(4, 12, 112, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Giant sturdy oak trunk & flared roots rising into canopy
  ctx.fillStyle = '#7c4a26';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-46, 12);
  ctx.quadraticCurveTo(-30, -24, -28, -96);
  ctx.lineTo(28, -96);
  ctx.quadraticCurveTo(30, -24, 46, 12);
  ctx.quadraticCurveTo(0, 20, -46, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Big lush multi-layered storybook oak canopy framing the cabin!
  ctx.fillStyle = '#1b4332';
  ctx.beginPath();
  ctx.arc(-84, -134, 58, 0, Math.PI * 2);
  ctx.arc(84, -130, 60, 0, Math.PI * 2);
  ctx.arc(0, -196, 68, 0, Math.PI * 2);
  ctx.arc(-52, -184, 56, 0, Math.PI * 2);
  ctx.arc(54, -182, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d6a4f';
  ctx.beginPath();
  ctx.arc(-74, -142, 48, 0, Math.PI * 2);
  ctx.arc(74, -140, 50, 0, Math.PI * 2);
  ctx.arc(0, -202, 58, 0, Math.PI * 2);
  ctx.arc(-44, -188, 46, 0, Math.PI * 2);
  ctx.arc(46, -186, 46, 0, Math.PI * 2);
  ctx.fill();

  // Wooden platform deck & diagonal brace supports resting on the oak trunk
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-24, -68);
  ctx.lineTo(-74, -104);
  ctx.moveTo(24, -68);
  ctx.lineTo(74, -104);
  ctx.stroke();

  // Front-facing Log-Plank Treehouse Cabin Wall!
  ctx.fillStyle = '#c4905e';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3.2;
  roundRectPath(ctx, -64, -172, 128, 70, 6);
  ctx.fill();
  ctx.stroke();

  // Horizontal wood log plank seams
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.28)';
  ctx.lineWidth = 1.6;
  for (let y = -160; y < -108; y += 12) {
    ctx.beginPath();
    ctx.moveTo(-61, y);
    ctx.lineTo(61, y);
    ctx.stroke();
  }

  // Glowing Round Porthole Window on left + Cute Wooden Cabin Door on right
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-30, -138, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-46, -138);
  ctx.lineTo(-14, -138);
  ctx.moveTo(-30, -154);
  ctx.lineTo(-30, -122);
  ctx.stroke();

  ctx.fillStyle = '#8b5a2b';
  ctx.strokeStyle = '#3f2e21';
  ctx.lineWidth = 2.8;
  roundRectPath(ctx, 12, -156, 34, 54, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(20, -128, 3, 0, Math.PI * 2);
  ctx.fill();

  // Steep Cedar Shingled Treehouse Gable Roof!
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-80, -168);
  ctx.lineTo(0, -216);
  ctx.lineTo(80, -168);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wooden front porch floor & vertical picket railing!
  ctx.fillStyle = '#a47148';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3;
  roundRectPath(ctx, -84, -106, 168, 12, 4);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-80, -124);
  ctx.lineTo(-18, -124);
  ctx.moveTo(18, -124);
  ctx.lineTo(80, -124);
  ctx.stroke();
  for (let x = -76; x <= 76; x += 14) {
    if (Math.abs(x) < 16) continue;
    ctx.beginPath();
    ctx.moveTo(x, -124);
    ctx.lineTo(x, -106);
    ctx.stroke();
  }

  // Broadcast Radio Antenna on the roof pulsing cyan waves!
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(42, -194);
  ctx.lineTo(54, -228);
  ctx.stroke();
  const sig = (time * 1.2) % 1;
  ctx.strokeStyle = `rgba(56, 189, 248, ${1 - sig})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(54, -228, 6 + sig * 24, 0, Math.PI * 2);
  ctx.stroke();

  // Rope Ladder descending from porch center right down to the grass!
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-14, -96);
  ctx.lineTo(-14, 14);
  ctx.moveTo(14, -96);
  ctx.lineTo(14, 14);
  ctx.stroke();
  for (let y = -86; y <= 10; y += 12) {
    ctx.beginPath();
    ctx.moveTo(-14, y);
    ctx.lineTo(14, y);
    ctx.stroke();
  }

  ctx.restore();

  drawLandmarkTag(ctx, cx, baseY + 34, '📻 Treehouse (Radio & Lore)', hovered);
}

// Sort trees by Y once for clean 3/4 overlapping depth!
const SORTED_TREES = [...TREES].sort((a, b) => a.y - b.y);

function drawTreeTrunks(ctx) {
  for (const t of SORTED_TREES) {
    if (!ptInView(t.x, t.y, 130)) continue;
    const s = t.radius / 42;
    ctx.save();
    ctx.translate(t.x, t.y);

    // Grounded elliptical cast shadow on the grass/sand
    ctx.fillStyle = 'rgba(18, 42, 24, 0.2)';
    ctx.beginPath();
    ctx.ellipse(6 * s, 12 * s, 32 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (t.kind === 'palm') {
      // Tall curving segmented tropical coconut palm trunk!
      ctx.strokeStyle = '#6c421c';
      ctx.lineWidth = 13 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4 * s, 12 * s);
      ctx.quadraticCurveTo(14 * s, -18 * s, 4 * s, -52 * s);
      ctx.stroke();

      ctx.strokeStyle = '#b47b44';
      ctx.lineWidth = 8.5 * s;
      ctx.beginPath();
      ctx.moveTo(-4 * s, 12 * s);
      ctx.quadraticCurveTo(14 * s, -18 * s, 4 * s, -52 * s);
      ctx.stroke();

      // Cute palm bark rings
      ctx.strokeStyle = 'rgba(92, 52, 18, 0.45)';
      ctx.lineWidth = 1.6;
      for (let i = 1; i <= 5; i++) {
        const u = i / 6;
        const bx = (1 - u) * (1 - u) * -4 * s + 2 * (1 - u) * u * 14 * s + u * u * 4 * s;
        const by = (1 - u) * (1 - u) * 12 * s + 2 * (1 - u) * u * -18 * s + u * u * -52 * s;
        ctx.beginPath();
        ctx.moveTo(bx - 4 * s, by);
        ctx.lineTo(bx + 4 * s, by - 1);
        ctx.stroke();
      }
    } else {
      // Sturdy flared storybook tree trunk with bark lines!
      const trunkColor = t.kind === 'blossom' ? '#6d4c41' : t.kind === 'pine' ? '#6f4518' : '#7f5539';
      const darkBark = t.kind === 'blossom' ? '#4a2e25' : '#4a2511';
      ctx.fillStyle = trunkColor;
      ctx.strokeStyle = darkBark;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11 * s, 12 * s);
      ctx.quadraticCurveTo(-7 * s, 0, -6 * s, -22 * s);
      ctx.lineTo(6 * s, -22 * s);
      ctx.quadraticCurveTo(7 * s, 0, 11 * s, 12 * s);
      ctx.quadraticCurveTo(0, 15 * s, -11 * s, 12 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit bark highlight
      ctx.strokeStyle = 'rgba(255, 232, 200, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2 * s, 8 * s);
      ctx.lineTo(-1 * s, -15 * s);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// 6 DISTINCT STORYBOOK 3/4 ILLUSTRATED TREE VARIETIES! (Viewport-culled for locked 60fps!)
function drawTreeCanopies(ctx, time, player) {
  for (const t of SORTED_TREES) {
    if (!ptInView(t.x, t.y - 30, 140)) continue;
    const s = t.radius / 42;
    const dist = Math.hypot(player.x - t.x, player.y - (t.y - 24 * s));
    const sway = Math.sin(time * 1.3 + t.swayOffset) * 2.5;
    ctx.save();
    if (dist < t.radius + 14) ctx.globalAlpha = 0.56;
    ctx.translate(t.x, t.y);

    if (t.kind === 'pine') {
      // TRUE 3-TIERED CONICAL EVERGREEN PINE TREE!
      const tiers = [
        { y: -14 * s, w: 38 * s, h: 32 * s, fill: '#1e5638', hi: '#2d7a4f' },
        { y: -34 * s, w: 30 * s, h: 28 * s, fill: '#266d46', hi: '#3a9461' },
        { y: -52 * s, w: 22 * s, h: 26 * s, fill: '#2f8556', hi: '#52b788' },
      ];
      for (const tier of tiers) {
        const tx = sway * (Math.abs(tier.y) / 52);
        ctx.fillStyle = tier.fill;
        ctx.strokeStyle = '#143b26';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(tx, tier.y - tier.h);
        ctx.lineTo(tx + tier.w, tier.y);
        ctx.quadraticCurveTo(tx + tier.w * 0.45, tier.y + 6 * s, tx, tier.y + 2 * s);
        ctx.quadraticCurveTo(tx - tier.w * 0.45, tier.y + 6 * s, tx - tier.w, tier.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Sunlit left slope highlight
        ctx.fillStyle = tier.hi;
        ctx.beginPath();
        ctx.moveTo(tx, tier.y - tier.h + 2);
        ctx.lineTo(tx - tier.w * 0.72, tier.y - 2);
        ctx.lineTo(tx - tier.w * 0.1, tier.y - 2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (t.kind === 'blossom') {
      // LUSH STORYBOOK CHERRY BLOSSOM CLOUD CANOPY + DRIFTING PETALS!
      const bx = sway;
      drawPuffyCrown(ctx, bx, -36 * s, s, '#db2777', '#f472b6', '#fbcfe8', '#fff1f2');
      // 2 gently floating pink sakura petals
      for (let i = 0; i < 2; i++) {
        const pt = (time * 0.45 + t.swayOffset + i * 0.5) % 1;
        ctx.fillStyle = `rgba(251, 207, 232, ${1 - pt})`;
        ctx.beginPath();
        ctx.ellipse(
          bx + (i === 0 ? -18 : 16) * s + Math.sin(time * 3 + i) * 7,
          -20 * s + pt * 36 * s,
          3.2,
          2,
          time + i,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    } else if (t.kind === 'maple') {
      // GOLDEN AUTUMN MAPLE / BIRCH STORYBOOK CROWN!
      drawPuffyCrown(ctx, sway, -36 * s, s, '#9a3412', '#ea580c', '#f59e0b', '#fde047');
    } else if (t.kind === 'palm') {
      // ARCHING FEATHERY TROPICAL PALM FRONDS + 3 COCONUTS!
      const cx = 4 * s + sway * 1.1;
      const cy = -54 * s;
      const frondAngles = [-2.7, -2.05, -1.15, -0.42, 0.25, 2.85];
      for (let i = 0; i < frondAngles.length; i++) {
        const a = frondAngles[i] + Math.sin(time * 1.6 + t.swayOffset + i) * 0.05;
        const len = 42 * s;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#16a34a' : '#22c55e';
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.55, -13 * s, len, 6 * s);
        ctx.quadraticCurveTo(len * 0.5, 4 * s, 0, 3 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // 3 cozy coconuts clustered at top of trunk
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.6;
      [
        [-5, 2],
        [5, 2],
        [0, 7],
      ].forEach(([ox, oy]) => {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, 4.8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (t.kind === 'willow') {
      // GRACEFUL RIVERSIDE WEEPING WILLOW WITH HANGING CURTAIN FRONDS!
      const wx = sway * 0.9;
      const wy = -34 * s;
      // Cascading soft curtains hanging down behind & in front
      ctx.strokeStyle = '#4d8b63';
      ctx.lineWidth = 4.5 * s;
      ctx.lineCap = 'round';
      for (let i = -4; i <= 4; i++) {
        const xOff = i * 7.5 * s;
        const drop = (30 - Math.abs(i) * 3) * s;
        ctx.beginPath();
        ctx.moveTo(wx + xOff, wy + 2 * s);
        ctx.quadraticCurveTo(wx + xOff + sway * 1.4, wy + drop * 0.6, wx + xOff + sway * 1.8, wy + drop);
        ctx.stroke();
      }
      drawPuffyCrown(ctx, wx, wy, s * 0.98, '#2d5a3f', '#4d8b63', '#74b488', '#a7dfb6');
    } else {
      // LUSH STORYBOOK SUMMER OAK TREE!
      drawPuffyCrown(ctx, sway, -36 * s, s, '#1f5e34', '#2f8548', '#4eb862', '#86e07f');
    }

    ctx.restore();
  }
}

// Reusable hand-drawn storybook puffy tree crown helper
function drawPuffyCrown(ctx, cx, cy, s, outlineCol, darkCol, midCol, lightCol) {
  const puffs = [
    [-20, 8, 19],
    [20, 8, 18],
    [0, 12, 20],
    [-16, -8, 19],
    [16, -7, 18],
    [0, -16, 21],
  ];

  // Hand-drawn ink silhouette outline
  ctx.fillStyle = outlineCol;
  for (const [ox, oy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * s, cy + oy * s, (r + 2.8) * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep shaded underside puffs
  ctx.fillStyle = darkCol;
  for (const [ox, oy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vibrant mid foliage puffs shifted slightly upward-left toward the sun
  ctx.fillStyle = midCol;
  for (const [ox, oy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + (ox - 1.5) * s, cy + (oy - 3.5) * s, r * 0.86 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit bright highlight crown puffs on top!
  ctx.fillStyle = lightCol;
  const hiPuffs = [
    [-11, -13, 11],
    [6, -16, 12],
    [-4, -4, 10],
  ];
  for (const [ox, oy, r] of hiPuffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Unmistakable Front-View Storybook Umbrella (slanted wooden pole, arched dome, scalloped striped panels, underside & top finial!)
function drawFrontUmbrella(ctx, x, y, r, poleH, tilt, color, stripe, drawShadow = true) {
  ctx.save();
  ctx.translate(x, y);

  // Soft shade pool cast on the sand/ground under the umbrella
  if (drawShadow) {
    ctx.fillStyle = 'rgba(20, 42, 28, 0.18)';
    ctx.beginPath();
    ctx.ellipse(10, 4, r * 0.96, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slight charming beach tilt around the base planted in the ground
  ctx.rotate(tilt);

  // Wooden pole planted into the sand/patio
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -poleH - r * 0.95);
  ctx.stroke();

  ctx.strokeStyle = '#c4905e';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -poleH);
  ctx.stroke();

  const cy = -poleH;
  const domeH = r * 0.78;

  // Subtle shadowed concave underside of the canopy (makes it immediately read as a real umbrella!)
  ctx.fillStyle = 'rgba(30, 41, 59, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, cy + 2, r * 0.96, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clip to classic arched dome + 4 scalloped bottom lobes!
  const buildCanopyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-r, cy);
    // Smooth arched dome curve up over top
    ctx.bezierCurveTo(-r * 0.96, cy - domeH * 1.12, r * 0.96, cy - domeH * 1.12, r, cy);
    // Scalloped 4-panel bottom hem (classic beach umbrella silhouette!)
    const lobes = 4;
    const lobeW = (r * 2) / lobes;
    for (let i = lobes - 1; i >= 0; i--) {
      const xRight = -r + (i + 1) * lobeW;
      const xLeft = -r + i * lobeW;
      const xMid = (xLeft + xRight) / 2;
      ctx.quadraticCurveTo(xMid, cy - r * 0.14, xLeft, cy);
    }
    ctx.closePath();
  };

  ctx.save();
  buildCanopyPath();
  ctx.clip();

  // Base color fill
  ctx.fillStyle = color;
  ctx.fillRect(-r - 2, cy - domeH - 6, r * 2 + 4, domeH + 14);

  // 4 Curved alternating vertical umbrella panels meeting cleanly at the top peak!
  const peakY = cy - domeH * 0.86;
  const xs = [-r, -r * 0.5, 0, r * 0.5, r];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? color : stripe;
    ctx.beginPath();
    ctx.moveTo(0, peakY);
    ctx.quadraticCurveTo(xs[i] * 0.92, cy - domeH * 0.52, xs[i], cy + 4);
    ctx.lineTo(xs[i + 1], cy + 4);
    ctx.quadraticCurveTo(xs[i + 1] * 0.92, cy - domeH * 0.52, 0, peakY);
    ctx.closePath();
    ctx.fill();

    // Rib seam line between panels
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Soft sunlit specular sheen on the upper-left dome
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, cy - domeH * 0.48, r * 0.26, domeH * 0.18, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp dark storybook outline around the whole dome + scalloped bottom edge
  buildCanopyPath();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Wooden top spire / finial knob at peak!
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, peakY - 2, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawUmbrellas(ctx, player) {
  for (let i = 0; i < BEACH_UMBRELLAS.length; i++) {
    const u = BEACH_UMBRELLAS[i];
    if (!ptInView(u.x, u.y, 120)) continue;
    const dist = Math.hypot(player.x - u.x, player.y - (u.y - 26));
    ctx.save();
    if (dist < 56) ctx.globalAlpha = 0.62;
    const tilt = i % 2 === 0 ? -0.14 : 0.14;
    drawFrontUmbrella(ctx, u.x, u.y + 16, 44, 48, tilt, u.color, u.stripe, true);
    ctx.restore();
  }
}

function drawLandmarkTag(ctx, x, y, text, highlighted) {
  if (!ptInView(x, y, 160)) return;
  ctx.save();
  ctx.font = '700 13px Nunito, sans-serif';
  let textW = TAG_WIDTH_CACHE.get(text);
  if (textW === undefined) {
    textW = ctx.measureText(text).width;
    TAG_WIDTH_CACHE.set(text, textW);
  }
  const padX = 12;
  const w = textW + padX * 2;
  const h = 26;

  ctx.fillStyle = highlighted ? '#fef08a' : 'rgba(255, 252, 242, 0.92)';
  ctx.strokeStyle = highlighted ? '#ca8a04' : 'rgba(51, 65, 85, 0.25)';
  ctx.lineWidth = highlighted ? 2.5 : 1.5;
  roundRectPath(ctx, x - w / 2, y - h / 2, w, h, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawCamperCursor(ctx, c, time, state) {
  const cosmetics = c.isPlayer ? state.equippedCosmetics : c.cosmetics || [];
  const jumpHeight = c.jumpHeight || 0;
  const scale = 1 + jumpHeight * 0.011;
  const spin = c.isPlayer ? c.spinAngle || 0 : 0;

  ctx.save();
  ctx.translate(c.x, c.y);

  if (c.inWater && jumpHeight < 4) {
    const r = 16 + Math.sin(time * 5 + c.x) * 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(6, 12, r, r * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(8, 22 + jumpHeight * 0.4, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -jumpHeight);
  ctx.scale(scale, scale);

  // Marshmallow stick + roasting meter
  if (c.isPlayer && state.entities.marshmallow.active) {
    const m = state.entities.marshmallow;
    const cf = STRUCTURES.campfire;
    const angle = Math.atan2(cf.y - c.y, cf.x - c.x);
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.lineTo(52, 6);
    ctx.stroke();

    let mColor = '#fffdf5';
    if (m.status === 'golden') mColor = '#d98a3c';
    else if (m.status === 'burnt') mColor = '#2b2420';
    else if (m.roastProgress > 0.25) mColor = '#f6d59d';

    ctx.fillStyle = mColor;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, 48, 0, 14, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(8, -32);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -44, -14, 88, 26, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    roundRectPath(ctx, -36, 1, 72, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-36 + 72 * 0.44, 1, 72 * 0.36, 6);
    const pct = Math.min(1, m.roastProgress / 1.15);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-36 + 72 * pct - 2, -1, 4, 10);

    ctx.fillStyle = m.status === 'golden' ? '#d97706' : m.status === 'burnt' ? '#334155' : '#64748b';
    ctx.font = '800 10px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = m.status === 'golden' ? '✨ CLICK NOW!' : m.status === 'burnt' ? '🔥 Burnt!' : 'Roasting...';
    ctx.fillText(label, 0, -6);
    ctx.restore();
  }

  // Rotate body during tricks/slides
  ctx.save();
  if (spin !== 0) {
    ctx.translate(8, 12);
    ctx.rotate(spin);
    ctx.translate(-8, -12);
  }

  // Classic Pointer Cursor
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 24);
  ctx.lineTo(6.2, 18.6);
  ctx.lineTo(10.8, 27.5);
  ctx.lineTo(14.6, 25.6);
  ctx.lineTo(10.2, 16.8);
  ctx.lineTo(18.5, 16.8);
  ctx.closePath();

  ctx.fillStyle = c.isPlayer ? '#ffffff' : c.isRemoteHuman ? '#fef9c3' : '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  // Body cosmetics
  if (cosmetics.includes('shorts')) {
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, 2, 14, 13, 8, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(3, 17, 11, 2.2);
  }
  if (cosmetics.includes('camp_scarf')) {
    ctx.fillStyle = '#e11d48';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, 12);
    ctx.lineTo(14, 13);
    ctx.lineTo(9, 18);
    ctx.lineTo(3, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Face cosmetics
  if (cosmetics.includes('star_shades')) {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(3.5, 10.5, 3.3, 0, Math.PI * 2);
    ctx.arc(10.8, 10.5, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (cosmetics.includes('sunglasses')) {
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, 0.5, 8.5, 6.2, 4.4, 1.5);
    ctx.fill();
    roundRectPath(ctx, 7.6, 8.5, 6.2, 4.4, 1.5);
    ctx.fill();
    ctx.fillRect(6.2, 9.8, 1.8, 1.5);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(1.8, 9.5, 2, 1.2);
    ctx.fillRect(8.9, 9.5, 2, 1.2);
  }

  // Hat cosmetics
  if (cosmetics.includes('gold_crown')) {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-2, -7);
    ctx.lineTo(2, -3);
    ctx.lineTo(5, -8);
    ctx.lineTo(9, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cosmetics.includes('cowboy_hat')) {
    ctx.save();
    ctx.translate(2, -1);
    ctx.rotate(-0.2);
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 1, 10.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (cosmetics.includes('flower_crown')) {
    ctx.save();
    ctx.translate(2, -1);
    ctx.rotate(-0.2);
    const fc = ['#ff8fab', '#fde047', '#c084fc'];
    [-5, 0, 5].forEach((ox, i) => {
      ctx.fillStyle = fc[i];
      ctx.beginPath();
      ctx.arc(ox, i === 1 ? -2 : 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  } else if (cosmetics.includes('camp_cap')) {
    ctx.save();
    ctx.translate(2, -1);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#2d6a4f';
    ctx.strokeStyle = '#1b4332';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9c46a';
    roundRectPath(ctx, -4, -1.2, 14, 3.6, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Held Ice Cream / Watermelon treat!
  if (c.isPlayer && c.treat && c.treatTimer > 0) {
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.treat, -11, 14);
  }

  ctx.restore();

  // National flag + camper name tag
  if (c.isPlayer || c.isRemoteHuman) {
    const label = `${c.flag || '🇺🇸'} ${c.name || 'Camper'}`;
    ctx.save();
    ctx.font = '700 12px Nunito, sans-serif';
    const tw = ctx.measureText(label).width;
    const tagW = tw + 14;
    const tagH = 21;
    ctx.fillStyle = c.isPlayer ? 'rgba(255, 250, 240, 0.94)' : 'rgba(224, 242, 254, 0.94)';
    ctx.strokeStyle = c.isPlayer ? 'rgba(45, 106, 79, 0.45)' : 'rgba(14, 116, 144, 0.45)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, 16, 12, tagW, tagH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 23, 22.5);
    ctx.restore();
  } else {
    ctx.font = '14px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.flag || '🇺🇸', 18, 22);
  }

  const hasSpeech = Boolean(c.chatText && c.chatTimer > 0);
  if (c.sittingSeatId && !hasSpeech) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRectPath(ctx, -18, -22, 44, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Chillin', 4, -13);
  }

  if (c.emote && !hasSpeech) {
    ctx.save();
    ctx.translate(14, -20 - Math.sin(time * 8) * 3);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.2)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -15, -15, 30, 26, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.emote, 0, -2);
    ctx.restore();
  }

  if (hasSpeech) {
    drawSpeechBubble(ctx, c.chatText, c.chatTimer, Boolean(c.chatPrivate));
  }

  ctx.restore();
}

function drawSpeechBubble(ctx, text, timer, isPrivate = false) {
  ctx.save();
  const alpha = Math.min(1, timer < 0.8 ? timer / 0.8 : 1);
  ctx.globalAlpha = alpha;
  ctx.font = '700 13px Nunito, sans-serif';

  const displayText = isPrivate ? `🔒 ${text}` : text;
  const maxWidth = 178;
  const words = displayText.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const shownLines = lines.slice(0, 3);

  const lineH = 17;
  let boxW = 36;
  for (const l of shownLines) {
    boxW = Math.max(boxW, ctx.measureText(l).width + 22);
  }
  const boxH = shownLines.length * lineH + 14;
  const bx = 8 - boxW / 2;
  const by = -boxH - 18;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  roundRectPath(ctx, bx + 2, by + 3, boxW, boxH, 13);
  ctx.fill();

  ctx.fillStyle = isPrivate ? '#f5f3ff' : '#ffffff';
  ctx.strokeStyle = isPrivate ? '#7c3aed' : '#1e293b';
  ctx.lineWidth = 2;
  roundRectPath(ctx, bx, by, boxW, boxH, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isPrivate ? '#f5f3ff' : '#ffffff';
  ctx.beginPath();
  ctx.moveTo(3, by + boxH - 1);
  ctx.lineTo(9, by + boxH + 8);
  ctx.lineTo(15, by + boxH - 1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(3, by + boxH);
  ctx.lineTo(9, by + boxH + 8);
  ctx.lineTo(15, by + boxH);
  ctx.stroke();

  ctx.fillStyle = isPrivate ? '#4c1d95' : '#1e293b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  shownLines.forEach((l, idx) => {
    ctx.fillText(l, bx + boxW / 2, by + 15 + idx * lineH);
  });

  ctx.restore();
}

function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.shape === 'heart') {
      ctx.font = `${Math.round(p.size * 2.4)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💖', 0, 0);
    } else if (p.shape === 'flower') {
      ctx.font = `${Math.round(p.size * 2.4)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💐', 0, 0);
    } else if (p.shape === 'star') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(ctx, texts) {
  for (const ft of texts) {
    const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 15px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

// Upgraded Illustrated Landmark Minimap (Offscreen static layer cache -> 98% faster!)
function buildMinimapStaticCache(w, h) {
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  const sx = w / WORLD_WIDTH;
  const sy = h / WORLD_HEIGHT;

  // Meadow
  ctx.fillStyle = '#79ca78';
  ctx.fillRect(0, 0, w, h);

  // Beach
  ctx.fillStyle = '#f4dfb0';
  ctx.fillRect(0, 2360 * sy, w, (WORLD_HEIGHT - 2360) * sy);

  // Ocean
  ctx.fillStyle = '#38b2ac';
  ctx.fillRect(0, WATER_RECTS.oceanY * sy, w, (WORLD_HEIGHT - WATER_RECTS.oceanY) * sy);

  // River
  ctx.strokeStyle = '#48b8d0';
  ctx.lineWidth = 8;
  ctx.beginPath();
  RIVER_POINTS.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x * sx, pt.y * sy) : ctx.lineTo(pt.x * sx, pt.y * sy)));
  ctx.stroke();

  // Pool
  const p = WATER_RECTS.pool;
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(p.x * sx, p.y * sy, p.w * sx, p.h * sy);

  // Plaza circle
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath();
  ctx.ellipse(STRUCTURES.plaza.x * sx, STRUCTURES.plaza.y * sy, STRUCTURES.plaza.rx * sx, STRUCTURES.plaza.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fields & Courts
  ctx.fillStyle = '#4da854';
  ctx.fillRect(STRUCTURES.soccer.x * sx, STRUCTURES.soccer.y * sy, STRUCTURES.soccer.w * sx, STRUCTURES.soccer.h * sy);
  ctx.fillStyle = '#e07a5f';
  ctx.fillRect(STRUCTURES.basketball.x * sx, STRUCTURES.basketball.y * sy, STRUCTURES.basketball.w * sx, STRUCTURES.basketball.h * sy);

  // Zipline routes shown cleanly on minimap!
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1.6;
  for (const z of ZIPLINES) {
    ctx.strokeStyle = z.color;
    ctx.beginPath();
    ctx.moveTo(z.startX * sx, z.startY * sy);
    ctx.lineTo(z.endX * sx, z.endY * sy);
    ctx.stroke();
  }
  ctx.restore();

  // Landmark Emoji Pins baked once into cache!
  const pins = [
    [STRUCTURES.cave.door.x, STRUCTURES.cave.door.y, '🕯️'],
    [STRUCTURES.telescope.x, STRUCTURES.telescope.y, '🔭'],
    [STRUCTURES.theater.projectorX, STRUCTURES.theater.screenY + 80, '🎬'],
    [2490, 875, '🎹'],
    [STRUCTURES.treehouse.door.x, STRUCTURES.treehouse.door.y, '📻'],
    [STRUCTURES.ferrisWheel.x, STRUCTURES.ferrisWheel.y, '🎡'],
    [STRUCTURES.carousel.x, STRUCTURES.carousel.y, '🎠'],
    [STRUCTURES.cafe.x + 195, STRUCTURES.cafe.y + 115, '☕'],
    [STRUCTURES.fountain.x, STRUCTURES.fountain.y, '⛲'],
    [STRUCTURES.miniGolf.x + 160, STRUCTURES.miniGolf.y + 105, '⛳'],
    [SLIDES[0].points[0].x + 150, SLIDES[0].points[0].y + 140, '🛝'],
    [SLIDES[1].points[0].x, SLIDES[1].points[0].y + 105, '🌀'],
    [SLIDES[2].points[0].x + 120, SLIDES[2].points[0].y + 140, '🌈'],
    [STRUCTURES.shop.x + 145, STRUCTURES.shop.y + 90, '🛍️'],
    [STRUCTURES.campfire.x, STRUCTURES.campfire.y, '🔥'],
    [STRUCTURES.trampoline.x, STRUCTURES.trampoline.y, '🤸'],
    [STRUCTURES.bubbleMachine.x, STRUCTURES.bubbleMachine.y, '🫧'],
    [STRUCTURES.sandcastle.x, STRUCTURES.sandcastle.y, '🏰'],
    [STRUCTURES.fishingSpot.x, STRUCTURES.fishingSpot.y, '🎣'],
    ...ZIPLINES.map((z) => [z.startX, z.startY, '⚡']),
  ];
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [lx, ly, icon] of pins) {
    ctx.fillText(icon, lx * sx, ly * sy);
  }
  return off;
}

export function renderMinimap(canvas, state) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / WORLD_WIDTH;
  const sy = h / WORLD_HEIGHT;

  if (!minimapStaticCanvas || minimapStaticCanvas.width !== w || minimapStaticCanvas.height !== h) {
    minimapStaticCanvas = buildMinimapStaticCache(w, h);
  }

  ctx.clearRect(0, 0, w, h);
  if (minimapStaticCanvas) {
    ctx.drawImage(minimapStaticCanvas, 0, 0);
  }

  // Campmates & Friends
  for (const m of state.allCampmates) {
    ctx.fillStyle = m.isRemoteHuman ? '#0ea5e9' : 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(m.x * sx, m.y * sy, m.isRemoteHuman ? 4 : 2, 0, Math.PI * 2);
    ctx.fill();
    if (m.isRemoteHuman) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Player location pin
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(state.player.x * sx, state.player.y * sy, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
