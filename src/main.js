import { BADGES, CAFE_DRINKS, FLAGS, SHOP_ITEMS, WORLD_HEIGHT, WORLD_WIDTH, ZONES } from './game/constants.js';
import { audio } from './game/audio.js';
import { createCampmates, triggerBotAffectionNear, updateCampmates } from './game/campmates.js';
import {
  createBalloons,
  createWorldEntities,
  getCarouselHorsePos,
  getFerrisGondolaPos,
  getMarshmallowSticks,
  launchFirework,
  pickRandomFishCatch,
  pickRandomWish,
  spawnFloatingText,
  spawnParticles,
  spawnRipple,
  spawnSoapBubble,
  updateEntities,
} from './game/entities.js';
import { CampMultiplayerClient } from './game/multiplayer.js';
import { renderCampWorld, renderMinimap } from './game/renderer.js';
import { createUIController } from './game/ui.js';
import {
  BONGO_DRUMS,
  getWaterState,
  sampleSlideById,
  SLIDES,
  STRUCTURES,
  XYLOPHONE_KEYS,
  ZIPLINES,
} from './game/worldData.js';

const SAVE_KEY = 'cursor_camp_save_v2';
const DEFAULT_NAMES = ['PineScout', 'SunnyFox', 'Marshy', 'CedarPal', 'CampStar', 'Acorn', 'Pebble', 'Birch'];

function randomDefaultName() {
  return DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)] + Math.floor(10 + Math.random() * 89);
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('cursor_camp_save_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 20) : randomDefaultName(),
        flag: parsed.flag || '🇺🇸',
        badges: Array.isArray(parsed.badges) ? parsed.badges : [],
        collectedShells: Array.isArray(parsed.collectedShells) ? parsed.collectedShells : [],
        bonusShells: Number(parsed.bonusShells) || 0,
        ownedCosmetics: Array.isArray(parsed.ownedCosmetics) ? parsed.ownedCosmetics : [],
        equippedCosmetics: Array.isArray(parsed.equippedCosmetics) ? parsed.equippedCosmetics : [],
        spentShells: Number(parsed.spentShells) || 0,
        botsEnabled: parsed.botsEnabled !== undefined ? Boolean(parsed.botsEnabled) : true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    name: randomDefaultName(),
    flag: '🇺🇸',
    badges: [],
    collectedShells: [],
    bonusShells: 0,
    ownedCosmetics: [],
    equippedCosmetics: [],
    spentShells: 0,
    botsEnabled: true,
  };
}

let saveData = loadSave();

function persistSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
  } catch {
    // ignore
  }
}

// DOM Elements
const canvas = document.getElementById('camp-canvas');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');
const netDotEl = document.getElementById('net-dot');
const onlineCountEl = document.getElementById('online-count');
const onlineLabelEl = document.getElementById('online-label');
const zoneIndicatorEl = document.getElementById('zone-indicator');
const shellCountEl = document.getElementById('shell-count');
const badgeCountEl = document.getElementById('badge-count');
const btnShells = document.getElementById('btn-shells');
const btnBadges = document.getElementById('btn-badges');
const btnShop = document.getElementById('btn-shop');
const btnBots = document.getElementById('btn-bots');
const botsLabelEl = document.getElementById('bots-label');
const btnProfile = document.getElementById('btn-profile');
const btnFlagEl = document.getElementById('btn-flag');
const btnNameEl = document.getElementById('btn-name');
const btnCam = document.getElementById('btn-cam');
const camLabelEl = document.getElementById('cam-label');
const btnMap = document.getElementById('btn-map');
const btnMinimapClose = document.getElementById('btn-minimap-close');
const btnAudio = document.getElementById('btn-audio');
const interactHintEl = document.getElementById('interact-hint');
const minimapPanel = document.getElementById('minimap-panel');
const minimapCanvas = document.getElementById('minimap-canvas');
const affectionBar = document.getElementById('affection-bar');
const btnLove = document.getElementById('btn-love');
const btnHug = document.getElementById('btn-hug');
const btnFlower = document.getElementById('btn-flower');
const welcomeOverlay = document.getElementById('welcome-overlay');
const welcomeNameInput = document.getElementById('welcome-name-input');
const welcomeFlagGrid = document.getElementById('welcome-flag-grid');
const btnEnterCamp = document.getElementById('btn-enter-camp');
const uiCursorOverlay = document.getElementById('ui-cursor-overlay');

// Chat DOM Elements
const chatPanel = document.getElementById('chat-panel');
const chatHeader = document.getElementById('chat-header');
const tabPublicBtn = document.getElementById('tab-public');
const tabPrivateBtn = document.getElementById('tab-private');
const badgePublicUnreadEl = document.getElementById('badge-public-unread');
const badgePrivateUnreadEl = document.getElementById('badge-private-unread');
const privateBarEl = document.getElementById('private-bar');
const chatMessagesEl = document.getElementById('chat-messages');
const privateMessagesEl = document.getElementById('private-messages');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatSendBtn = document.getElementById('chat-send-btn');
const chatUnreadEl = document.getElementById('chat-unread');
const btnChatToggle = document.getElementById('btn-chat-toggle');
const chatEmotesEl = document.getElementById('chat-emotes');

// Viewport & DPR
let viewportW = window.innerWidth;
let viewportH = window.innerHeight;

