// Playful Cartoonish Procedural Web Audio Engine + Spatial Camp Ambience
class CampAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.initialized = false;

    this.masterGain = null;
    this.compressor = null;
    this.oceanGain = null;
    this.fireGain = null;
    this.forestGain = null;

    this.radioNodes = null;
    this.radioActive = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.14;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.78;

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.setupAmbience();
    this.initialized = true;
  }

  get dest() {
    return this.compressor || this.masterGain;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  createNoiseBuffer(seconds = 3) {
    const sampleRate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, sampleRate * seconds, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    return buffer;
  }

  setupAmbience() {
    const noiseBuf = this.createNoiseBuffer(4);

    // 1. Ocean surf
    const oceanSrc = this.ctx.createBufferSource();
    oceanSrc.buffer = noiseBuf;
    oceanSrc.loop = true;
    const oceanFilter = this.ctx.createBiquadFilter();
    oceanFilter.type = 'lowpass';
    oceanFilter.frequency.value = 340;
    const waveLfo = this.ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.15;
    const waveLfoGain = this.ctx.createGain();
    waveLfoGain.gain.value = 170;
    waveLfo.connect(waveLfoGain);
    waveLfoGain.connect(oceanFilter.frequency);
    waveLfo.start();
    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.value = 0;
    oceanSrc.connect(oceanFilter);
    oceanFilter.connect(this.oceanGain);
    this.oceanGain.connect(this.dest);
    oceanSrc.start();

    // 2. Campfire warm crackle
    const fireSrc = this.ctx.createBufferSource();
    fireSrc.buffer = noiseBuf;
    fireSrc.loop = true;
    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'bandpass';
    fireFilter.frequency.value = 950;
    fireFilter.Q.value = 1.4;
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    fireSrc.connect(fireFilter);
    fireFilter.connect(this.fireGain);
    this.fireGain.connect(this.dest);
    fireSrc.start();

    // 3. Forest soft breeze
    const forestSrc = this.ctx.createBufferSource();
    forestSrc.buffer = noiseBuf;
    forestSrc.loop = true;
    const forestFilter = this.ctx.createBiquadFilter();
    forestFilter.type = 'bandpass';
    forestFilter.frequency.value = 540;
    forestFilter.Q.value = 0.9;
    this.forestGain = this.ctx.createGain();
    this.forestGain.gain.value = 0.025;
    forestSrc.connect(forestFilter);
    forestFilter.connect(this.forestGain);
    this.forestGain.connect(this.dest);
    forestSrc.start();
  }

  updateSpatialAmbience(playerX, playerY, campfireX, campfireY) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const distBeach = Math.max(0, 1850 - playerY);
    const oceanVol = Math.max(0, Math.min(0.14, (1 - distBeach / 720) * 0.14));
    this.oceanGain.gain.setTargetAtTime(oceanVol, now, 0.25);

    const distFire = Math.hypot(playerX - campfireX, playerY - campfireY);
    const fireVol = Math.max(0, Math.min(0.1, (1 - distFire / 460) * 0.1));
    this.fireGain.gain.setTargetAtTime(fireVol, now, 0.2);

    const forestVol = Math.max(0.012, Math.min(0.05, (1 - playerY / 2100) * 0.05));
    this.forestGain.gain.setTargetAtTime(forestVol, now, 0.3);
  }

  playTone(freq, duration = 0.15, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.dest);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  // Juicy cartoon bubble pop!
  playPop() {
    this.playTone(340, 0.075, 'sine', 0.15, 760);
    this.playTone(760, 0.04, 'triangle', 0.07, 520, 0.045);
  }

  // Cute Animal-Crossing / Club-Penguin style syllable chat chirp!
  playChatPop(isSelf = false) {
    const base = isSelf ? 520 : 440;
    this.playTone(base, 0.055, 'sine', 0.1, base * 1.35, 0);
    this.playTone(base * 1.25, 0.06, 'triangle', 0.08, base * 1.55, 0.045);
  }

  playPrivateChatPop() {
    this.playTone(587.33, 0.07, 'triangle', 0.11, 660, 0);
    this.playTone(880, 0.11, 'sine', 0.11, 987.77, 0.065);
  }

  // Sparkly cartoon harp glissando!
  playShellCollect() {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 0.14, n * 1.02, i * 0.045);
    });
  }

  // Joyful summer-camp brass/marimba badge fanfare!
  playBadgeUnlock() {
    const seq = [
      [523.25, 0.13, 0],
      [659.25, 0.13, 0.08],
      [783.99, 0.13, 0.16],
      [1046.5, 0.34, 0.24],
      [1318.5, 0.38, 0.32],
    ];
    for (const [f, d, t] of seq) {
      this.playTone(f, d, 'triangle', 0.17, null, t);
      this.playTone(f * 0.5, d, 'sine', 0.09, null, t);
    }
  }

  // Comedic cartoon KERPLUNK & bubble splash!
  playSplash(big = false) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = big ? 0.65 : 0.28;
    const buf = this.createNoiseBuffer(1);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(big ? 1350 : 1600, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.3 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.dest);
    src.start(now);
    src.stop(now + dur);

    if (big) {
      // Silly kerplunk + rising bubbles!
      this.playTone(260, 0.22, 'sine', 0.22, 65, 0);
      this.playTone(320, 0.09, 'sine', 0.12, 680, 0.12);
      this.playTone(420, 0.09, 'sine', 0.11, 860, 0.2);
      this.playTone(540, 0.1, 'sine', 0.1, 1040, 0.28);
    } else {
      this.playTone(310, 0.09, 'sine', 0.1, 560, 0.02);
    }
  }

  // True cartoon wobble spring BOIOIOIOING!!
  playBoing(pitchMult = 1) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(490 * pitchMult, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(280 * pitchMult, now + 0.55);

    lfo.type = 'sine';
    lfo.frequency.value = 20;
    lfoGain.gain.setValueAtTime(65 * pitchMult, now);
    lfoGain.gain.exponentialRampToValueAtTime(6, now + 0.52);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    osc.connect(gain);
    gain.connect(this.dest);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.6);
    lfo.stop(now + 0.6);
  }

  // Classic cartoon slide whistle swoosh for the mega curvy slide!
  playSlide() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    // Wheeeee curve down -> bend up -> swoop down -> pop!
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.85);
    osc.frequency.exponentialRampToValueAtTime(320, now + 1.45);
    osc.frequency.exponentialRampToValueAtTime(640, now + 1.62);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.setValueAtTime(0.13, now + 1.45);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.68);

    osc.connect(gain);
    gain.connect(this.dest);
    osc.start(now);
    osc.stop(now + 1.72);
  }

  // Treetop zipline whirring pulley!
  playZipline() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + 1.1);

    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 1.2);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.dest);
    osc.start(now);
    osc.stop(now + 1.35);
  }

  // Cartoon rubbery soccer ball kick!
  playKick() {
    this.playTone(190, 0.12, 'sine', 0.24, 58);
    this.playTone(340, 0.05, 'triangle', 0.11, 140);
  }

  // Party horn + cheerful goal fanfare!
  playGoalCheer() {
    this.playTone(392, 0.12, 'sawtooth', 0.08, 410, 0);
    this.playTone(523.25, 0.28, 'sawtooth', 0.08, 535, 0.12);
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, i) => {
      this.playTone(n, 0.36, 'triangle', 0.15, null, 0.08 + i * 0.06);
    });
  }

  // Expressive cartoon cat "mrrrow~" + purr!
  playCatPurr() {
    this.playTone(460, 0.13, 'triangle', 0.13, 780, 0);
    this.playTone(780, 0.17, 'sine', 0.12, 490, 0.12);
  }

  // Hilarious cartoon rubber duck QUACK!
  playQuack() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.16);

    filter.type = 'bandpass';
    filter.Q.value = 4.2;
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.dest);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Giant Camp Xylophone musical note!
  playXylophone(freq) {
    this.playTone(freq, 0.38, 'sine', 0.22, null, 0);
    this.playTone(freq * 2, 0.14, 'triangle', 0.08, null, 0);
    this.playTone(freq * 3, 0.06, 'sine', 0.05, null, 0);
  }

  // Warm wooden campfire bongo drum!
  playBongo(pitch = 180) {
    this.playTone(pitch * 1.35, 0.16, 'sine', 0.26, pitch * 0.78);
    this.playTone(pitch * 2.2, 0.045, 'triangle', 0.09, pitch);
  }

  // Cartoon firework whistle + colorful crackle boom!
  playFirework() {
    this.playTone(480, 0.42, 'sine', 0.11, 1480, 0);
    // Burst pop at 0.44s
    setTimeout(() => {
      if (!this.initialized || !this.ctx || this.muted) return;
      this.playTone(150, 0.22, 'sine', 0.24, 42);
      const buf = this.createNoiseBuffer(0.6);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 900;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.45);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.dest);
      src.start();
      src.stop(this.ctx.currentTime + 0.46);
      // Twinkle sparkles
      [1046, 1318, 1568, 2093].forEach((f, idx) => {
        this.playTone(f, 0.14, 'sine', 0.07, f * 0.96, 0.05 + idx * 0.04);
      });
    }, 430);
  }

  playWaterGarden() {
    [420, 520, 660, 790, 960].forEach((f, i) => {
      this.playTone(f, 0.12, 'sine', 0.11, f * 1.15, i * 0.05);
    });
  }

  playSmoreReady() {
    this.playTone(587.33, 0.12, 'triangle', 0.16, null, 0);
    this.playTone(880, 0.22, 'triangle', 0.17, null, 0.08);
  }

  playGong() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const freqs = [110, 164.8, 223, 311, 442];
    freqs.forEach((f, idx) => {
      this.playTone(f, 2.4 - idx * 0.25, idx % 2 === 0 ? 'sine' : 'triangle', 0.16 / (idx + 1), f * 0.985);
    });
  }

  playLockedDoor() {
    this.playTone(140, 0.06, 'square', 0.09, 95, 0);
    this.playTone(130, 0.07, 'square', 0.09, 88, 0.09);
  }

  playShopBuy() {
    this.playTone(784, 0.1, 'triangle', 0.18, null, 0);
    this.playTone(1046.5, 0.16, 'triangle', 0.18, null, 0.075);
    this.playTone(1568, 0.26, 'sine', 0.15, null, 0.15);
  }

  playWiggleChirp() {
    const base = 540 + Math.random() * 260;
    this.playTone(base, 0.075, 'sine', 0.085, base * 1.35);
  }

  playFishCatch() {
    this.playSplash(false);
    this.playTone(523.25, 0.12, 'triangle', 0.15, null, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.15, null, 0.17);
    this.playTone(1046.5, 0.24, 'sine', 0.14, null, 0.26);
  }

  playPuppyBark() {
    this.playTone(340, 0.08, 'sawtooth', 0.11, 560, 0);
    this.playTone(540, 0.09, 'triangle', 0.12, 290, 0.06);
    this.playTone(380, 0.09, 'sawtooth', 0.11, 610, 0.18);
  }

  playBalloonPop() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(380, 0.055, 'sine', 0.26, 95);
    const buf = this.createNoiseBuffer(0.15);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(g);
    g.connect(this.dest);
    src.start(now);
    src.stop(now + 0.1);
  }

  playSwish() {
    this.playTone(620, 0.14, 'triangle', 0.15, 980, 0);
    this.playTone(980, 0.22, 'sine', 0.16, 1318, 0.09);
  }

  playGolfCup() {
    this.playTone(460, 0.06, 'sine', 0.16, 320, 0);
    this.playTone(660, 0.08, 'triangle', 0.14, 880, 0.08);
    this.playTone(1046.5, 0.24, 'sine', 0.15, null, 0.15);
  }

  playAffection() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone(f, 0.22, 'sine', 0.12, f * 1.03, i * 0.065));
  }

  playYum() {
    this.playTone(420, 0.08, 'sine', 0.14, 680, 0);
    this.playTone(540, 0.1, 'triangle', 0.14, 820, 0.09);
  }

  playFountainWish() {
    this.playTone(1318.5, 0.07, 'sine', 0.14, 987.77, 0);
    this.playTone(340, 0.11, 'sine', 0.12, 680, 0.05);
    [659.25, 783.99, 987.77, 1318.5, 1567.98].forEach((f, i) => {
      this.playTone(f, 0.24, 'triangle', 0.11, f * 1.02, 0.11 + i * 0.055);
    });
  }

  playDrinkSlurp() {
    // Playful cartoon sip-slurp + refreshing chime!
    this.playTone(260, 0.14, 'sine', 0.12, 740, 0);
    this.playTone(587.33, 0.12, 'triangle', 0.13, 880, 0.14);
    this.playTone(1046.5, 0.18, 'sine', 0.11, null, 0.24);
  }

  playBubblePop() {
    this.playTone(460, 0.065, 'sine', 0.14, 1120);
  }

  playBowlingStrike() {
    // Clattering wooden pins + cheerful strike fanfare!
    [520, 440, 610, 390].forEach((f, i) => {
      this.playTone(f, 0.08, 'triangle', 0.14, f * 0.72, i * 0.035);
    });
    this.playTone(659.25, 0.16, 'triangle', 0.14, null, 0.18);
    this.playTone(1046.5, 0.28, 'triangle', 0.16, null, 0.28);
  }

  playRadioStation(type) {
    this.stopRadio();
    if (!this.initialized || !this.ctx || this.muted) return;
    this.radioActive = true;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.075;
    gain.connect(this.dest);
    const nodes = [gain];

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(3);
    noise.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = type === 'static' ? 1600 : 1200;
    const nGain = this.ctx.createGain();
    nGain.gain.value = type === 'static' ? 0.55 : 0.14;
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(gain);
    noise.start();
    nodes.push(noise);

    let intervalId = null;
    if (type === 'music') {
      const notes = [392, 440, 493.88, 587.33, 659.25, 587.33, 493.88, 440];
      let step = 0;
      intervalId = setInterval(() => {
        if (!this.radioActive) return;
        this.playTone(notes[step % notes.length], 0.42, 'sine', 0.065);
        step++;
      }, 480);
    } else if (type === 'harold1' || type === 'harold2') {
      const seq = type === 'harold1' ? [311, 370, 293, 440, 277] : [261, 329, 246, 392, 220];
      let step = 0;
      intervalId = setInterval(() => {
        if (!this.radioActive) return;
        this.playTone(seq[step % seq.length], 0.25, 'triangle', 0.06);
        step++;
      }, 650);
    }

    this.radioNodes = { nodes, intervalId };
  }

  stopRadio() {
    this.radioActive = false;
    if (this.radioNodes) {
      if (this.radioNodes.intervalId) clearInterval(this.radioNodes.intervalId);
      for (const n of this.radioNodes.nodes) {
        try {
          if (n.stop) n.stop();
          if (n.disconnect) n.disconnect();
        } catch {
          // ignore
        }
      }
      this.radioNodes = null;
    }
  }
}

export const audio = new CampAudio();
