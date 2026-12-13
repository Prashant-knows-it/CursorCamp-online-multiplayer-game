import { BADGES, CAFE_DRINKS, FLAGS, RADIO_STATIONS, SHOP_ITEMS } from './constants.js';
import { audio } from './audio.js';

export function createUIController(callbacks) {
  const modalOverlay = document.getElementById('modal-overlay');
  const modalBox = document.getElementById('modal-box');
  const toastContainer = document.getElementById('toast-container');

  let activeModal = null;
  let cleanupActiveModal = null;

  function closeModal() {
    audio.stopRadio();
    if (cleanupActiveModal) {
      cleanupActiveModal();
      cleanupActiveModal = null;
    }
    activeModal = null;
    modalOverlay.classList.add('hidden');
    modalBox.innerHTML = '';
    callbacks.onModalToggle?.(false);
  }

  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModal) {
      closeModal();
    }
  });

  function openModal(name, html, extraClass = '') {
    audio.stopRadio();
    if (cleanupActiveModal) {
      cleanupActiveModal();
      cleanupActiveModal = null;
    }
    activeModal = name;
    modalBox.className = `modal-box ${extraClass}`;
    modalBox.innerHTML = html;
    modalOverlay.classList.remove('hidden');
    callbacks.onModalToggle?.(true);

    const closeBtn = modalBox.querySelector('[data-close-modal]');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
  }

  function showToast({ icon, title, subtitle, accent = '#2d6a4f' }) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.style.setProperty('--toast-accent', accent);
    el.innerHTML = `
      <div class="toast-icon">${icon}</div>
      <div class="toast-body">
        <div class="toast-title">${title}</div>
        ${subtitle ? `<div class="toast-sub">${subtitle}</div>` : ''}
      </div>
    `;
    toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 350);
    }, 3600);
  }

  // 1. CAMP HANDBOOK (BADGE BOOK)
  function openBadgeBook(saveData) {
    const earnedCount = saveData.badges.length;
    const shellsFound = saveData.collectedShells.length;

    const badgeCards = BADGES.map((b) => {
      const earned = saveData.badges.includes(b.id);
      return `
        <div class="badge-card ${earned ? 'earned' : 'locked'}" style="--badge-color:${b.color}">
          <div class="badge-patch">${earned ? b.icon : '?'}</div>
          <div class="badge-info">
            <div class="badge-name">${b.name}</div>
            <div class="badge-desc">${earned ? b.description : b.hint}</div>
          </div>
          ${earned ? '<span class="badge-stamp">EARNED</span>' : ''}
        </div>
      `;
    }).join('');

    openModal(
      'badges',
      `
      <div class="modal-header book-header">
        <div>
          <h2 class="modal-title">📖 Cursor Camp Handbook</h2>
          <p class="modal-sub">Badges: <strong>${earnedCount}/9</strong> • Seashells: <strong>${shellsFound}/25</strong></p>
        </div>
        <button class="btn-close" data-close-modal aria-label="Close">✕</button>
      </div>
      <div class="badge-grid">${badgeCards}</div>
      <div class="book-footer">
        <span class="book-lore-note">✍️ Scribbled in margin: "8:47 — check the treehouse radio & northern cave..."</span>
        <button class="btn-ghost-danger" id="btn-reset-save">Reset Progress</button>
      </div>
    `,
      'modal-wide modal-parchment'
    );

    const resetBtn = modalBox.querySelector('#btn-reset-save');
    resetBtn?.addEventListener('click', () => {
      if (confirm('Reset all collected badges, seashells, and shop items?')) {
        callbacks.onResetSave?.();
        closeModal();
      }
    });
  }

  // 2. CAMP SHOP BOUTIQUE (9 Cosmetics!)
  function openShop() {
    function renderShopInner() {
      const s = callbacks.getSaveData();
      const avail = s.collectedShells.length + (s.bonusShells || 0) - s.spentShells;

      const itemsHtml = SHOP_ITEMS.map((item) => {
        const owned = s.ownedCosmetics.includes(item.id);
        const equipped = s.equippedCosmetics.includes(item.id);
        const canAfford = avail >= item.cost;

        let btnHtml = '';
        if (owned) {
          btnHtml = `<button class="btn-shop ${equipped ? 'equipped' : 'equip'}" data-toggle="${item.id}">
            ${equipped ? '✓ Wearing' : 'Put On'}
          </button>`;
        } else {
          btnHtml = `<button class="btn-shop buy" data-buy="${item.id}" ${canAfford ? '' : 'disabled'}>
            Buy • ${item.cost} 🐚
          </button>`;
        }

        return `
          <div class="shop-item ${owned ? 'owned' : ''}">
            <div class="shop-item-icon">${item.icon}</div>
            <div class="shop-item-meta">
              <div class="shop-item-name">${item.name}</div>
              <div class="shop-item-desc">${item.description}</div>
            </div>
            ${btnHtml}
          </div>
        `;
      }).join('');

      const eq = s.equippedCosmetics;
      const trailSvg = eq.includes('rainbow_trail')
        ? `<circle cx="22" cy="76" r="5" fill="#ff8fab" opacity="0.8"/>
           <circle cx="15" cy="64" r="4" fill="#fde047" opacity="0.8"/>
           <circle cx="25" cy="54" r="3.5" fill="#38bdf8" opacity="0.8"/>`
        : '';
      const hatSvg = eq.includes('gold_crown')
        ? `<path d="M22 18 L26 6 L34 14 L42 5 L49 16 L24 20 Z" fill="#fbbf24" stroke="#92400e" stroke-width="2.5" stroke-linejoin="round"/>`
        : eq.includes('cowboy_hat')
        ? `<g transform="translate(35, 13) rotate(-14)">
             <ellipse cx="0" cy="3" rx="22" ry="6" fill="#92400e" stroke="#451a03" stroke-width="2.5"/>
             <path d="M-12 2 Q-6 -12 0 -6 Q6 -12 12 2 Z" fill="#b45309" stroke="#451a03" stroke-width="2.5"/>
           </g>`
        : eq.includes('flower_crown')
        ? `<g transform="translate(34, 15) rotate(-12)">
             <circle cx="-11" cy="0" r="5.5" fill="#ff8fab" stroke="#be185d" stroke-width="1.5"/>
             <circle cx="0" cy="-3" r="6" fill="#fde047" stroke="#ca8a04" stroke-width="1.5"/>
             <circle cx="11" cy="0" r="5.5" fill="#c084fc" stroke="#7e22ce" stroke-width="1.5"/>
           </g>`
        : eq.includes('camp_cap')
        ? `<g transform="translate(36, 12) rotate(-14)">
             <path d="M-16 0 A16 16 0 0 1 16 0 Z" fill="#2d6a4f" stroke="#1b4332" stroke-width="3"/>
             <rect x="-8" y="-2" width="28" height="7" rx="3.5" fill="#e9c46a" stroke="#1b4332" stroke-width="2.5"/>
           </g>`
        : '';
      const faceSvg = eq.includes('star_shades')
        ? `<text x="32" y="44" font-size="16">⭐</text><text x="48" y="44" font-size="16">⭐</text>`
        : eq.includes('sunglasses')
        ? `<rect x="33" y="34" width="14" height="10" rx="3" fill="#0f172a"/>
           <rect x="49" y="34" width="14" height="10" rx="3" fill="#0f172a"/>
           <rect x="46" y="37" width="4" height="3" fill="#0f172a"/>`
        : '';
      const scarfSvg = eq.includes('camp_scarf')
        ? `<path d="M32 45 L56 46 L48 56 L36 53 Z" fill="#e11d48" stroke="#881337" stroke-width="2"/>`
        : '';
      const shortsSvg = eq.includes('shorts')
        ? `<rect x="36" y="48" width="28" height="17" rx="4" fill="#0ea5e9" stroke="#0369a1" stroke-width="2.5"/>
           <rect x="38" y="54" width="24" height="4.5" fill="#fde047"/>`
        : '';

      openModal(
        'shop',
        `
        <div class="modal-header shop-header">
          <div>
            <h2 class="modal-title">🛍️ Camp Boutique Shop</h2>
            <p class="modal-sub">Find 25 shells & play minigames to unlock hats, shades, outfits & sparkle trails!</p>
          </div>
          <div class="shop-balance">🐚 <strong>${avail}</strong> available</div>
          <button class="btn-close" data-close-modal aria-label="Close">✕</button>
        </div>
        <div class="shop-layout">
          <div class="cursor-preview-card">
            <div class="preview-stage">
              <svg viewBox="0 0 110 110" width="112" height="112">
                ${trailSvg}
                <path d="M32 16 L32 72 L46 60 L57 82 L67 77 L56 55 L76 55 Z" fill="#ffffff" stroke="#1e293b" stroke-width="4.5" stroke-linejoin="round"/>
                ${shortsSvg}
                ${scarfSvg}
                ${faceSvg}
                ${hatSvg}
              </svg>
            </div>
            <div class="preview-caption">Live Preview • ${s.flag} ${s.name}</div>
          </div>
          <div class="shop-list">${itemsHtml}</div>
        </div>
      `,
        'modal-wide modal-parchment'
      );

      modalBox.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          callbacks.onBuyCosmetic?.(btn.dataset.buy);
          renderShopInner();
        });
      });
      modalBox.querySelectorAll('[data-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          callbacks.onToggleCosmetic?.(btn.dataset.toggle);
          renderShopInner();
        });
      });
    }

    renderShopInner();
  }

  // 3. PINEWOOD CAFÉ MENU (8 Refreshing Drinks & Lemon Juice!)
  function openCafeMenu(currentDrinkId = null) {
    const cardsHtml = CAFE_DRINKS.map((d) => {
      const active = d.id === currentDrinkId;
      return `
        <button type="button" class="cafe-drink-card ${active ? 'active' : ''}" data-drink="${d.id}" style="--drink-accent:${d.color}">
          <div class="cafe-drink-icon">${d.icon}</div>
          <div class="cafe-drink-info">
            <div class="cafe-drink-top">
              <span class="cafe-drink-name">${d.name}</span>
              <span class="cafe-drink-tag">${d.tag}</span>
            </div>
            <div class="cafe-drink-desc">${d.description}</div>
          </div>
          <span class="cafe-order-pill">${active ? '✓ Sipping' : 'Order'}</span>
        </button>
      `;
    }).join('');

    openModal(
      'cafe',
      `
      <div class="modal-header cafe-header">
        <div>
          <h2 class="modal-title">☕ Pinewood Camp Café</h2>
          <p class="modal-sub">Pick any fresh camp drink — everything's on the house! Sip it as you explore.</p>
        </div>
        <button class="btn-close" data-close-modal aria-label="Close">✕</button>
      </div>
      <div class="cafe-menu-grid">${cardsHtml}</div>
      <div class="room-footer" style="margin-top:16px">
        <button class="btn-secondary" data-close-modal>Back to Patio</button>
      </div>
    `,
      'modal-wide modal-parchment'
    );

    modalBox.querySelectorAll('[data-drink]').forEach((btn) => {
      btn.addEventListener('click', () => {
        callbacks.onOrderDrink?.(btn.dataset.drink);
        closeModal();
      });
    });
  }

  // 4. TREEHOUSE INTERIOR (Tunable Radio Antenna + Handwritten Lore Notebook)
  function openTreehouseInterior() {
    let stationIdx = 0;

    openModal(
      'treehouse',
      `
      <div class="modal-header treehouse-header">
        <div>
          <h2 class="modal-title">🌲 Pine Treehouse Loft</h2>
          <p class="modal-sub">High above the canopy — a shortwave radio & an old field notebook sit by the window.</p>
        </div>
        <button class="btn-close" data-close-modal aria-label="Close">✕</button>
      </div>
      <div class="treehouse-grid">
        <div class="radio-panel">
          <div class="radio-top">
            <span class="radio-tag">SHORTWAVE ANTENNA</span>
            <span class="radio-freq" id="radio-freq-val">88.7 MHz</span>
          </div>
          <div class="radio-screen">
            <div class="radio-station-name" id="radio-station-name">${RADIO_STATIONS[0].name}</div>
            <div class="radio-wave" id="radio-wave">〰️〰️〰️</div>
            <div class="radio-transcript" id="radio-transcript">${RADIO_STATIONS[0].transcript}</div>
          </div>
          <div class="radio-controls">
            <input type="range" id="radio-slider" min="0" max="${RADIO_STATIONS.length - 1}" step="1" value="0" />
            <div class="radio-presets">
              ${RADIO_STATIONS.map(
                (st, i) => `<button class="preset-btn ${i === 0 ? 'active' : ''}" data-station="${i}">${st.freq}</button>`
              ).join('')}
            </div>
          </div>
        </div>

        <div class="lore-notebook">
          <div class="notebook-title">Harold's Field Notes</div>
          <div class="notebook-handwriting">
            <p><strong>Aug 14 —</strong> The cursors keep gathering around the big fire at dusk. Some wear caps now.</p>
            <p><strong>Aug 17 —</strong> Marked the star chart at <em>8:47</em>. Point the cliff telescope northeast to spot the convergence.</p>
            <p><strong>Aug 19 —</strong> Sketched the map inside the northern cave wall. Ring the camp gong three times if the static clears on 101.5.</p>
            <p class="notebook-margin">P.S. Check the eastern rocks for the X before high tide.</p>
          </div>
        </div>
      </div>
    `,
      'modal-wide modal-wood'
    );

    function tuneTo(idx) {
      stationIdx = idx;
      const st = RADIO_STATIONS[idx];
      modalBox.querySelector('#radio-freq-val').textContent = `${st.freq} MHz`;
      modalBox.querySelector('#radio-station-name').textContent = st.name;
      modalBox.querySelector('#radio-transcript').textContent = st.transcript;
      modalBox.querySelector('#radio-slider').value = String(idx);
      modalBox.querySelectorAll('.preset-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
      audio.playRadioStation(st.type);
    }

    audio.playRadioStation(RADIO_STATIONS[stationIdx].type);

    modalBox.querySelector('#radio-slider')?.addEventListener('input', (e) => {
      tuneTo(Number(e.target.value));
    });
    modalBox.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => tuneTo(Number(btn.dataset.station)));
    });
  }

  // 5. MYSTERIOUS CAVE INTERIOR (Interactive Lantern-lit Wall Drawings)
  function openCaveInterior() {
    openModal(
      'cave',
      `
      <div class="modal-header cave-header">
        <div>
          <h2 class="modal-title">🕯️ Inside the Northern Cave</h2>
          <p class="modal-sub">Move your cursor like a lantern to illuminate the ancient chalk drawings.</p>
        </div>
        <button class="btn-close" data-close-modal aria-label="Close">✕</button>
      </div>
      <div class="cave-stage-wrap">
        <canvas id="cave-canvas" width="680" height="360"></canvas>
      </div>
    `,
      'modal-wide modal-dark'
    );

    const c = modalBox.querySelector('#cave-canvas');
    const cctx = c.getContext('2d');
    let lx = 340;
    let ly = 180;
    let rafId = 0;

    const onMove = (e) => {
      const rect = c.getBoundingClientRect();
      lx = ((e.clientX - rect.left) / rect.width) * c.width;
      ly = ((e.clientY - rect.top) / rect.height) * c.height;
    };
    c.addEventListener('mousemove', onMove);

    function drawCaveLoop(now) {
      const t = now * 0.001;
      // Stone wall base
      cctx.fillStyle = '#1e2430';
      cctx.fillRect(0, 0, c.width, c.height);

      // Chalk drawings on stone wall
      cctx.save();
      cctx.strokeStyle = '#e2e8f0';
      cctx.fillStyle = '#e2e8f0';
      cctx.lineWidth = 2.5;
      cctx.lineCap = 'round';

      // Left drawing: Cursors gathered around campfire
      cctx.beginPath();
      cctx.arc(140, 195, 22, 0, Math.PI * 2);
      cctx.stroke();
      cctx.font = '700 22px Caveat, cursive';
      cctx.fillText('🔥 BIG FIRE', 98, 245);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const px = 140 + Math.cos(a) * 48;
        const py = 195 + Math.sin(a) * 44;
        cctx.beginPath();
        cctx.moveTo(px, py);
        cctx.lineTo(px + 10, py + 14);
        cctx.lineTo(px - 2, py + 16);
        cctx.closePath();
        cctx.stroke();
      }

      // Center drawing: Convergence Spiral & 8:47
      cctx.strokeStyle = '#93c5fd';
      cctx.beginPath();
      for (let a = 0; a < Math.PI * 6; a += 0.15) {
        const r = a * 3.4;
        const sx = 340 + Math.cos(a) * r;
        const sy = 165 + Math.sin(a) * r;
        if (a === 0) cctx.moveTo(sx, sy);
        else cctx.lineTo(sx, sy);
      }
      cctx.stroke();
      cctx.fillStyle = '#fde68a';
      cctx.font = '700 28px Caveat, cursive';
      cctx.fillText('8:47  ★  CONVERGENCE', 235, 278);

      // Right drawing: Gong x3 + Cat + Beach Tent
      cctx.strokeStyle = '#fca5a5';
      cctx.beginPath();
      cctx.arc(545, 130, 24, 0, Math.PI * 2);
      cctx.stroke();
      cctx.font = '700 22px Caveat, cursive';
      cctx.fillStyle = '#fca5a5';
      cctx.fillText('GONG x3', 510, 178);
      cctx.fillStyle = '#cbd5e1';
      cctx.fillText('101.5 MHz — HAROLD', 465, 255);
      cctx.fillText('⛺ purple beach tent', 475, 295);
      cctx.restore();

      // Darkness lantern mask
      const flicker = Math.sin(t * 9) * 5;
      const mask = cctx.createRadialGradient(lx, ly, 24, lx, ly, 165 + flicker);
      mask.addColorStop(0, 'rgba(255, 224, 150, 0.08)');
      mask.addColorStop(0.55, 'rgba(10, 14, 22, 0.65)');
      mask.addColorStop(1, 'rgba(6, 9, 15, 0.96)');
      cctx.fillStyle = mask;
      cctx.fillRect(0, 0, c.width, c.height);

      rafId = requestAnimationFrame(drawCaveLoop);
    }
    rafId = requestAnimationFrame(drawCaveLoop);

    cleanupActiveModal = () => {
      cancelAnimationFrame(rafId);
      c.removeEventListener('mousemove', onMove);
    };
  }

  // 6. TELESCOPE STAR MAP
  function openTelescopeStarMap() {
    openModal(
      'telescope',
      `
      <div class="modal-header cave-header">
        <div>
          <h2 class="modal-title">🔭 Stargazer Cliff Telescope</h2>
          <p class="modal-sub">Move your cursor across the lens to chart the camp constellations.</p>
        </div>
        <button class="btn-close" data-close-modal aria-label="Close">✕</button>
      </div>
      <div class="telescope-wrap">
        <canvas id="star-canvas" width="660" height="380"></canvas>
        <div class="telescope-readout" id="star-readout">RA 08h 47m • DEC +42° 19' — Hover stars to inspect</div>
      </div>
    `,
      'modal-wide modal-dark'
    );

    const canvas = modalBox.querySelector('#star-canvas');
    const readout = modalBox.querySelector('#star-readout');
    const sctx = canvas.getContext('2d');

    const constellations = [
      {
        name: 'The Pointer (Cursor Major)',
        stars: [
          [140, 120],
          [140, 210],
          [170, 185],
          [192, 230],
          [208, 175],
        ],
      },
      {
        name: 'The Convergence Point (8:47)',
        special: true,
        stars: [
          [340, 155],
          [390, 115],
          [435, 165],
          [385, 215],
          [340, 155],
        ],
      },
      {
        name: 'The Pink Flamingo',
        stars: [
          [520, 235],
          [555, 210],
          [575, 165],
          [550, 130],
        ],
      },
    ];

    const bgStars = Array.from({ length: 130 }, (_, i) => ({
      x: ((i * 73) % 640) + 10,
      y: ((i * 41) % 360) + 10,
      r: 0.8 + (i % 3) * 0.7,
      phase: i * 0.7,
    }));

    let mx = 330;
    let my = 190;
    let rafId = 0;

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      my = ((e.clientY - rect.top) / rect.height) * canvas.height;
    };
    canvas.addEventListener('mousemove', onMove);

    function drawStars(now) {
      const t = now * 0.001;
      const sky = sctx.createRadialGradient(330, 190, 30, 330, 190, 360);
      sky.addColorStop(0, '#101d3b');
      sky.addColorStop(1, '#040712');
      sctx.fillStyle = sky;
      sctx.fillRect(0, 0, canvas.width, canvas.height);

      // Background twinkling stars
      for (const st of bgStars) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + st.phase));
        sctx.fillStyle = `rgba(255,255,255,${a})`;
        sctx.beginPath();
        sctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        sctx.fill();
      }

      let nearestLabel = `RA 08h 47m • DEC +42° 19' — Cursor Camp Night Sky`;

      // Constellations
      for (const con of constellations) {
        sctx.strokeStyle = con.special ? 'rgba(253, 224, 71, 0.65)' : 'rgba(147, 197, 253, 0.45)';
        sctx.lineWidth = con.special ? 2.2 : 1.5;
        sctx.setLineDash([5, 5]);
        sctx.beginPath();
        con.stars.forEach(([x, y], i) => (i === 0 ? sctx.moveTo(x, y) : sctx.lineTo(x, y)));
        sctx.stroke();
        sctx.setLineDash([]);

        for (const [x, y] of con.stars) {
          if (Math.hypot(mx - x, my - y) < 42) {
            nearestLabel = `✨ Constellation: ${con.name}`;
          }
          sctx.fillStyle = con.special ? '#fde047' : '#e0f2fe';
          sctx.beginPath();
          sctx.arc(x, y, con.special ? 4.2 : 3.2, 0, Math.PI * 2);
          sctx.fill();
        }
      }

      // Lens reticle
      sctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      sctx.lineWidth = 1.5;
      sctx.beginPath();
      sctx.arc(mx, my, 24, 0, Math.PI * 2);
      sctx.moveTo(mx - 32, my);
      sctx.lineTo(mx + 32, my);
      sctx.moveTo(mx, my - 32);
      sctx.lineTo(mx, my + 32);
      sctx.stroke();

      readout.textContent = nearestLabel;
      rafId = requestAnimationFrame(drawStars);
    }
    rafId = requestAnimationFrame(drawStars);

    cleanupActiveModal = () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('mousemove', onMove);
    };
  }

  // 7. PROFILE EDITOR MODAL (Name + Flag)
  function openProfileEditor(currentName, currentFlag) {
    let selectedFlag = currentFlag;
    const grid = FLAGS.map(
      (f) =>
        `<button type="button" class="flag-choice ${f.emoji === currentFlag ? 'selected' : ''}" data-flag="${f.emoji}" title="${f.name}">${f.emoji}<span>${f.code}</span></button>`
    ).join('');

    openModal(
      'profile',
      `
      <div class="modal-header">
        <div>
          <h2 class="modal-title">🏕️ Camper Profile</h2>
          <p class="modal-sub">Update your display name and flag tag shown to other campers.</p>
        </div>
        <button class="btn-close" data-close-modal aria-label="Close">✕</button>
      </div>
      <div class="profile-name-row">
        <label for="profile-name-input">Camper Name</label>
        <input id="profile-name-input" class="profile-name-input" type="text" maxlength="20" />
      </div>
      <div class="flag-modal-grid">${grid}</div>
      <div class="room-footer" style="margin-top:16px">
        <button class="btn-primary" id="btn-save-profile" style="padding:10px 24px;font-size:16px">Save Profile</button>
      </div>
    `,
      'modal-parchment'
    );

    const nameInput = modalBox.querySelector('#profile-name-input');
    if (nameInput) nameInput.value = currentName || 'Camper';

    modalBox.querySelectorAll('[data-flag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedFlag = btn.dataset.flag;
        modalBox.querySelectorAll('[data-flag]').forEach((el) => el.classList.remove('selected'));
        btn.classList.add('selected');
        audio.playPop();
      });
    });

    const save = () => {
      const nextName = (nameInput?.value || '').trim().slice(0, 20) || 'Camper';
      callbacks.onUpdateProfile?.(nextName, selectedFlag);
      audio.playPop();
      closeModal();
    };

    modalBox.querySelector('#btn-save-profile')?.addEventListener('click', save);
    nameInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') save();
    });
  }

  return {
    openBadgeBook,
    openShop,
    openCafeMenu,
    openTreehouseInterior,
    openCaveInterior,
    openTelescopeStarMap,
    openProfileEditor,
    closeModal,
    showToast,
    isModalOpen: () => activeModal !== null,
  };
}