function resizeCanvas() {
  // Cap DPR at 1.5 so high-DPI laptop screens stay crisp while cutting GPU fill-rate by ~44%!
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  viewportW = window.innerWidth;
  viewportH = window.innerHeight;
  canvas.width = Math.floor(viewportW * dpr);
  canvas.height = Math.floor(viewportH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Core Game State
let started = false;
let entities = createWorldEntities(saveData);
const botCampmates = createCampmates(18);
let chatCollapsed = false;
let chatMode = 'public';
let selectedDmPeerId = null;
const privateThreads = new Map();
const unreadPrivateByPeer = new Map();
let unreadPublicCount = 0;
let lastFlamingoSendAt = 0;
let lastSoccerSendAt = 0;
let lastXylophoneIdx = -1;
let pointerOverUI = false;
let pointerInsideWindow = false;
let wasOnTrampoline = false;
let trampolineStreak = 0;
let lastTrampolineAt = 0;
let lastMinimapRenderAt = 0;
let lastZoneLabel = '';
let lastOnlineText = '';
let lastOnlineCountStr = '';
// Migraine-free rock-steady Calm Camera by default!
let calmCameraMode = true;
let camSmoothVx = 0;
let camSmoothVy = 0;
let isRightDragging = false;
let isLeftDragPending = false;
let isLeftDragging = false;
let leftDragStartX = 0;
let leftDragStartY = 0;
let dragLastX = 0;
let dragLastY = 0;

const player = {
  x: 2045,
  y: 1485,
  vx: 0,
  vy: 0,
  screenX: viewportW / 2,
  screenY: viewportH / 2,
  name: saveData.name,
  flag: saveData.flag,
  inWater: false,
  wasInWater: false,
  sittingSeatId: null,
  jumpHeight: 0,
  spinAngle: 0,
  treat: null,
  treatTimer: 0,
  drinkId: null,
  drinkColor: null,
  drinkSpeedBoost: false,
  isWiggling: false,
  wiggleScore: 0,
  lastDirX: 0,
  rippleTimer: 0,
  trailTimer: 0,
  emote: null,
  emoteTimer: 0,
  chatText: '',
  chatPrivate: false,
  chatTimer: 0,
  scriptedAnim: null,
};

const camera = {
  x: player.x - viewportW / 2,
  y: player.y - viewportH / 2,
};

const keysHeld = new Set();
let hoverTarget = null;
let lastHintText = '';

function isTypingInInput() {
  const el = document.activeElement;
  return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'));
}

function isUIElement(el) {
  if (!el || !el.closest) return false;
  return Boolean(el.closest('#chat-panel, #hud, #minimap-panel, #affection-bar, #modal-overlay, #welcome-overlay'));
}

function syncCanvasCursorClass() {
  // Once inside Cursor Camp, the real OS cursor NEVER appears anywhere on the page!
  canvas.classList.toggle('playing', started);
  document.body.classList.toggle('camp-active', started);
  syncUiCursorOverlay();
}

function syncUiCursorOverlay(targetEl = null) {
  if (!uiCursorOverlay) return;
  const modalOpen = typeof ui !== 'undefined' && ui.isModalOpen();
  const showOverUI = started && pointerInsideWindow && (pointerOverUI || modalOpen);
  uiCursorOverlay.classList.toggle('hidden', !showOverUI);
  if (showOverUI) {
    uiCursorOverlay.style.transform = `translate3d(${player.screenX}px, ${player.screenY}px, 0)`;
    if (targetEl && targetEl.closest) {
      const clickable = Boolean(
        targetEl.closest('button, input, textarea, a, #minimap-canvas, .chat-header, .flag-btn, .cafe-drink-card')
      );
      uiCursorOverlay.classList.toggle('hover-clickable', clickable);
    }
  }
}

// Keep UI clicks isolated from camp canvas without flaky mouseenter/mouseleave race conditions
[chatPanel, hud, minimapPanel, affectionBar].forEach((panel) => {
  panel.addEventListener('mousedown', (e) => e.stopPropagation());
});

function refreshPointerOverUI() {
  if (typeof document.elementFromPoint !== 'function') return;
  const el = document.elementFromPoint(player.screenX, player.screenY);
  pointerOverUI = isUIElement(el);
  syncUiCursorOverlay(el);
}

// --- Chat Rendering Helpers ---

function formatTime(ts) {
  const d = new Date(ts || Date.now());
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getTotalPrivateUnread() {
  let sum = 0;
  for (const n of unreadPrivateByPeer.values()) sum += n;
  return sum;
}

function syncChatBadges() {
  const privUnread = getTotalPrivateUnread();
  const totalUnread = unreadPublicCount + privUnread;

  badgePublicUnreadEl.textContent = String(unreadPublicCount);
  badgePublicUnreadEl.classList.toggle('hidden', unreadPublicCount === 0);

  badgePrivateUnreadEl.textContent = String(privUnread);
  badgePrivateUnreadEl.classList.toggle('hidden', privUnread === 0);

  chatUnreadEl.textContent = String(totalUnread);
  chatUnreadEl.classList.toggle('hidden', !chatCollapsed || totalUnread === 0);
}

function updateChatInputAppearance() {
  if (chatMode === 'private') {
    const peer = multiplayer.getPeerList().find((p) => p.id === selectedDmPeerId);
    chatInput.placeholder = peer ? `Whisper to ${peer.name}...` : 'Select a live camper to whisper...';
    chatSendBtn.textContent = 'Whisper';
    chatSendBtn.classList.add('private-mode');
  } else {
    chatInput.placeholder = 'Press Enter to chat publicly...';
    chatSendBtn.textContent = 'Send';
    chatSendBtn.classList.remove('private-mode');
  }
}

function renderPrivateRecipientBar() {
  const peers = multiplayer.getPeerList();
  if (peers.length > 0 && (!selectedDmPeerId || !peers.some((p) => p.id === selectedDmPeerId))) {
    selectedDmPeerId = peers[0].id;
  } else if (peers.length === 0) {
    selectedDmPeerId = null;
  }

  privateBarEl.innerHTML = '';
  if (peers.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'dm-empty-bar';
    empty.textContent = 'No other live campers online yet';
    privateBarEl.appendChild(empty);
  } else {
    for (const p of peers) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `dm-chip ${p.id === selectedDmPeerId ? 'selected' : ''}`;
      const label = document.createElement('span');
      label.textContent = `${p.flag || '🇺🇸'} ${p.name || 'Camper'}`;
      chip.appendChild(label);

      const u = unreadPrivateByPeer.get(p.id) || 0;
      if (u > 0) {
        const badge = document.createElement('span');
        badge.className = 'dm-chip-badge';
        badge.textContent = String(u);
        chip.appendChild(badge);
      }

      chip.addEventListener('click', () => {
        selectedDmPeerId = p.id;
        unreadPrivateByPeer.delete(p.id);
        renderPrivateRecipientBar();
        renderPrivateThread();
        syncChatBadges();
        updateChatInputAppearance();
        chatInput.focus();
      });
      privateBarEl.appendChild(chip);
    }
  }

  updateChatInputAppearance();
  if (chatMode === 'private') {
    renderPrivateThread();
  }
}

function renderPrivateThread() {
  privateMessagesEl.innerHTML = '';
  const peers = multiplayer.getPeerList();
  const peer = peers.find((p) => p.id === selectedDmPeerId);

  if (!peer) {
    const info = document.createElement('div');
    info.className = 'dm-placeholder';
    info.textContent =
      '🔒 Private Whispers are 1-on-1 messages only you and the selected camper can see. Open another tab or invite a friend on your network to whisper!';
    privateMessagesEl.appendChild(info);
    return;
  }

  const msgs = privateThreads.get(peer.id) || [];
  if (msgs.length === 0) {
    const info = document.createElement('div');
    info.className = 'dm-placeholder';
    info.textContent = `🔒 Start a private conversation with ${peer.flag} ${peer.name}. Only the two of you can see these messages.`;
    privateMessagesEl.appendChild(info);
    return;
  }

  for (const pm of msgs) {
    const row = document.createElement('div');
    row.className = `chat-msg private ${pm.isSelf ? 'self' : ''}`;
    const author = document.createElement('span');
    author.className = 'chat-msg-author';
    author.textContent = pm.isSelf ? `🔒 You → ${peer.name}:` : `🔒 ${pm.senderFlag} ${pm.senderName}:`;
    const body = document.createElement('span');
    body.textContent = pm.text;
    const ts = document.createElement('span');
    ts.className = 'chat-msg-time';
    ts.textContent = formatTime(pm.ts);
    row.appendChild(author);
    row.appendChild(body);
    row.appendChild(ts);
    privateMessagesEl.appendChild(row);
  }
  privateMessagesEl.scrollTop = privateMessagesEl.scrollHeight;
}

function setChatMode(mode, focusPeerId = null) {
  chatMode = mode;
  tabPublicBtn.classList.toggle('active', mode === 'public');
  tabPrivateBtn.classList.toggle('active', mode === 'private');
  tabPublicBtn.setAttribute('aria-selected', String(mode === 'public'));
  tabPrivateBtn.setAttribute('aria-selected', String(mode === 'private'));

  chatMessagesEl.classList.toggle('hidden', mode !== 'public');
  privateMessagesEl.classList.toggle('hidden', mode !== 'private');
  privateBarEl.classList.toggle('hidden', mode !== 'private');

  if (focusPeerId) selectedDmPeerId = focusPeerId;

  if (mode === 'public') {
    unreadPublicCount = 0;
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  } else {
    renderPrivateRecipientBar();
    if (selectedDmPeerId) {
      unreadPrivateByPeer.delete(selectedDmPeerId);
      renderPrivateRecipientBar();
    }
    renderPrivateThread();
  }

  updateChatInputAppearance();
  syncChatBadges();
}

function openPrivateChatWith(peerId) {
  if (chatCollapsed) setChatCollapsed(false);
  setChatMode('private', peerId);
  chatInput.focus();
  syncCanvasCursorClass();
}

function appendChatMessage(msg, isSelf = false, playSound = true) {
  if (!msg || !msg.text) return;

  const row = document.createElement('div');
  if (msg.kind === 'system') {
    row.className = 'chat-msg system';
    row.textContent = msg.text;
  } else if (msg.kind === 'badge') {
    row.className = 'chat-msg badge';
    row.textContent = msg.text;
  } else {
    row.className = `chat-msg ${isSelf ? 'self' : ''}`;
    const author = document.createElement('span');
    author.className = `chat-msg-author ${!isSelf && msg.senderId ? 'clickable' : ''}`;
    author.textContent = `${msg.flag || '🇺🇸'} ${msg.name || 'Camper'}:`;
    if (!isSelf && msg.senderId) {
      author.title = `Click to whisper ${msg.name}`;
      author.addEventListener('click', () => openPrivateChatWith(msg.senderId));
    }
    const body = document.createElement('span');
    body.textContent = msg.text;
    const ts = document.createElement('span');
    ts.className = 'chat-msg-time';
    ts.textContent = formatTime(msg.ts);
    row.appendChild(author);
    row.appendChild(body);
    row.appendChild(ts);

    if (isSelf) {
      player.chatText = msg.text;
      player.chatPrivate = false;
      player.chatTimer = 6.5;
    }
    if (playSound) audio.playChatPop(isSelf);
  }

  chatMessagesEl.appendChild(row);
  while (chatMessagesEl.children.length > 60) {
    chatMessagesEl.firstChild.remove();
  }
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;

  if (!isSelf && msg.kind === 'chat' && (chatCollapsed || chatMode !== 'public')) {
    unreadPublicCount += 1;
    syncChatBadges();
  }
}

function handlePrivateMessage(pm, isSelf) {
  const peerId = isSelf ? pm.toId : pm.senderId;
  if (!peerId) return;

  if (!privateThreads.has(peerId)) privateThreads.set(peerId, []);
  const thread = privateThreads.get(peerId);
  thread.push({ ...pm, isSelf });
  if (thread.length > 60) thread.shift();

  audio.playPrivateChatPop();

  if (isSelf) {
    player.chatText = pm.text;
    player.chatPrivate = true;
    player.chatTimer = 6.5;
  }

  const activelyViewingThread = !chatCollapsed && chatMode === 'private' && selectedDmPeerId === peerId;
  if (activelyViewingThread) {
    renderPrivateThread();
  } else if (!isSelf) {
    unreadPrivateByPeer.set(peerId, (unreadPrivateByPeer.get(peerId) || 0) + 1);
    if (!selectedDmPeerId) selectedDmPeerId = peerId;
    renderPrivateRecipientBar();
    syncChatBadges();
    ui.showToast({
      icon: '🔒',
      title: `Whisper from ${pm.senderFlag} ${pm.senderName}`,
      subtitle: pm.text.length > 52 ? `${pm.text.slice(0, 52)}...` : pm.text,
      accent: '#7c3aed',
    });
  } else {
    renderPrivateThread();
  }
}

function setChatCollapsed(collapsed) {
  chatCollapsed = collapsed;
  chatPanel.classList.toggle('collapsed', collapsed);
  btnChatToggle.textContent = collapsed ? '+' : '−';
  if (!collapsed) {
    if (chatMode === 'public') {
      unreadPublicCount = 0;
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    } else if (selectedDmPeerId) {
      unreadPrivateByPeer.delete(selectedDmPeerId);
      renderPrivateRecipientBar();
      renderPrivateThread();
    }
    syncChatBadges();
  }
}

chatHeader.addEventListener('click', () => setChatCollapsed(!chatCollapsed));
tabPublicBtn.addEventListener('click', () => {
  audio.playPop();
  setChatMode('public');
});
tabPrivateBtn.addEventListener('click', () => {
  audio.playPop();
  setChatMode('private');
});
chatInput.addEventListener('focus', () => {
  keysHeld.clear();
  syncCanvasCursorClass();
});
chatInput.addEventListener('blur', () => syncCanvasCursorClass());

// --- Fun Attraction & Affection Helpers ---

function awardBonusShell(reason) {
  saveData.bonusShells = (saveData.bonusShells || 0) + 1;
  persistSave();
  updateHudCounts();
  spawnFloatingText(entities, player.x, player.y - 38, `+1 Bonus 🐚 (${reason})`, '#b45309');
}

function triggerXylophoneKey(idx, broadcast = true) {
  const k = XYLOPHONE_KEYS[idx];
  if (!k) return;
  entities.xylophoneGlow[idx] = 1;
  audio.playXylophone(k.freq);
  spawnFloatingText(entities, k.x + k.w / 2, k.y - 10, `🎵 ${k.note.replace('2', '')}`, k.color);
  spawnParticles(entities, k.x + k.w / 2, k.y + k.h / 2, 7, {
    colors: [k.color, '#ffffff', '#fef08a'],
    speedMin: 35,
    speedMax: 110,
    sizeMin: 3,
    sizeMax: 5.5,
  });
  if (broadcast) multiplayer.sendFunEvent('xylophone', { index: idx });
}

function triggerBongoDrum(idx, broadcast = true) {
  const b = BONGO_DRUMS[idx];
  if (!b) return;
  entities.bongoBounce[idx] = 1;
  audio.playBongo(b.pitch);
  spawnRipple(entities, b.x, b.y, '#fbbf24', 44, 3);
  spawnFloatingText(entities, b.x, b.y - 20, ['Boom!', 'Bap!', 'Taka!'][idx] || 'Boom!', '#92400e');
  if (broadcast) multiplayer.sendFunEvent('bongo', { index: idx });
}

function triggerFirework(broadcast = true) {
  const f = STRUCTURES.fireworks;
  audio.playFirework();
  launchFirework(entities, f.x + (Math.random() - 0.5) * 18, f.y - 18);
  if (broadcast) multiplayer.sendFunEvent('firework', { x: f.x, y: f.y });
}

function triggerDuckQuack(idx, broadcast = true) {
  const d = entities.ducks[idx];
  if (!d) return;
  d.quackTimer = 0.65;
  audio.playQuack();
  spawnRipple(entities, d.x, d.y, '#fde047', 40, 2.5);
  spawnFloatingText(entities, d.x, d.y - 22, 'QUACK! 🦆', '#b45309');
  if (broadcast) multiplayer.sendFunEvent('duck', { index: idx });
}

function triggerFountainWish(broadcast = true) {
  const f = STRUCTURES.fountain;
  entities.fountainWishTimer = 2.4;
  audio.playFountainWish();
  spawnRipple(entities, f.x, f.y, '#fde047', f.r + 36, 3.5);
  spawnParticles(entities, f.x, f.y - 6, 22, {
    colors: ['#fde047', '#7dd3fc', '#ffffff', '#f9a8d4'],
    speedMin: 45,
    speedMax: 155,
    sizeMin: 3,
    sizeMax: 6.5,
    shape: 'star',
  });
  spawnFloatingText(entities, f.x, f.y - f.r - 8, pickRandomWish(), '#0369a1');
  if (broadcast) multiplayer.sendFunEvent('fountain', { x: f.x, y: f.y });
}

function showerPetWithLove(pet, amount = 1) {
  pet.happyTimer = 2.8;
  pet.loveCount = (pet.loveCount || 0) + amount;

  if (pet.loveCount >= 3 || pet.followTimer > 0) {
    const alreadyFollowing = pet.followTimer > 0;
    pet.followTimer = 30.0;
    pet.sleeping = false;
    audio.playAffection();
    spawnParticles(entities, pet.x, pet.y - 10, 14, {
      speedMin: 35,
      speedMax: 115,
      lifeMin: 0.85,
      lifeMax: 1.4,
      shape: 'heart',
    });
    spawnFloatingText(
      entities,
      pet.x,
      pet.y - 28,
      alreadyFollowing ? `💖 ${pet.name} stays with you! (30s)` : `💖 ${pet.name} loves you! Following for 30s!`,
      '#be185d'
    );
    if (!alreadyFollowing) {
      ui.showToast({
        icon: pet.kind === 'dog' ? '🐶' : '🐱',
        title: `${pet.name} Adores You!`,
        subtitle: `${pet.name} will happily follow you around camp for 30 seconds!`,
        accent: '#ec4899',
      });
    }
  } else {
    spawnFloatingText(
      entities,
      pet.x,
      pet.y - 24,
      pet.kind === 'dog'
        ? `Woof! (${pet.loveCount}/3 ❤️)`
        : `Purrr~ ${pet.name} (${pet.loveCount}/3 ❤️)`,
      '#c2410c'
    );
  }
}

function triggerAffection(kind, x, y, broadcast = true) {
  audio.playAffection();
  if (broadcast) {
    // Showering love/hugs/flowers near a kitty or puppy also wins their heart!
    for (const pet of entities.cats) {
      if (Math.hypot(pet.x - x, pet.y - y) < 220) {
        showerPetWithLove(pet, 2);
      }
    }
  }
  if (kind === 'love') {
    spawnParticles(entities, x, y - 6, 12, {
      speedMin: 40,
      speedMax: 135,
      lifeMin: 0.9,
      lifeMax: 1.5,
      shape: 'heart',
    });
    spawnRipple(entities, x, y, '#f472b6', 85, 3.5);
    if (broadcast) {
      player.emote = '💖';
      player.emoteTimer = 2.6;
      spawnFloatingText(entities, x, y - 24, 'Sending Love! 💖', '#be185d');
      triggerBotAffectionNear(botCampmates, x, y, 290);
      multiplayer.sendFunEvent('love', { x: Math.round(x), y: Math.round(y) });
    }
  } else if (kind === 'hug') {
    spawnParticles(entities, x, y, 16, {
      speedMin: 50,
      speedMax: 155,
      lifeMin: 0.9,
      lifeMax: 1.5,
      shape: 'heart',
    });
    spawnRipple(entities, x, y, '#fb7185', 110, 4);
    if (broadcast) {
      player.emote = '🤗';
      player.emoteTimer = 2.8;
      // Check nearest live camper or bot!
      const nearestPeer = multiplayer
        .getPeerList()
        .find((p) => Math.hypot(p.x - x, p.y - y) < 220);
      const botsHugged = triggerBotAffectionNear(botCampmates, x, y, 260);
      const text = nearestPeer
        ? `🤗 Warm hug for ${nearestPeer.name}!`
        : botsHugged > 0
        ? '🤗 Group Camp Hug!'
        : '🤗 Big Camp Hug!';
      spawnFloatingText(entities, x, y - 26, text, '#e11d48');
      multiplayer.sendFunEvent('hug', { x: Math.round(x), y: Math.round(y) });
    }
  } else if (kind === 'flower') {
    spawnParticles(entities, x, y - 6, 12, {
      speedMin: 45,
      speedMax: 140,
      lifeMin: 0.9,
      lifeMax: 1.5,
      shape: 'flower',
    });
    spawnRipple(entities, x, y, '#c084fc', 85, 3);
    if (broadcast) {
      player.emote = '💐';
      player.emoteTimer = 2.6;
      spawnFloatingText(entities, x, y - 24, 'Fresh Camp Bouquet! 💐', '#7e22ce');
      triggerBotAffectionNear(botCampmates, x, y, 260);
      multiplayer.sendFunEvent('flower', { x: Math.round(x), y: Math.round(y) });
    }
  }
}

// --- Multiplayer Client ---

const multiplayer = new CampMultiplayerClient({
  onConnectionChange: (isOnline) => {
    netDotEl.classList.toggle('offline', !isOnline);
    if (isOnline && started) {
      ui.showToast({ icon: '🌐', title: 'Connected to Camp Live', subtitle: 'Real-time multiplayer & chat active!' });
    }
  },
  onChatHistory: (history) => {
    chatMessagesEl.innerHTML = '';
    for (const msg of history) appendChatMessage(msg, false, false);
  },
  onWorldSnapshot: (world) => {
    if (world.soccer) {
      entities.soccer.x = world.soccer.x;
      entities.soccer.y = world.soccer.y;
      entities.soccer.vx = world.soccer.vx;
      entities.soccer.vy = world.soccer.vy;
      entities.soccer.scoreLeft = world.soccer.scoreLeft;
      entities.soccer.scoreRight = world.soccer.scoreRight;
    }
    if (world.flamingo) {
      entities.flamingo.x = world.flamingo.x;
      entities.flamingo.y = world.flamingo.y;
    }
  },
  onChatMessage: (msg, isSelf) => appendChatMessage(msg, isSelf, true),
  onPrivateMessage: (pm, isSelf) => handlePrivateMessage(pm, isSelf),
  onPrivateError: (errText) => ui.showToast({ icon: '🔒', title: 'Private Chat', subtitle: errText, accent: '#7c3aed' }),
  onPlayersChange: () => renderPrivateRecipientBar(),
  onLocalEmote: (emote) => {
    player.emote = emote;
    player.emoteTimer = 2.8;
    audio.playWiggleChirp();
  },
  onRemoteRipple: (x, y) => spawnRipple(entities, x, y, 'rgba(125, 211, 252, 0.72)', 32, 2.2),
  onRemoteGong: () => {
    audio.playGong();
    entities.gong.shake = 1.0;
    spawnRipple(entities, STRUCTURES.gong.x, STRUCTURES.gong.y, '#facc15', 220, 4);
  },
  onRemoteFunEvent: (ev) => {
    if (ev.kind === 'xylophone') triggerXylophoneKey(ev.index, false);
    else if (ev.kind === 'bongo') triggerBongoDrum(ev.index, false);
    else if (ev.kind === 'firework') triggerFirework(false);
    else if (ev.kind === 'duck') triggerDuckQuack(ev.index, false);
    else if (ev.kind === 'fountain') triggerFountainWish(false);
    else if (ev.kind === 'love' || ev.kind === 'hug' || ev.kind === 'flower') {
      triggerAffection(ev.kind, ev.x, ev.y, false);
    }
  },
  onRemoteSoccer: (s) => {
    entities.soccer.x = s.x;
    entities.soccer.y = s.y;
    entities.soccer.vx = s.vx;
    entities.soccer.vy = s.vy;
    entities.soccer.scoreLeft = s.scoreLeft;
    entities.soccer.scoreRight = s.scoreRight;
    if (s.scored) {
      audio.playGoalCheer();
      spawnParticles(entities, s.gx || s.x, s.gy || s.y, 26, {
        colors: ['#ffd166', '#ff6b6b', '#4ecdc4', '#ffffff'],
        speedMin: 80,
        speedMax: 220,
        shape: 'star',
      });
      spawnFloatingText(entities, s.gx || s.x, (s.gy || s.y) - 20, 'GOOOAL!! ⚽🎉', '#15803d');
    }
  },
  onRemoteFlamingo: (fl) => {
    if (!entities.flamingo.riddenByPlayer) {
      entities.flamingo.x = fl.x;
      entities.flamingo.y = fl.y;
    }
  },
  onRemoteCelebration: (x, y) => {
    spawnParticles(entities, x, y, 22, {
      colors: ['#ffd166', '#ff6b6b', '#4ecdc4', '#a78bfa'],
      speedMin: 60,
      speedMax: 180,
      shape: 'star',
    });
  },
});

// UI Controller
const ui = createUIController({
  getSaveData: () => saveData,
  onModalToggle: (isOpen) => {
    if (!isOpen) refreshPointerOverUI();
    else pointerOverUI = true;
    syncCanvasCursorClass();
  },
  onOrderDrink: (drinkId) => {
    const drink = CAFE_DRINKS.find((d) => d.id === drinkId);
    if (!drink) return;
    player.drinkId = drink.id;
    player.drinkColor = drink.color;
    player.drinkSpeedBoost = Boolean(drink.speedBoost);
    player.treat = drink.icon;
    player.treatTimer = 45;
    audio.playDrinkSlurp();
    spawnParticles(entities, player.x, player.y, 16, {
      colors: [drink.color, '#ffffff', '#fef08a'],
      speedMin: 40,
      speedMax: 130,
      shape: 'star',
    });
    spawnFloatingText(entities, player.x, player.y - 24, drink.toast, '#1b4332');
    ui.showToast({ icon: drink.icon, title: `Ordered ${drink.name}!`, subtitle: drink.description, accent: drink.color });
  },
  onUpdateProfile: (name, flag) => {
    saveData.name = name;
    saveData.flag = flag;
    player.name = name;
    player.flag = flag;
    persistSave();
    updateHudCounts();
    multiplayer.updateProfile({ name: saveData.name, flag: saveData.flag, cosmetics: saveData.equippedCosmetics });
  },
  onBuyCosmetic: (itemId) => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item || saveData.ownedCosmetics.includes(itemId)) return;
    const avail = saveData.collectedShells.length + (saveData.bonusShells || 0) - saveData.spentShells;
    if (avail < item.cost) return;
    saveData.spentShells += item.cost;
    saveData.ownedCosmetics.push(itemId);
    equipCosmeticCleanly(item);
    persistSave();
    updateHudCounts();
    audio.playShopBuy();
    multiplayer.updateProfile({ name: saveData.name, flag: saveData.flag, cosmetics: saveData.equippedCosmetics });
    ui.showToast({ icon: item.icon, title: `Bought ${item.name}!`, subtitle: 'Equipped right onto your cursor.' });
  },
  onToggleCosmetic: (itemId) => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item || !saveData.ownedCosmetics.includes(itemId)) return;
    const idx = saveData.equippedCosmetics.indexOf(itemId);
    if (idx >= 0) {
      saveData.equippedCosmetics.splice(idx, 1);
    } else {
      equipCosmeticCleanly(item);
    }
    persistSave();
    audio.playPop();
    multiplayer.updateProfile({ name: saveData.name, flag: saveData.flag, cosmetics: saveData.equippedCosmetics });
  },
  onResetSave: () => {
    saveData = {
      name: saveData.name,
      flag: saveData.flag,
      badges: [],
      collectedShells: [],
      bonusShells: 0,
      ownedCosmetics: [],
      equippedCosmetics: [],
      spentShells: 0,
      botsEnabled: saveData.botsEnabled,
    };
    persistSave();
    entities = createWorldEntities(saveData);
    updateHudCounts();
    multiplayer.updateProfile({ name: saveData.name, flag: saveData.flag, cosmetics: [] });
    ui.showToast({ icon: '⛺', title: 'Camp Progress Reset', subtitle: 'Fresh summer camp adventure!' });
  },
});

function equipCosmeticCleanly(item) {
  // Replace existing hat or face item so items never awkwardly stack on top of each other
  if (item.category === 'hat' || item.category === 'face') {
    saveData.equippedCosmetics = saveData.equippedCosmetics.filter((id) => {
      const other = SHOP_ITEMS.find((i) => i.id === id);
      return !other || other.category !== item.category;
    });
  }
  if (!saveData.equippedCosmetics.includes(item.id)) {
    saveData.equippedCosmetics.push(item.id);
  }
}

function updateHudCounts() {
  const avail = saveData.collectedShells.length + (saveData.bonusShells || 0) - saveData.spentShells;
  shellCountEl.textContent = `${saveData.collectedShells.length}/25 (${avail} avail)`;
  badgeCountEl.textContent = `${saveData.badges.length}/9`;
  btnFlagEl.textContent = saveData.flag;
  btnNameEl.textContent = saveData.name;
  botsLabelEl.textContent = saveData.botsEnabled ? 'Bots: On' : 'Bots: Off';
}

function unlockBadge(badgeId) {
  if (saveData.badges.includes(badgeId)) return;
  const badge = BADGES.find((b) => b.id === badgeId);
  if (!badge) return;
  saveData.badges.push(badgeId);
  persistSave();
  updateHudCounts();
  audio.playBadgeUnlock();
  multiplayer.sendBadgeUnlock(badge);
  spawnParticles(entities, player.x, player.y, 26, {
    colors: ['#ffd166', '#ff6b6b', '#4ecdc4', '#a78bfa', '#52b788'],
    speedMin: 70,
    speedMax: 210,
    sizeMin: 4,
    sizeMax: 8,
    shape: 'star',
  });
  ui.showToast({
    icon: badge.icon,
    title: `Badge Earned: ${badge.name}`,
    subtitle: `${saveData.badges.length}/9 Camp Badges collected!`,
    accent: badge.color,
  });

  if (saveData.badges.length === BADGES.length) {
    setTimeout(() => {
      ui.showToast({
        icon: '🏆',
        title: 'Master Camper!',
        subtitle: 'You earned all 9 Cursor Camp badges!',
        accent: '#f59e0b',
      });
    }, 1800);
  }
}

// Welcome Name & Flag Picker
welcomeNameInput.value = saveData.name;
FLAGS.forEach((f) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `flag-btn ${f.emoji === saveData.flag ? 'selected' : ''}`;
  b.textContent = f.emoji;
  b.title = f.name;
  b.addEventListener('click', () => {
    saveData.flag = f.emoji;
    player.flag = f.emoji;
    welcomeFlagGrid.querySelectorAll('.flag-btn').forEach((el) => el.classList.remove('selected'));
    b.classList.add('selected');
    persistSave();
    updateHudCounts();
  });
  welcomeFlagGrid.appendChild(b);
});

updateHudCounts();

function enterCamp() {
  const chosenName = welcomeNameInput.value.trim().slice(0, 20) || saveData.name;
  saveData.name = chosenName;
  player.name = chosenName;
  persistSave();
  updateHudCounts();

  audio.init();
  audio.playPop();
  started = true;
  pointerOverUI = false;
  pointerInsideWindow = true;
  welcomeOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  chatPanel.classList.remove('hidden');
  affectionBar.classList.remove('hidden');
  // Minimap starts closed cleanly — opens/closes on demand via HUD Map button or 'M'!
  minimapPanel.classList.add('hidden');
  camera.x = player.x - viewportW / 2;
  camera.y = player.y - viewportH / 2;
  syncCanvasCursorClass();

  multiplayer.join({
    name: player.name,
    flag: player.flag,
    x: Math.round(player.x),
    y: Math.round(player.y),
    cosmetics: saveData.equippedCosmetics,
  });
}

btnEnterCamp.addEventListener('click', enterCamp);
welcomeNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') enterCamp();
});

function sendCurrentChatText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return false;
  audio.init();

  if (chatMode === 'private') {
    const targetPeer = multiplayer.getPeerList().find((p) => p.id === selectedDmPeerId);
    if (!targetPeer) {
      ui.showToast({
        icon: '🔒',
        title: 'No Camper Selected',
        subtitle: 'Open another tab or invite a friend on LAN to start a private chat.',
        accent: '#7c3aed',
      });
      return false;
    }
    multiplayer.sendPrivateChat(
      targetPeer.id,
      text,
      { name: player.name, flag: player.flag },
      { name: targetPeer.name, flag: targetPeer.flag }
    );
  } else {
    multiplayer.sendChat(text, { name: player.name, flag: player.flag });
  }
  return true;
}

// Chat Form & Working Emoji Picker (click inserts into chat input; double-click quick-sends!)
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!chatInput.value.trim()) {
    chatInput.blur();
    return;
  }
  if (sendCurrentChatText(chatInput.value)) {
    chatInput.value = '';
    chatInput.blur();
  }
});

chatEmotesEl.querySelectorAll('[data-emote]').forEach((btn) => {
  // Keep focus inside chat input when clicking an emoji button!
  btn.addEventListener('mousedown', (e) => {
    e.preventDefault();
  });

  btn.addEventListener('click', (e) => {
    audio.init();
    const emoji = btn.dataset.emote || '';
    if (!emoji) return;

    // Shift+Click sends immediately into Public or Private chat!
    if (e.shiftKey) {
      sendCurrentChatText(emoji);
      multiplayer.sendEmote(emoji);
      return;
    }

    // Insert emoji directly at caret position in the chat box so you can use it in Public OR Private chat!
    const start = typeof chatInput.selectionStart === 'number' ? chatInput.selectionStart : chatInput.value.length;
    const end = typeof chatInput.selectionEnd === 'number' ? chatInput.selectionEnd : chatInput.value.length;
    const nextVal = (chatInput.value.slice(0, start) + emoji + chatInput.value.slice(end)).slice(0, 140);
    chatInput.value = nextVal;
    chatInput.focus();
    const caret = Math.min(nextVal.length, start + emoji.length);
    if (typeof chatInput.setSelectionRange === 'function') {
      chatInput.setSelectionRange(caret, caret);
    }
    audio.playPop();
  });

  btn.addEventListener('dblclick', () => {
    audio.init();
    const emoji = btn.dataset.emote || '';
    if (!emoji) return;
    // Remove the duplicate emojis just inserted by the 2 clicks if input only contains them, then quick-send!
    if (chatInput.value === emoji + emoji) chatInput.value = '';
    sendCurrentChatText(emoji);
    multiplayer.sendEmote(emoji);
  });
});

// Affection Quick Buttons
btnLove.addEventListener('click', () => {
  audio.init();
  triggerAffection('love', player.x, player.y, true);
});
btnHug.addEventListener('click', () => {
  audio.init();
  triggerAffection('hug', player.x, player.y, true);
});
btnFlower.addEventListener('click', () => {
  audio.init();
  triggerAffection('flower', player.x, player.y, true);
});

// HUD Buttons
btnBadges.addEventListener('click', () => {
  audio.playPop();
  ui.openBadgeBook(saveData);
});
btnShop.addEventListener('click', () => {
  audio.playPop();
  ui.openShop(saveData);
});
btnShells.addEventListener('click', () => {
  audio.playPop();
  const remaining = 25 - saveData.collectedShells.length;
  ui.showToast({
    icon: '🐚',
    title: `${saveData.collectedShells.length} of 25 Camp Shells Found`,
    subtitle:
      remaining > 0
        ? `${remaining} left to find — plus earn bonus shells from Basketball, Golf, Balloons & Fishing!`
        : 'You found all 25 seashells! Visit the Boutique Shop!',
    accent: '#e9c46a',
  });
});
btnBots.addEventListener('click', () => {
  audio.playPop();
  saveData.botsEnabled = !saveData.botsEnabled;
  persistSave();
  updateHudCounts();
});
btnProfile.addEventListener('click', () => {
  audio.playPop();
  ui.openProfileEditor(saveData.name, saveData.flag);
});

function toggleMinimap() {
  audio.playPop();
  minimapPanel.classList.toggle('hidden');
}
btnMap.addEventListener('click', toggleMinimap);
btnCam?.addEventListener('click', () => {
  audio.playPop();
  calmCameraMode = !calmCameraMode;
  if (camLabelEl) camLabelEl.textContent = calmCameraMode ? 'Calm Cam' : 'Follow Cam';
  ui.showToast({
    icon: '🎥',
    title: calmCameraMode ? 'Calm Camera On' : 'Follow Camera On',
    subtitle: calmCameraMode
      ? 'Screen stays rock-steady! Glide edges, WASD (+Shift turbo), scroll wheel, right-drag, or Map to explore fast.'
      : 'Camera smoothly tracks your cursor as you explore.',
  });
});
btnMinimapClose.addEventListener('click', () => {
  audio.playPop();
  minimapPanel.classList.add('hidden');
  refreshPointerOverUI();
});

btnAudio.addEventListener('click', () => {
  audio.init();
  const muted = audio.toggleMute();
  btnAudio.textContent = muted ? '🔇' : '🔊';
});

// Minimap click-to-teleport!
minimapCanvas.addEventListener('click', (e) => {
  const rect = minimapCanvas.getBoundingClientRect();
  const nx = (e.clientX - rect.left) / rect.width;
  const ny = (e.clientY - rect.top) / rect.height;
  const tx = Math.max(60, Math.min(WORLD_WIDTH - 60, nx * WORLD_WIDTH));
  const ty = Math.max(60, Math.min(WORLD_HEIGHT - 60, ny * WORLD_HEIGHT));
  player.x = tx;
  player.y = ty;
  player.sittingSeatId = null;
  player.scriptedAnim = null;
  player.jumpHeight = 0;
  player.spinAngle = 0;
  entities.flamingo.riddenByPlayer = false;
  entities.ferrisWheel.riddenGondola = -1;
  entities.carousel.riddenHorse = -1;
  entities.marshmallow.active = false;
  camSmoothVx = 0;
  camSmoothVy = 0;
  camera.x = tx - viewportW / 2;
  camera.y = ty - viewportH / 2;
  audio.playPop();
  spawnRipple(entities, tx, ty, '#fef08a', 48, 3);
  multiplayer.sendRipple(tx, ty);
});

// Input Tracking — ALWAYS 1 single Camp Cursor (real OS cursor stays hidden everywhere in-game!)
window.addEventListener('mousemove', (e) => {
  pointerInsideWindow = true;
  const overUI = isUIElement(e.target);
  const wasOverUI = pointerOverUI;
  pointerOverUI = overUI;

  player.screenX = e.clientX;
  player.screenY = e.clientY;
  syncUiCursorOverlay(e.target);

  // Strictly freeze canvas camp cursor while hovering UI/Modals (floating UI Camp Cursor takes over seamlessly!)
  if (overUI || ui.isModalOpen()) return;

  // Seamless 1-cursor illusion: when re-entering canvas from UI, snap camp cursor to the exact pixel OS cursor left!
  if (wasOverUI && !player.scriptedAnim && !player.sittingSeatId && entities.ferrisWheel.riddenGondola < 0 && entities.carousel.riddenHorse < 0) {
    player.x = Math.max(24, Math.min(WORLD_WIDTH - 24, camera.x + player.screenX));
    player.y = Math.max(24, Math.min(WORLD_HEIGHT - 24, camera.y + player.screenY));
  }

  // Smooth Left-Click-Drag (on empty ground) or Right-Click-Drag map panning!
  if (isLeftDragPending && !isLeftDragging) {
    if (Math.hypot(e.clientX - leftDragStartX, e.clientY - leftDragStartY) > 7) {
      isLeftDragging = true;
    }
  }
  if (isRightDragging || isLeftDragging) {
    const ddx = e.clientX - dragLastX;
    const ddy = e.clientY - dragLastY;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    camera.x = Math.max(-viewportW * 0.22, Math.min(WORLD_WIDTH - viewportW * 0.78, camera.x - ddx));
    camera.y = Math.max(-viewportH * 0.22, Math.min(WORLD_HEIGHT - viewportH * 0.78, camera.y - ddy));
    player.x = Math.max(24, Math.min(WORLD_WIDTH - 24, camera.x + player.screenX));
    player.y = Math.max(24, Math.min(WORLD_HEIGHT - 24, camera.y + player.screenY));
    return;
  }

  const dx = e.movementX || 0;
  if (Math.abs(dx) > 6) {
    const dir = Math.sign(dx);
    if (player.lastDirX !== 0 && dir !== player.lastDirX) {
      player.wiggleScore = Math.min(10, player.wiggleScore + 2.2);
    }
    player.lastDirX = dir;
  }

  if (player.sittingSeatId) {
    const worldMouseX = camera.x + player.screenX;
    const worldMouseY = camera.y + player.screenY;
    if (Math.hypot(worldMouseX - player.x, worldMouseY - player.y) > 54) {
      player.sittingSeatId = null;
    }
  }
});

document.addEventListener('mouseleave', () => {
  pointerInsideWindow = false;
  isRightDragging = false;
  isLeftDragPending = false;
  isLeftDragging = false;
  syncUiCursorOverlay();
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!started || ui.isModalOpen() || pointerOverUI) return;
    e.preventDefault();
    const dx = e.shiftKey && Math.abs(e.deltaX) < 1 ? e.deltaY : e.deltaX;
    const dy = e.shiftKey && Math.abs(e.deltaX) < 1 ? 0 : e.deltaY;
    const minCamX = -viewportW * 0.22;
    const maxCamX = WORLD_WIDTH - viewportW * 0.78;
    const minCamY = -viewportH * 0.22;
    const maxCamY = WORLD_HEIGHT - viewportH * 0.78;
    camera.x = Math.max(minCamX, Math.min(maxCamX, camera.x + dx * 1.15));
    camera.y = Math.max(minCamY, Math.min(maxCamY, camera.y + dy * 1.15));
  },
  { passive: false }
);
window.addEventListener('mouseup', (e) => {
  if (e.button === 2) isRightDragging = false;
  if (e.button === 0) {
    if (isLeftDragPending && !isLeftDragging && started && !ui.isModalOpen() && !pointerOverUI && !player.scriptedAnim) {
      // Short click on empty ground -> cute ripple + pop!
      audio.playPop();
      spawnRipple(entities, player.x, player.y, 'rgba(255,255,255,0.7)', 30, 2.2);
      multiplayer.sendRipple(player.x, player.y);
    }
    isLeftDragPending = false;
    isLeftDragging = false;
  }
});

window.addEventListener('keydown', (e) => {
  if (!started || ui.isModalOpen()) return;

  if (e.key === 'Enter' && !isTypingInInput()) {
    e.preventDefault();
    if (chatCollapsed) setChatCollapsed(false);
    chatInput.focus();
    keysHeld.clear();
    return;
  }

  if (e.key === 'Escape' && document.activeElement === chatInput) {
    chatInput.blur();
    return;
  }

  if (isTypingInInput()) return;

  const k = e.key.toLowerCase();
  if (k === 'm') {
    toggleMinimap();
    return;
  }
  if (k === 'h') {
    audio.init();
    triggerAffection('love', player.x, player.y, true);
    return;
  }
  if (k === 'g') {
    audio.init();
    triggerAffection('hug', player.x, player.y, true);
    return;
  }
  if (k === 'f') {
    audio.init();
    triggerAffection('flower', player.x, player.y, true);
    return;
  }

  keysHeld.add(k);
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    if (player.sittingSeatId) player.sittingSeatId = null;
    if (entities.ferrisWheel.riddenGondola >= 0) entities.ferrisWheel.riddenGondola = -1;
    if (entities.carousel.riddenHorse >= 0) entities.carousel.riddenHorse = -1;
  }
});

window.addEventListener('keyup', (e) => {
  keysHeld.delete(e.key.toLowerCase());
});

// Hit-testing interactive world targets
function detectHoverTarget(wx, wy) {
  for (const s of entities.seashells) {
    if (!s.collected && Math.hypot(wx - s.x, wy - s.y) < 30) {
      return { type: 'shell', id: s.id, item: s, hint: 'Click to collect Seashell 🐚' };
    }
  }
  for (const c of entities.cats) {
    if (Math.hypot(wx - c.x, wy - c.y) < 34) {
      return {
        type: 'cat',
        id: c.id,
        item: c,
        hint: c.kind === 'dog' ? `Click to pet ${c.name} the Puppy! 🐶` : `Click to pet ${c.name} 🐱`,
      };
    }
  }
  for (let i = 0; i < entities.ducks.length; i++) {
    const d = entities.ducks[i];
    if (Math.hypot(wx - d.x, wy - d.y) < 28) {
      return { type: 'duck', id: d.id, index: i, hint: 'Click to squeeze Rubber Duck! 🦆' };
    }
  }
  for (let i = 0; i < entities.balloons.length; i++) {
    const bal = entities.balloons[i];
    if (!bal.popped && Math.hypot(wx - bal.x, wy - bal.y) < 22) {
      return { type: 'balloon', index: i, hint: 'Click to POP Balloon! 🎈' };
    }
  }
  const tr = STRUCTURES.treasureSpot;
  if (!entities.treasure.opened && Math.hypot(wx - tr.x, wy - tr.y) < tr.r + 8) {
    return { type: 'treasure', hint: `Click to dig the mysterious X (${entities.treasure.digs}/3) ⛏️` };
  }
  const db = STRUCTURES.divingBoard;
  if (wx >= db.x - 18 && wx <= db.x + db.w + 18 && wy >= db.y - 20 && wy <= db.y + db.h + 20) {
    return { type: 'divingBoard', hint: 'Click to do a Cannonball! 💦' };
  }
  // All 3 Curvy Slides!
  for (const slide of SLIDES) {
    const top = slide.points[0];
    if (Math.hypot(wx - top.x, wy - top.y) < 58) {
      return { type: 'slide', id: slide.id, slide, hint: `Click to ride the ${slide.name}! 🛝` };
    }
  }
  const fnt = STRUCTURES.fountain;
  if (Math.hypot(wx - fnt.x, wy - fnt.y) < fnt.r + 14) {
    return { type: 'fountain', hint: 'Click to toss a coin in the Wishing Fountain! 🪙⛲' };
  }
  const tramp = STRUCTURES.trampoline;
  if (Math.hypot(wx - tramp.x, wy - tramp.y) < tramp.r + 6) {
    return { type: 'trampoline', hint: 'Click to BOUNCE on the Super Trampoline! 🤸' };
  }
  // All 4 Camp Ziplines!
  for (const zip of ZIPLINES) {
    if (Math.hypot(wx - zip.startX, wy - zip.startY) < zip.r + 12) {
      return { type: 'zipline', id: zip.id, zipline: zip, hint: `Click to ride the ${zip.name}! ⚡` };
    }
  }
  // Floating Soap Bubbles (click to POP!)
  for (let i = entities.bubbles.length - 1; i >= 0; i--) {
    const bub = entities.bubbles[i];
    if (Math.hypot(wx - bub.x, wy - bub.y) < bub.r + 10) {
      return { type: 'bubble', id: bub.id, index: i, hint: 'Click to POP Soap Bubble! 🫧' };
    }
  }
  const bm = STRUCTURES.bubbleMachine;
  if (Math.hypot(wx - bm.x, wy - bm.y) < bm.r + 10) {
    return { type: 'bubbleMachine', hint: 'Click to blast Giant Soap Bubbles! 🫧' };
  }
  const sc = STRUCTURES.sandcastle;
  if (Math.hypot(wx - sc.x, wy - sc.y) < sc.r + 12) {
    return {
      type: 'sandcastle',
      hint: entities.sandcastle.stage >= 4 ? 'Click to rebuild your Royal Sandcastle! 🏰' : `Click to build Sandcastle (${entities.sandcastle.stage}/4) 🏰`,
    };
  }
  const car = STRUCTURES.carousel;
  if (Math.hypot(wx - car.x, wy - car.y) < car.r + 16) {
    return {
      type: 'carousel',
      hint: entities.carousel.riddenHorse >= 0 ? 'Click to hop off the Merry-Go-Round 🎠' : 'Click to ride the Merry-Go-Round Carousel! 🎠',
    };
  }
  const fwWheel = STRUCTURES.ferrisWheel;
  if (Math.hypot(wx - fwWheel.x, wy - fwWheel.y) < fwWheel.r + 22) {
    return {
      type: 'ferris',
      hint: entities.ferrisWheel.riddenGondola >= 0 ? 'Click to hop off the Ferris Wheel 🎡' : 'Click to ride the Camp Ferris Wheel! 🎡',
    };
  }
  const ic = STRUCTURES.iceCream;
  if (wx >= ic.x - 10 && wx <= ic.x + ic.w + 10 && wy >= ic.y - 26 && wy <= ic.y + ic.h + 10) {
    return { type: 'iceCream', hint: 'Click for a free Ice Cream or Gelato! 🍦' };
  }
  const fw = STRUCTURES.fireworks;
  if (Math.hypot(wx - fw.x, wy - fw.y) < fw.r + 10) {
    return { type: 'fireworks', hint: 'Click to launch Beach Fireworks! 🎆' };
  }
  const fs = STRUCTURES.fishingSpot;
  if (Math.hypot(wx - fs.x, wy - fs.y) < fs.r + 14) {
    const fState = entities.fishing.state;
    const hint =
      fState === 'bite'
        ? '🎣 FISH ON! Click NOW to reel it in!'
        : fState === 'waiting'
        ? 'Waiting for a bite... watch the bobber!'
        : 'Click to cast your fishing line! 🎣';
    return { type: 'fishing', hint };
  }
  for (let i = 0; i < XYLOPHONE_KEYS.length; i++) {
    const k = XYLOPHONE_KEYS[i];
    if (wx >= k.x - 4 && wx <= k.x + k.w + 4 && wy >= k.y - 6 && wy <= k.y + k.h + 6) {
      return { type: 'xylophone', index: i, hint: `Click or glide to play note ${k.note.replace('2', '')} 🎹` };
    }
  }
  for (let i = 0; i < BONGO_DRUMS.length; i++) {
    const b = BONGO_DRUMS[i];
    if (Math.hypot(wx - b.x, wy - b.y) < b.r + 10) {
      return { type: 'bongo', index: i, hint: 'Click to play Campfire Bongos! 🥁' };
    }
  }
  const fl = entities.flamingo;
  if (Math.hypot(wx - fl.x, wy - fl.y) < 38) {
    return {
      type: 'flamingo',
      hint: fl.riddenByPlayer ? 'Click to hop off the Pink Flamingo 🦩' : 'Click to ride the Pink Flamingo 🦩',
    };
  }
  const cf = STRUCTURES.campfire;
  const nearStick = getMarshmallowSticks().some((st) => Math.hypot(wx - st.x, wy - st.y) < 30);
  if (nearStick || Math.hypot(wx - cf.x, wy - cf.y) < 66) {
    const m = entities.marshmallow;
    if (m.active) {
      const label =
        m.status === 'golden'
          ? "Click now for a golden S'more! 🍡"
          : m.status === 'burnt'
          ? 'Oops, extra crispy! Click to try again 🔥'
          : 'Hold near the fire until the meter hits gold...';
      return { type: 'campfire', hint: label };
    }
    return { type: 'campfire', hint: "Click to roast a marshmallow for S'mores! 🔥" };
  }
  if (Math.hypot(wx - STRUCTURES.gong.x, wy - STRUCTURES.gong.y) < STRUCTURES.gong.r + 10) {
    return { type: 'gong', hint: 'Click to ring the Camp Gong 🔔' };
  }
  const g = STRUCTURES.garden;
  if (
    Math.hypot(wx - g.canX, wy - g.canY) < 36 ||
    (wx >= g.x - 10 && wx <= g.x + g.w + 10 && wy >= g.y - 10 && wy <= g.y + g.h + 10)
  ) {
    return { type: 'garden', hint: 'Click to water the Camp Garden 🌻' };
  }
  const caf = STRUCTURES.cafe;
  if (
    Math.hypot(wx - caf.door.x, wy - caf.door.y) < caf.door.r + 14 ||
    (wx >= caf.x + 15 && wx <= caf.x + caf.w - 15 && wy >= caf.y - 8 && wy <= caf.y + caf.h + 14)
  ) {
    return { type: 'cafe', hint: 'Click to open Pinewood Café Menu (Lemon Juice & Drinks!) ☕🍋' };
  }
  const sh = STRUCTURES.shop;
  if (
    Math.hypot(wx - sh.door.x, wy - sh.door.y) < sh.door.r + 14 ||
    (wx >= sh.x + 10 && wx <= sh.x + sh.w - 10 && wy >= sh.y - 10 && wy <= sh.y + sh.h + 12)
  ) {
    return { type: 'shop', hint: 'Click to open the Camp Boutique Shop 🛍️' };
  }
  const th = STRUCTURES.treehouse;
  if (
    Math.hypot(wx - th.door.x, wy - th.door.y) < th.door.r + 18 ||
    (wx >= th.x + 16 && wx <= th.x + th.w - 16 && wy >= th.y - 16 && wy <= th.y + th.h + 16)
  ) {
    return { type: 'treehouse', hint: 'Click to climb up to the Treehouse 📻' };
  }
  const cv = STRUCTURES.cave;
  if (Math.hypot(wx - cv.door.x, wy - cv.door.y) < cv.door.r + 18) {
    return { type: 'cave', hint: 'Click to explore the Mysterious Cave 🕯️' };
  }
  const tel = STRUCTURES.telescope;
  if (Math.hypot(wx - tel.x, wy - tel.y) < tel.r + 12) {
    return { type: 'telescope', hint: 'Click to look through the Star Telescope 🔭' };
  }
  for (const s of entities.seats) {
    if (Math.hypot(wx - s.x, wy - s.y) < 32) {
      return { type: 'seat', id: s.id, item: s, hint: 'Click to Take a Seat 🪑' };
    }
  }
  for (const peer of multiplayer.getPeerList()) {
    if (Math.hypot(wx - peer.x, wy - peer.y) < 38) {
      return { type: 'peer', peer, hint: `Click to whisper ${peer.flag} ${peer.name} 🔒 (or press G to hug!)` };
    }
  }
  return null;
}

function triggerTrampolineBounce() {
  if (player.scriptedAnim) return;
  const now = performance.now();
  trampolineStreak = now - lastTrampolineAt < 2600 ? Math.min(4, trampolineStreak + 1) : 1;
  lastTrampolineAt = now;

  entities.trampolineBounce = 1;
  audio.playBoing(0.95 + trampolineStreak * 0.14);
  player.sittingSeatId = null;
  entities.ferrisWheel.riddenGondola = -1;
  const tr = STRUCTURES.trampoline;
  player.scriptedAnim = {
    type: 'trampoline',
    t: 0,
    duration: 0.72 + trampolineStreak * 0.08,
    startX: tr.x,
    startY: tr.y,
    startOffsetX: tr.x - camera.x - player.screenX,
    startOffsetY: tr.y - camera.y - player.screenY,
    peakHeight: 85 + trampolineStreak * 28,
    spins: trampolineStreak >= 2 ? 1 : 0,
  };
  spawnRipple(entities, tr.x, tr.y, '#38bdf8', 68, 3.5);
  spawnFloatingText(
    entities,
    tr.x,
    tr.y - 26,
    trampolineStreak >= 3 ? `SUPER FLIP x${trampolineStreak}! 🤸✨` : 'BOIOIOING! 🤸',
    '#0284c7'
  );
}

// Click Interaction Handler
canvas.addEventListener('mousedown', (e) => {
  if (!started || ui.isModalOpen() || pointerOverUI) return;
  e.preventDefault(); // Prevent Windows Chrome from ever flashing the OS text/drag cursor on canvas clicks!
  if (e.button === 2) {
    isRightDragging = true;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    return;
  }
  if (e.button !== 0) return;
  if (document.activeElement === chatInput) {
    chatInput.blur();
    return;
  }
  if (player.scriptedAnim) return;
  audio.init();

  const wx = player.x;
  const wy = player.y;

  if (entities.marshmallow.active) {
    const m = entities.marshmallow;
    if (m.status === 'golden') {
      audio.playSmoreReady();
      spawnFloatingText(entities, wx, wy - 20, "Golden S'more! 🍡", '#d97706');
      spawnParticles(entities, wx, wy, 18, { colors: ['#fbbf24', '#f59e0b', '#fffbeb'] });
      unlockBadge('smore_please');
    } else if (m.status === 'burnt') {
      audio.playPop();
      spawnFloatingText(entities, wx, wy - 20, 'Extra crispy! 😅', '#475569');
    } else {
      audio.playPop();
      spawnFloatingText(entities, wx, wy - 20, 'Still gooey! Hold until gold', '#64748b');
    }
    m.active = false;
    m.roastProgress = 0;
    m.status = 'raw';
    return;
  }

  const target = detectHoverTarget(wx, wy);
  if (!target) {
    if (entities.ferrisWheel.riddenGondola >= 0) {
      entities.ferrisWheel.riddenGondola = -1;
      audio.playPop();
      spawnFloatingText(entities, wx, wy - 20, 'Hopped off! 🎡', '#be185d');
      return;
    }
    if (entities.carousel.riddenHorse >= 0) {
      entities.carousel.riddenHorse = -1;
      audio.playPop();
      spawnFloatingText(entities, wx, wy - 20, 'Hopped off! 🎠', '#be185d');
      return;
    }
    // Start intuitive left-click-drag pan on empty ground (short click triggers ripple on mouseup!)
    isLeftDragPending = true;
    isLeftDragging = false;
    leftDragStartX = e.clientX;
    leftDragStartY = e.clientY;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    return;
  }

  spawnRipple(entities, wx, wy, 'rgba(255,255,255,0.7)', 30, 2.2);
  multiplayer.sendRipple(wx, wy);

  switch (target.type) {
    case 'shell': {
      const sh = target.item;
      sh.collected = true;
      if (!saveData.collectedShells.includes(sh.id)) {
        saveData.collectedShells.push(sh.id);
        persistSave();
      }
      updateHudCounts();
      audio.playShellCollect();
      spawnParticles(entities, sh.x, sh.y, 18, {
        colors: ['#fef08a', '#ffccd5', '#7dd3fc', '#ffffff'],
        shape: 'star',
      });
      spawnFloatingText(entities, sh.x, sh.y - 12, `+1 🐚 (${saveData.collectedShells.length}/25)`, '#b45309');
      unlockBadge('beachcomber');
      break;
    }

    case 'cat': {
      const pet = target.item;
      if (pet.kind === 'dog') audio.playPuppyBark();
      else audio.playCatPurr();
      spawnParticles(entities, pet.x, pet.y - 10, 8, {
        speedMin: 25,
        speedMax: 80,
        lifeMin: 0.7,
        lifeMax: 1.25,
        shape: 'heart',
      });
      showerPetWithLove(pet, 1);
      unlockBadge('cat_person');
      break;
    }

    case 'duck':
      triggerDuckQuack(target.index, true);
      break;

    case 'balloon': {
      const bal = entities.balloons[target.index];
      if (!bal || bal.popped) break;
      bal.popped = true;
      audio.playBalloonPop();
      spawnParticles(entities, bal.x, bal.y, 16, {
        colors: [bal.color, '#ffffff', '#fde047'],
        speedMin: 60,
        speedMax: 170,
        shape: 'star',
      });
      spawnFloatingText(entities, bal.x, bal.y - 16, 'POP! 🎈', bal.color);
      if (entities.balloons.every((b) => b.popped)) {
        audio.playGoalCheer();
        awardBonusShell('Balloon Sweep!');
        setTimeout(() => {
          entities.balloons = createBalloons();
        }, 1600);
      }
      break;
    }

    case 'ferris': {
      if (entities.ferrisWheel.riddenGondola >= 0) {
        entities.ferrisWheel.riddenGondola = -1;
        audio.playPop();
        spawnFloatingText(entities, wx, wy - 20, 'Hopped off! 🎡', '#be185d');
      } else {
        // Pick closest gondola!
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < STRUCTURES.ferrisWheel.gondolas; i++) {
          const gp = getFerrisGondolaPos(entities.ferrisWheel, i);
          const d = Math.hypot(gp.x - wx, gp.y - wy);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        entities.ferrisWheel.riddenGondola = bestIdx;
        player.sittingSeatId = null;
        audio.playYum();
        spawnFloatingText(entities, wx, wy - 22, 'Enjoy the view! 🎡✨', '#be185d');
      }
      break;
    }

    case 'iceCream': {
      const treats = ['🍦', '🍉', '🍧', '🧁'];
      player.treat = treats[Math.floor(Math.random() * treats.length)];
      player.treatTimer = 25;
      audio.playYum();
      spawnParticles(entities, wx, wy, 12, { colors: ['#ff8fab', '#fde047', '#bae6fd'] });
      spawnFloatingText(entities, wx, wy - 22, `Yum! ${player.treat}`, '#be185d');
      break;
    }

    case 'xylophone':
      triggerXylophoneKey(target.index, true);
      break;

    case 'bongo':
      triggerBongoDrum(target.index, true);
      break;

    case 'fireworks':
      triggerFirework(true);
      break;

    case 'fishing': {
      const fish = entities.fishing;
      if (fish.state === 'idle') {
        fish.state = 'waiting';
        fish.timer = 1.8 + Math.random() * 2.5;
        audio.playSplash(false);
        spawnRipple(entities, fish.bobberX, fish.bobberY, '#ffffff', 30, 2);
        spawnFloatingText(entities, fish.bobberX, fish.bobberY - 16, 'Line cast! 🎣', '#0369a1');
      } else if (fish.state === 'bite') {
        fish.state = 'idle';
        audio.playFishCatch();
        const catchText = pickRandomFishCatch();
        spawnParticles(entities, fish.bobberX, fish.bobberY, 20, {
          colors: ['#38bdf8', '#fde047', '#ffffff', '#ff8fab'],
          shape: 'star',
        });
        spawnFloatingText(entities, fish.bobberX, fish.bobberY - 24, catchText, '#0284c7');
        awardBonusShell('Nice Catch!');
      } else {
        audio.playPop();
        spawnFloatingText(entities, fish.bobberX, fish.bobberY - 16, 'Wait for a bite...', '#64748b');
      }
      break;
    }

    case 'fountain':
      triggerFountainWish(true);
      break;

    case 'trampoline':
      triggerTrampolineBounce();
      break;

    case 'zipline': {
      const z = target.zipline || ZIPLINES[0];
      audio.playZipline();
      player.sittingSeatId = null;
      entities.ferrisWheel.riddenGondola = -1;
      entities.carousel.riddenHorse = -1;
      player.scriptedAnim = {
        type: 'zipline',
        name: z.name,
        color: z.color,
        t: 0,
        duration: z.duration || 1.45,
        startX: z.startX,
        startY: z.startY,
        endX: z.endX,
        endY: z.endY,
        startOffsetX: z.startX - camera.x - player.screenX,
        startOffsetY: z.startY - camera.y - player.screenY,
      };
      break;
    }

    case 'treasure': {
      entities.treasure.digs += 1;
      audio.playPop();
      spawnParticles(entities, STRUCTURES.treasureSpot.x, STRUCTURES.treasureSpot.y, 12, {
        colors: ['#d9b578', '#b48a4e', '#f4dfb0'],
      });
      if (entities.treasure.digs >= 3) {
        entities.treasure.opened = true;
        audio.playShopBuy();
        spawnParticles(entities, STRUCTURES.treasureSpot.x, STRUCTURES.treasureSpot.y, 28, {
          colors: ['#fbbf24', '#fef08a', '#38bdf8', '#f43f5e'],
          speedMin: 60,
          speedMax: 190,
          shape: 'star',
        });
        spawnFloatingText(entities, STRUCTURES.treasureSpot.x, STRUCTURES.treasureSpot.y - 26, 'Buried Treasure! 💎', '#b45309');
        unlockBadge('treasure_hunter');
      } else {
        spawnFloatingText(entities, STRUCTURES.treasureSpot.x, STRUCTURES.treasureSpot.y - 18, `Digging... ${entities.treasure.digs}/3`, '#78350f');
      }
      break;
    }

    case 'divingBoard': {
      const db = STRUCTURES.divingBoard;
      audio.playBoing(1.0);
      player.sittingSeatId = null;
      entities.ferrisWheel.riddenGondola = -1;
      player.scriptedAnim = {
        type: 'cannonball',
        t: 0,
        duration: 0.9,
        startX: db.x + db.w - 8,
        startY: db.y + db.h / 2,
        endX: db.splashX,
        endY: db.splashY,
        startOffsetX: db.x + db.w - 8 - camera.x - player.screenX,
        startOffsetY: db.y + db.h / 2 - camera.y - player.screenY,
      };
      break;
    }

    case 'slide': {
      audio.playSlide();
      player.sittingSeatId = null;
      entities.ferrisWheel.riddenGondola = -1;
      const topPt = target.slide.points[0];
      player.scriptedAnim = {
        type: 'slide',
        slideId: target.id,
        slide: target.slide,
        t: 0,
        duration: target.slide.duration,
        startOffsetX: topPt.x - camera.x - player.screenX,
        startOffsetY: topPt.y - camera.y - player.screenY,
      };
      break;
    }

    case 'flamingo': {
      entities.flamingo.riddenByPlayer = !entities.flamingo.riddenByPlayer;
      audio.playSplash(false);
      multiplayer.sendFlamingo(entities.flamingo.x, entities.flamingo.y, entities.flamingo.riddenByPlayer);
      spawnFloatingText(
        entities,
        entities.flamingo.x,
        entities.flamingo.y - 26,
        entities.flamingo.riddenByPlayer ? 'Floating in style! 🦩' : 'Hopped off!',
        '#db2777'
      );
      break;
    }

    case 'campfire': {
      entities.marshmallow.active = true;
      entities.marshmallow.roastProgress = 0;
      entities.marshmallow.status = 'raw';
      audio.playPop();
      spawnFloatingText(entities, wx, wy - 20, 'Roasting marshmallow... 🔥', '#ea580c');
      break;
    }

    case 'gong': {
      const now = performance.now();
      audio.playGong();
      multiplayer.sendGong();
      entities.gong.shake = 1.0;
      spawnRipple(entities, STRUCTURES.gong.x, STRUCTURES.gong.y, '#facc15', 220, 4);
      if (now - entities.gong.lastRingTime < 4500) entities.gong.rings += 1;
      else entities.gong.rings = 1;
      entities.gong.lastRingTime = now;
      if (entities.gong.rings === 3) {
        ui.showToast({
          icon: '📻',
          title: 'The Gong Echoes Across Camp...',
          subtitle: 'Somewhere in the northern woods, the treehouse radio hums at 101.5 MHz.',
          accent: '#eab308',
        });
      }
      break;
    }

    case 'garden': {
      audio.playWaterGarden();
      let bloomedCount = 0;
      for (const plot of entities.garden) {
        if (Math.hypot(wx - plot.x, wy - plot.y) < 140 || Math.hypot(wx - STRUCTURES.garden.canX, wy - STRUCTURES.garden.canY) < 60) {
          plot.targetBloom = 1;
        }
        if (plot.targetBloom >= 1) bloomedCount++;
      }
      spawnParticles(entities, wx, wy, 16, {
        colors: ['#38bdf8', '#7dd3fc', '#bae6fd'],
        speedMin: 35,
        speedMax: 110,
      });
      spawnFloatingText(entities, wx, wy - 18, 'Watered! 🌸', '#0284c7');
      if (bloomedCount >= 3) unlockBadge('green_thumb');
      break;
    }

    case 'seat': {
      const seat = target.item;
      player.x = seat.x;
      player.y = seat.y;
      player.sittingSeatId = seat.id;
      audio.playPop();
      spawnFloatingText(entities, seat.x, seat.y - 22, 'So cozy~ 🪑', '#7c3aed');
      unlockBadge('take_a_seat');
      break;
    }

    case 'bubble': {
      const bub = entities.bubbles[target.index];
      if (!bub) break;
      audio.playBubblePop();
      spawnRipple(entities, bub.x, bub.y, '#bae6fd', bub.r + 18, 2);
      spawnParticles(entities, bub.x, bub.y, 10, {
        colors: ['#bae6fd', '#f9a8d4', '#ffffff', '#c084fc'],
        speedMin: 35,
        speedMax: 110,
      });
      entities.bubbles.splice(target.index, 1);
      break;
    }

    case 'bubbleMachine': {
      audio.playBubblePop();
      const bm = STRUCTURES.bubbleMachine;
      for (let i = 0; i < 6; i++) {
        spawnSoapBubble(entities, bm.x, bm.y - 18);
      }
      spawnFloatingText(entities, bm.x, bm.y - 34, 'BUBBLES!! 🫧✨', '#0284c7');
      break;
    }

    case 'sandcastle': {
      const sc = entities.sandcastle;
      const pos = STRUCTURES.sandcastle;
      if (sc.stage >= 4) {
        sc.stage = 0;
        audio.playPop();
        spawnParticles(entities, pos.x, pos.y, 14, { colors: ['#f4dfb0', '#d9b578'] });
        spawnFloatingText(entities, pos.x, pos.y - 24, 'Fresh sand pile! 🏖️', '#92400e');
      } else {
        sc.stage += 1;
        audio.playPop();
        spawnParticles(entities, pos.x, pos.y - sc.stage * 8, 12, { colors: ['#f4dfb0', '#fde047', '#ffffff'] });
        if (sc.stage === 4) {
          audio.playGoalCheer();
          spawnFloatingText(entities, pos.x, pos.y - 46, 'ROYAL SANDCASTLE!! 🏰👑', '#b45309');
          awardBonusShell('Master Builder!');
        } else {
          spawnFloatingText(entities, pos.x, pos.y - 26, `Building... ${sc.stage}/4 🏰`, '#92400e');
        }
      }
      break;
    }

    case 'carousel': {
      if (entities.carousel.riddenHorse >= 0) {
        entities.carousel.riddenHorse = -1;
        audio.playPop();
        spawnFloatingText(entities, wx, wy - 20, 'Hopped off! 🎠', '#be185d');
      } else {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < STRUCTURES.carousel.horses; i++) {
          const hp = getCarouselHorsePos(entities.carousel, i);
          const d = Math.hypot(hp.x - wx, hp.y - wy);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        entities.carousel.riddenHorse = bestIdx;
        player.sittingSeatId = null;
        entities.ferrisWheel.riddenGondola = -1;
        audio.playYum();
        spawnFloatingText(entities, wx, wy - 22, 'Merry-Go-Round! 🎠✨', '#be185d');
      }
      break;
    }

    case 'cafe':
      audio.playPop();
      ui.openCafeMenu(player.drinkId);
      break;

    case 'shop':
      audio.playPop();
      ui.openShop(saveData);
      break;

    case 'treehouse':
      audio.playPop();
      ui.openTreehouseInterior();
      break;

    case 'cave':
      audio.playPop();
      ui.openCaveInterior();
      break;

    case 'telescope':
      audio.playPop();
      ui.openTelescopeStarMap();
      break;

    case 'peer':
      audio.playPop();
      openPrivateChatWith(target.peer.id);
      break;
  }
});

function getZoneName(x, y) {
  for (const z of ZONES) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
      return z.name;
    }
  }
  return 'Pinewood Grounds';
}

// Main 60fps Loop
let lastTime = performance.now();

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now * 0.001;

  if (player.emoteTimer > 0) {
    player.emoteTimer = Math.max(0, player.emoteTimer - dt);
    if (player.emoteTimer === 0) player.emote = null;
  }
  if (player.chatTimer > 0) {
    player.chatTimer = Math.max(0, player.chatTimer - dt);
    if (player.chatTimer === 0) player.chatText = '';
  }
  if (player.treatTimer > 0) {
    player.treatTimer = Math.max(0, player.treatTimer - dt);
    if (player.treatTimer === 0) player.treat = null;
  }

  if (started && !ui.isModalOpen()) {
    const canControl = !pointerOverUI && !isTypingInInput();

    if (player.scriptedAnim) {
      const a = player.scriptedAnim;
      a.t += dt / a.duration;
      const u = Math.min(1, a.t);

      if (a.type === 'cannonball') {
        player.x = a.startX + (a.endX - a.startX) * u;
        player.y = a.startY + (a.endY - a.startY) * u;
        player.jumpHeight = Math.sin(u * Math.PI) * 105;
        player.spinAngle = u * Math.PI * 2;
        if (u >= 1) {
          player.jumpHeight = 0;
          player.spinAngle = 0;
          player.scriptedAnim = null;
          player.inWater = true;
          player.wasInWater = true;
          audio.playSplash(true);
          spawnRipple(entities, player.x, player.y, '#ffffff', 78, 4.5);
          spawnParticles(entities, player.x, player.y, 28, {
            colors: ['#ffffff', '#bae6fd', '#38bdf8'],
            speedMin: 60,
            speedMax: 210,
            sizeMin: 3,
            sizeMax: 7.5,
          });
          spawnFloatingText(entities, player.x, player.y - 22, 'CANNONBALL! 💦', '#0284c7');
          unlockBadge('cannonball');
        }
      } else if (a.type === 'slide') {
        // Instant lively takeoff right where you clicked — zero startup pause or screen-center jump!
        const sample = sampleSlideById(a.slideId, u);
        player.x = sample.x;
        player.y = sample.y;
        // Distinct vertical feel per slide style (air-time camelbacks on Rainbow Slide!)
        if (a.slide.style === 'camelback') {
          player.jumpHeight = (1 - u) * 24 + Math.abs(Math.sin(u * Math.PI * 2.5)) * 26;
          player.spinAngle = Math.sin(u * Math.PI * 5) * 0.2;
        } else if (a.slide.style === 'spiral') {
          player.jumpHeight = (1 - u) * 28;
          player.spinAngle = u * Math.PI * 4;
        } else {
          player.jumpHeight = (1 - u) * 22;
          player.spinAngle = Math.sin(u * Math.PI * 6) * 0.25;
        }
        if (Math.random() < 0.72) {
          const cols = a.slide.isRainbow
            ? ['#ef4444', '#f97316', '#fde047', '#22c55e', '#38bdf8', '#c084fc']
            : a.slide.splashesIntoPool
            ? ['#bae6fd', '#38bdf8', '#ffffff']
            : ['#fde047', '#ffffff', '#ff6b6b'];
          spawnParticles(entities, player.x, player.y, 1, {
            colors: cols,
            speedMin: 15,
            speedMax: 55,
            sizeMin: 2.5,
            sizeMax: 5.5,
          });
        }
        if (u >= 1) {
          player.jumpHeight = 0;
          player.spinAngle = 0;
          player.vx = 0;
          player.vy = 0;
          player.scriptedAnim = null;

          if (a.slide.splashesIntoPool) {
            player.inWater = true;
            player.wasInWater = true;
            audio.playSplash(true);
            spawnRipple(entities, player.x, player.y, '#ffffff', 82, 4.5);
            spawnParticles(entities, player.x, player.y, 28, {
              colors: ['#ffffff', '#bae6fd', '#38bdf8'],
              speedMin: 65,
              speedMax: 215,
            });
            spawnFloatingText(entities, player.x, player.y - 22, 'SPLASHDOWN! 🌊✨', '#0284c7');
          } else {
            audio.playBoing(1.15);
            spawnRipple(entities, player.x, player.y, '#fde047', 62, 3.5);
            spawnParticles(entities, player.x, player.y, 22, {
              colors: ['#fde047', '#ff6b6b', '#38bdf8', '#c084fc'],
              speedMin: 55,
              speedMax: 175,
              shape: 'star',
            });
            spawnFloatingText(entities, player.x, player.y - 22, `${a.slide.name}! 🛝✨`, '#dc2626');
          }
          unlockBadge('slide');
        }
      } else if (a.type === 'trampoline') {
        player.x = a.startX;
        player.y = a.startY;
        player.jumpHeight = Math.sin(u * Math.PI) * a.peakHeight;
        player.spinAngle = a.spins ? u * Math.PI * 2 : 0;
        if (u >= 1) {
          player.jumpHeight = 0;
          player.spinAngle = 0;
          player.scriptedAnim = null;
          wasOnTrampoline = true;
          entities.trampolineBounce = 0.65;
          spawnRipple(entities, player.x, player.y, '#fde047', 52, 3);
        }
      } else if (a.type === 'zipline') {
        player.x = a.startX + (a.endX - a.startX) * u;
        player.y = a.startY + (a.endY - a.startY) * u;
        player.jumpHeight = 36 * (1 - u * 0.55) + Math.sin(u * Math.PI) * 16;
        player.spinAngle = -0.18;
        if (Math.random() < 0.6) {
          spawnParticles(entities, player.x, player.y - 16, 1, {
            colors: [a.color || '#fef08a', '#ffffff'],
            speedMin: 10,
            speedMax: 35,
            sizeMin: 2,
            sizeMax: 4,
          });
        }
        if (u >= 1) {
          player.jumpHeight = 0;
          player.spinAngle = 0;
          player.scriptedAnim = null;
          audio.playPop();
          spawnFloatingText(entities, player.x, player.y - 22, `${a.name || 'Zipline'} Landing! ⚡`, '#b45309');
        }
      }

      // Ride camera: ZERO jump to center on start AND ends with cursor 1:1 right under your real OS mouse!
      // At u=0: desiredCam === current camera (0px jump!). At u=1: camera + mouse === landing spot (0px snap-back!).
      const anchorX = player.screenX + (a.startOffsetX || 0) * (1 - u);
      const anchorY = player.screenY + (a.startOffsetY || 0) * (1 - u);
      const minCamX = -viewportW * 0.22;
      const maxCamX = WORLD_WIDTH - viewportW * 0.78;
      const minCamY = -viewportH * 0.22;
      const maxCamY = WORLD_HEIGHT - viewportH * 0.78;
      camera.x = Math.max(minCamX, Math.min(maxCamX, player.x - anchorX));
      camera.y = Math.max(minCamY, Math.min(maxCamY, player.y - anchorY));
    } else if (entities.carousel.riddenHorse >= 0) {
      const hPos = getCarouselHorsePos(entities.carousel, entities.carousel.riddenHorse);
      player.x = hPos.x;
      player.y = hPos.y;
      player.vx = 0;
      player.vy = 0;
      // Smoothly frame the Merry-Go-Round center while spinning (ZERO dizziness!)
      const targetCamX = STRUCTURES.carousel.x - viewportW / 2;
      const targetCamY = STRUCTURES.carousel.y - viewportH / 2;
      camera.x += (targetCamX - camera.x) * Math.min(1, dt * 3.5);
      camera.y += (targetCamY - camera.y) * Math.min(1, dt * 3.5);
    } else if (entities.ferrisWheel.riddenGondola >= 0) {
      const gPos = getFerrisGondolaPos(entities.ferrisWheel, entities.ferrisWheel.riddenGondola);
      player.x = gPos.x;
      player.y = gPos.y;
      player.vx = 0;
      player.vy = 0;
      // Keep camera calmly steady while riding Ferris Wheel (ZERO dizziness!)
    } else if (player.sittingSeatId) {
      player.vx = 0;
      player.vy = 0;
    } else {
      // EFFORTLESS, HUD-SAFE & MIGRAINE-FREE CALM CAMERA
      // Rock-steady inner center (~55% of viewport); starts panning smoothly WELL BEFORE the top HUD bar or edges!
      // Also supports Left-Drag on ground, Right-Drag, Scroll Wheel/Trackpad, and WASD (+Shift turbo)!
      let targetCamVx = 0;
      let targetCamVy = 0;
      const speedMult = player.drinkSpeedBoost && player.treatTimer > 0 ? 1.32 : 1.0;

      if (canControl && !isRightDragging && !isLeftDragging) {
        const shiftTurbo = keysHeld.has('shift') ? 1.55 : 1.0;
        const keyPanSpeed = 820 * speedMult * shiftTurbo;
        if (keysHeld.has('arrowleft') || keysHeld.has('a')) targetCamVx -= keyPanSpeed;
        if (keysHeld.has('arrowright') || keysHeld.has('d')) targetCamVx += keyPanSpeed;
        if (keysHeld.has('arrowup') || keysHeld.has('w')) targetCamVy -= keyPanSpeed;
        if (keysHeld.has('arrowdown') || keysHeld.has('s')) targetCamVy += keyPanSpeed;

        if (pointerInsideWindow) {
          if (calmCameraMode) {
            // HUD-SAFE pan margins!
            // Upward scrolling starts well below top HUD buttons (y < topStart) and reaches full speed BEFORE touching y = 76!
            const topStart = Math.max(190, viewportH * 0.27);
            const topPeak = 76;
            const bottomStart = viewportH - Math.max(175, viewportH * 0.25);
            const bottomPeak = viewportH - 72;
            const sideSpan = Math.max(195, viewportW * 0.19);
            const sidePeak = 48;
            const edgeSpeed = 760 * speedMult;
            const smoothCurve = (raw) => {
              const t = Math.max(0, Math.min(1, raw));
              return t * t * (3 - 2 * t); // Silky S-curve: ultra-gentle start, brisk full glide!
            };

            if (player.screenX < sideSpan) {
              targetCamVx -= smoothCurve((sideSpan - player.screenX) / (sideSpan - sidePeak)) * edgeSpeed;
            } else if (player.screenX > viewportW - sideSpan) {
              targetCamVx += smoothCurve((player.screenX - (viewportW - sideSpan)) / (sideSpan - sidePeak)) * edgeSpeed;
            }
            if (player.screenY < topStart) {
              targetCamVy -= smoothCurve((topStart - player.screenY) / (topStart - topPeak)) * edgeSpeed;
            } else if (player.screenY > bottomStart) {
              targetCamVy += smoothCurve((player.screenY - bottomStart) / (bottomPeak - bottomStart)) * edgeSpeed;
            }
          } else {
            // Optional responsive Follow mode
            const offsetX = player.screenX - viewportW / 2;
            const offsetY = player.screenY - viewportH / 2;
            const leashX = viewportW * 0.18;
            const leashY = viewportH * 0.18;
            if (Math.abs(offsetX) > leashX) {
              targetCamVx += Math.sign(offsetX) * ((Math.abs(offsetX) - leashX) / (viewportW * 0.26)) * 680 * speedMult;
            }
            if (Math.abs(offsetY) > leashY) {
              targetCamVy += Math.sign(offsetY) * ((Math.abs(offsetY) - leashY) / (viewportH * 0.26)) * 680 * speedMult;
            }
          }
        }
      }

      // Crisp silky inertia smoothing on camera velocity — fast yet zero abrupt jerks!
      const camDamp = Math.min(1, dt * 8.5);
      camSmoothVx += (targetCamVx - camSmoothVx) * camDamp;
      camSmoothVy += (targetCamVy - camSmoothVy) * camDamp;
      if (Math.abs(camSmoothVx) < 1) camSmoothVx = 0;
      if (Math.abs(camSmoothVy) < 1) camSmoothVy = 0;

      const minCamX = -viewportW * 0.22;
      const maxCamX = WORLD_WIDTH - viewportW * 0.78;
      const minCamY = -viewportH * 0.22;
      const maxCamY = WORLD_HEIGHT - viewportH * 0.78;

      camera.x = Math.max(minCamX, Math.min(maxCamX, camera.x + camSmoothVx * dt));
      camera.y = Math.max(minCamY, Math.min(maxCamY, camera.y + camSmoothVy * dt));

      const water = getWaterState(player.x, player.y, true);
      player.inWater = water.inWater;

      if (player.inWater && !player.wasInWater) {
        audio.playSplash(false);
        spawnRipple(entities, player.x, player.y, '#ffffff', 36, 2.5);
      }
      player.wasInWater = player.inWater;

      if (canControl && !isLeftDragging && !isRightDragging) {
        const targetX = Math.max(24, Math.min(WORLD_WIDTH - 24, camera.x + player.screenX));
        const targetY = Math.max(24, Math.min(WORLD_HEIGHT - 24, camera.y + player.screenY));
        const prevX = player.x;
        const prevY = player.y;

        if (player.inWater) {
          // Gentle buoyancy drag + river flow while swimming!
          const alpha = 1 - Math.exp(-12 * dt);
          player.x += (targetX - player.x) * alpha + water.flowX * 48 * dt;
          player.y += (targetY - player.y) * alpha + water.flowY * 48 * dt;
        } else {
          // Crisp instant 1:1 lock on land — zero laggy ghost separation!
          player.x = targetX;
          player.y = targetY;
        }

        player.vx = (player.x - prevX) / Math.max(dt, 0.001);
        player.vy = (player.y - prevY) / Math.max(dt, 0.001);
      } else {
        player.vx = 0;
        player.vy = 0;
      }

      if (player.inWater) {
        player.rippleTimer -= dt;
        if (player.rippleTimer <= 0 && Math.hypot(player.vx, player.vy) > 25) {
          player.rippleTimer = 0.24;
          spawnRipple(entities, player.x, player.y, 'rgba(255,255,255,0.65)', 28, 2);
        }
      }

      // Rainbow Sparkle Trail cosmetic!
      if (saveData.equippedCosmetics.includes('rainbow_trail') && Math.hypot(player.vx, player.vy) > 35) {
        player.trailTimer -= dt;
        if (player.trailTimer <= 0) {
          player.trailTimer = 0.055;
          spawnParticles(entities, player.x + 6, player.y + 12, 1, {
            colors: ['#ff8fab', '#fde047', '#38bdf8', '#c084fc', '#52b788'],
            speedMin: 10,
            speedMax: 32,
            sizeMin: 3,
            sizeMax: 5.5,
            lifeMin: 0.45,
            lifeMax: 0.75,
            shape: 'star',
          });
        }
      }

      // Glide-to-play Giant Xylophone!
      let onKeyIdx = -1;
      for (let i = 0; i < XYLOPHONE_KEYS.length; i++) {
        const k = XYLOPHONE_KEYS[i];
        if (player.x >= k.x && player.x <= k.x + k.w && player.y >= k.y && player.y <= k.y + k.h) {
          onKeyIdx = i;
          break;
        }
      }
      if (onKeyIdx !== -1 && onKeyIdx !== lastXylophoneIdx) {
        triggerXylophoneKey(onKeyIdx, true);
      }
      lastXylophoneIdx = onKeyIdx;

      // Glitch-free Edge-Triggered Trampoline Bounce (only fires on fresh entry, never loops!)
      const tramp = STRUCTURES.trampoline;
      const distTramp = Math.hypot(player.x - tramp.x, player.y - tramp.y);
      const insideTramp = distTramp < tramp.r - 12;
      if (insideTramp && !wasOnTrampoline && canControl) {
        wasOnTrampoline = true;
        triggerTrampolineBounce();
      } else if (distTramp > tramp.r + 14) {
        wasOnTrampoline = false;
      }
    }

    // Sync flamingo while riding
    if (entities.flamingo.riddenByPlayer && now - lastFlamingoSendAt > 80) {
      lastFlamingoSendAt = now;
      multiplayer.sendFlamingo(entities.flamingo.x, entities.flamingo.y, true);
    }

    // Wiggle detection
    player.wiggleScore = Math.max(0, player.wiggleScore - dt * 5.2);
    const wasWiggling = player.isWiggling;
    player.isWiggling = canControl && player.wiggleScore > 4.2;
    if (player.isWiggling && !wasWiggling) {
      audio.playWiggleChirp();
      spawnParticles(entities, player.x + 8, player.y, 5, {
        colors: ['#fef08a', '#ffffff', '#86efac'],
        speedMin: 25,
        speedMax: 75,
        sizeMin: 2.5,
        sizeMax: 4.5,
      });
    }

    // Hover hint detection (suppressed when over UI or mid-ride!)
    hoverTarget = canControl && !player.scriptedAnim ? detectHoverTarget(player.x, player.y) : null;
    const hintText = hoverTarget ? hoverTarget.hint : '';
    if (hintText !== lastHintText) {
      lastHintText = hintText;
      if (hintText) {
        interactHintEl.textContent = hintText;
        interactHintEl.classList.remove('hidden');
      } else {
        interactHintEl.classList.add('hidden');
      }
    }

    audio.updateSpatialAmbience(player.x, player.y, STRUCTURES.campfire.x, STRUCTURES.campfire.y);
  } else if (!started) {
    // Rock-steady calm view of the sunlit Fountain Village Plaza & Pinewood Café (zero dizzying welcome sway!)
    camera.x = 2045 - viewportW / 2;
    camera.y = 1220 - viewportH / 2;
  }

  // Broadcast live player state & interpolate remote players
  if (started) {
    multiplayer.sendState(player, saveData.equippedCosmetics, now);
  }
  multiplayer.update(dt, now);

  const activeBots = saveData.botsEnabled ? botCampmates : [];
  if (saveData.botsEnabled) {
    updateCampmates(botCampmates, dt, timeSec, player, entities, spawnRipple);
  }
  const allCampmates = [...activeBots, ...multiplayer.getPeerList()];

  updateEntities(entities, dt, timeSec, player, allCampmates, {
    onSoccerKick: () => {
      audio.playKick();
      if (now - lastSoccerSendAt > 60) {
        lastSoccerSendAt = now;
        multiplayer.sendSoccer(entities.soccer, false);
      }
    },
    onBasketballDribble: () => audio.playKick(),
    onBasketballScore: (hx, hy) => {
      audio.playSwish();
      spawnParticles(entities, hx, hy, 26, {
        colors: ['#f97316', '#fde047', '#ffffff', '#38bdf8'],
        speedMin: 70,
        speedMax: 210,
        shape: 'star',
      });
      spawnFloatingText(entities, hx, hy - 22, 'SWISH!! 🏀🔥', '#ea580c');
      if (Math.hypot(player.x - hx, player.y - hy) < 520) awardBonusShell('Swish!');
    },
    onGolfPutt: () => audio.playPop(),
    onGolfScore: (hx, hy) => {
      audio.playGolfCup();
      spawnParticles(entities, hx, hy, 24, {
        colors: ['#22c55e', '#fde047', '#ffffff'],
        speedMin: 60,
        speedMax: 185,
        shape: 'star',
      });
      spawnFloatingText(entities, hx, hy - 22, 'HOLE IN ONE! ⛳✨', '#15803d');
      awardBonusShell('Hole in One!');
    },
    onBeachBallBump: () => audio.playBoing(1.25),
    onFishBite: () => audio.playSplash(false),
    onSoccerGoal: (gx, gy) => {
      audio.playGoalCheer();
      multiplayer.sendSoccer(entities.soccer, true, gx, gy);
      spawnParticles(entities, gx, gy, 32, {
        colors: ['#ffd166', '#ff6b6b', '#4ecdc4', '#ffffff'],
        speedMin: 80,
        speedMax: 240,
        shape: 'star',
      });
      spawnFloatingText(entities, gx, gy - 20, 'GOOOAL!! ⚽🎉', '#15803d');
      if (Math.hypot(player.x - gx, player.y - gy) < 620) {
        unlockBadge('goal');
        awardBonusShell('Goal!');
      }
    },
    onMarshmallowGolden: () => audio.playSmoreReady(),
  });

  const humans = multiplayer.getHumanCount();
  const humansStr = String(humans);
  if (humansStr !== lastOnlineCountStr) {
    lastOnlineCountStr = humansStr;
    onlineCountEl.textContent = humansStr;
  }
  const onlineTxt = saveData.botsEnabled ? `live (+${activeBots.length} bots)` : humans === 1 ? 'camper live' : 'campers live';
  if (onlineTxt !== lastOnlineText) {
    lastOnlineText = onlineTxt;
    onlineLabelEl.textContent = onlineTxt;
  }
  const zoneTxt = getZoneName(player.x, player.y);
  if (zoneTxt !== lastZoneLabel) {
    lastZoneLabel = zoneTxt;
    zoneIndicatorEl.textContent = zoneTxt;
  }

  const showLocalCursor =
    started &&
    !pointerOverUI &&
    !ui.isModalOpen() &&
    (pointerInsideWindow || Boolean(player.scriptedAnim));

  const renderState = {
    camera,
    player,
    entities,
    allCampmates,
    hoverTarget,
    showLocalCursor,
    equippedCosmetics: saveData.equippedCosmetics,
  };
  renderCampWorld(ctx, renderState, viewportW, viewportH, timeSec);
  if (!minimapPanel.classList.contains('hidden') && now - lastMinimapRenderAt > 65) {
    lastMinimapRenderAt = now;
    renderMinimap(minimapCanvas, renderState);
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
