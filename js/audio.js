// =============================================================================
// audio.js — every sound in the game, made with code (no sound files needed),
// plus the background music.
//
// Browsers only allow sound after the player clicks something, so `unlock()`
// is called from the "Enter the lobby" button.
//
// How to use it from the rest of the game:
//   BB.audio.play('jump')                 a sound right here (full volume)
//   BB.audio.play('step', 0.5, block)     quieter, and for a block type
//   BB.audio.at('break', x, y, z, block)  a sound somewhere in the world: the
//                                         further from you, the quieter
// =============================================================================
BB.audio = {
  ctx: null,
  on: true,
  listener: [0, 0, 0],   // where your ears are (set every frame by the lobby / match)

  unlock() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      this.ctx.resume();
      if (!this.bus) {
        // All sound effects go through one volume knob and a "compressor",
        // which stops many sounds at once from getting too loud.
        const c = this.ctx;
        this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -18; this.comp.ratio.value = 4;
        this.comp.connect(c.destination);
        this.bus = c.createGain(); this.bus.gain.value = 1; this.bus.connect(this.comp);
      }
    } catch (_) { this.ctx = null; }
    BB.music.start();
  },

  // ---- the two building blocks of every sound ----------------------------------
  // A beep: frequency f (Hz), length (s), wave shape, volume, slide to f2,
  // and how long to wait before it starts.
  tone(f, len, type = 'square', vol = 0.06, f2, delay = 0) {
    const c = this.ctx; if (!c || !this.on || vol <= 0) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, len / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.bus || c.destination); o.start(t); o.stop(t + len + 0.02);
  },
  // A burst of "noise" (a hiss, like water, wind or footsteps) shaped by a
  // filter that sweeps from frequency f to f2. kind = 'lowpass' (muffled,
  // deep), 'bandpass' (narrow, clicky) or 'highpass' (thin, airy).
  noise(len, vol, f, f2, kind = 'lowpass', q = 0.8, delay = 0) {
    const c = this.ctx; if (!c || !this.on || vol <= 0) return;
    if (!this.noiseBuf) {
      this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + delay;
    const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf;
    flt.type = kind; flt.Q.value = q;
    flt.frequency.setValueAtTime(f, t); flt.frequency.exponentialRampToValueAtTime(f2 || f, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(flt); flt.connect(g); g.connect(this.bus || c.destination);
    src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
  },

  // ---- what blocks are made of --------------------------------------------------
  // Groups blocks by material, so breaking wood sounds different from stone.
  material(block) {
    const B = BB.B;
    if (block === B.GRASS || block === B.LEAVES || block === B.DUSKLEAF) return 'soft';
    if (block === B.SAND || block === B.DIRT) return 'sand';
    if (block === B.PLANKS || block === B.LOG || block === B.COUNTER || block === B.TENT) return 'wood';
    if (block === B.GLASS || block === B.LIGHT || block === B.GEODE || block === B.LUM || block === B.CR || block === B.CRBLOCK) return 'glass';
    if (block === B.CU || block === B.AG || block === B.AU || block === B.CUBLOCK || block === B.AGBLOCK) return 'ore';
    if (block >= B.CUBE && block <= B.HALF) return 'built';
    return 'stone';
  },
  // What a surface sounds like underfoot: [filter frequency, filter type, extra "knock" pitch].
  surface(block) {
    const m = this.material(block);
    if (m === 'soft') return [900, 'lowpass', 0];
    if (m === 'sand') return [1400, 'lowpass', 0];
    if (m === 'wood') return [700, 'bandpass', 170];
    return [2600, 'bandpass', 0];   // stone, bricks and everything hard
  },

  // A sound somewhere in the world: quieter the further away it is, silent
  // past `range` blocks.
  at(name, x, y, z, block, range = 18) {
    const l = this.listener, d = Math.hypot(x - l[0], y - l[1], z - l[2]);
    if (d > range) return;
    this.play(name, Math.pow(1 - d / range, 1.4), block);
  },

  // ---- every sound in the game ----------------------------------------------------
  // k = loudness from 0 to 1. block = which block it is about (if any).
  play(name, k = 1, block) {
    if (!this.ctx || !this.on) return;
    // The same sound many times in a split second (like a whole light bridge
    // appearing at once) plays only once.
    const now = this.ctx.currentTime; this.lastAt = this.lastAt || {};
    if (name !== 'step' && now - (this.lastAt[name] || -1) < 0.045) return;
    this.lastAt[name] = now;
    const T = (f, len, type, vol, f2, d) => this.tone(f, len, type, vol * k, f2, d);
    const N = (len, vol, f, f2, kind, q, d) => this.noise(len, vol * k, f, f2, kind, q, d);
    switch (name) {
      // -- moving around --
      case 'jump': N(0.14, 0.05, 700, 1500, 'bandpass', 1); return T(260, 0.1, 'triangle', 0.025, 360);
      case 'land': {
        const [f, kind] = this.surface(block); k = 0.2 + 0.8 * k;
        this.noise(0.16, 0.14 * k, f * 0.6, f * 0.3, kind, 0.9);
        return this.tone(120, 0.14, 'sine', 0.12 * k, 50);
      }
      case 'step': {
        const [f, kind, knock] = this.surface(block);
        N(0.07, 0.05, f * (0.85 + Math.random() * 0.3), f * 0.6, kind, 1.2);
        if (knock) T(knock * (0.9 + Math.random() * 0.2), 0.05, 'triangle', 0.02);
        return;
      }
      case 'bump': N(0.08, 0.06, 500, 250, 'lowpass', 1); return T(150, 0.08, 'sine', 0.06, 90);     // head hits a ceiling
      case 'sprint': return N(0.3, 0.035, 500, 1700, 'bandpass', 0.7);                               // whoosh as you speed up
      case 'glide': N(0.6, 0.03, 600, 300, 'lowpass', 0.6); return T(700, 0.4, 'sine', 0.012, 900);  // Crystal glide
      case 'crouch': return N(0.1, 0.03, 1800, 900, 'bandpass', 1);
      case 'uncrouch': return N(0.1, 0.025, 900, 1800, 'bandpass', 1);
      case 'fall': N(1.3, 0.09, 500, 120, 'lowpass', 0.7); return T(320, 1.2, 'sine', 0.05, 60);     // falling into the void
      // -- water --
      case 'splash':
        N(0.55, 0.22, 2600, 380, 'lowpass', 0.7);
        N(0.3, 0.08, 900, 500, 'bandpass', 2, 0.05);
        for (let i = 0; i < 3; i++) T(900 + Math.random() * 900, 0.06, 'sine', 0.03, 1600 + Math.random() * 600, 0.08 + i * 0.07 + Math.random() * 0.06);
        return;
      case 'swim': return N(0.32, 0.07, 1200, 350, 'lowpass', 0.8);
      case 'drip': for (let i = 0; i < 4; i++) T(1100 + Math.random() * 800, 0.05, 'sine', 0.025, 1900 + Math.random() * 500, 0.12 + i * 0.19 + Math.random() * 0.12); return;
      // -- mining and building --
      case 'swing': return T(500, 0.06, 'triangle', 0.025, 300);
      case 'tick': {                                         // a crack grows while you mine
        const m = this.material(block);
        if (m === 'wood') return T(180 + Math.random() * 40, 0.05, 'triangle', 0.04);
        if (m === 'soft' || m === 'sand') return N(0.06, 0.04, 1800, 900, 'bandpass', 1);
        if (m === 'glass') return T(1400 + Math.random() * 300, 0.04, 'sine', 0.02);
        return T(220 + Math.random() * 60, 0.05, 'square', 0.022);
      }
      case 'clunk': N(0.06, 0.05, 420, 300, 'bandpass', 2); return T(95, 0.09, 'square', 0.03, 70);   // hitting a block that cannot break
      case 'break': {
        const m = this.material(block);
        if (m === 'wood') { N(0.22, 0.12, 900, 300, 'bandpass', 1.2); return T(170, 0.16, 'triangle', 0.06, 90); }
        if (m === 'soft') return N(0.25, 0.12, 3000, 700, 'lowpass', 0.8);
        if (m === 'sand') return N(0.22, 0.12, 1500, 400, 'lowpass', 0.8);
        if (m === 'glass') { N(0.2, 0.08, 4000, 2000, 'highpass', 0.8); [1568, 2093, 2637].forEach((f, i) => T(f, 0.25, 'sine', 0.025, f * 0.9, i * 0.04)); return; }
        if (m === 'ore') { N(0.2, 0.12, 2400, 800, 'bandpass', 1); T(120, 0.12, 'square', 0.04, 70); return T(1320, 0.2, 'sine', 0.02, 990, 0.03); }
        if (m === 'built') { N(0.12, 0.08, 1600, 600, 'bandpass', 1); return T(320, 0.1, 'triangle', 0.05, 160); }
        N(0.2, 0.13, 2400, 800, 'bandpass', 1); return T(110, 0.14, 'square', 0.04, 60);              // stone
      }
      case 'place': {
        const m = this.material(block);
        N(0.06, 0.06, m === 'wood' ? 700 : 1400, 500, 'bandpass', 1.5);
        return T(m === 'built' ? 180 : 140, 0.08, 'square', 0.04, 100);
      }
      case 'grow': return [523, 659, 784].forEach((f, i) => T(f, 0.3, 'sine', 0.025, f * 1.02, i * 0.06));   // a tree or ore grows back
      case 'bridge': return [660, 880, 1320, 1760].forEach((f, i) => T(f, 0.35, 'sine', 0.03, f * 1.01, i * 0.05));
      case 'fade': return T(1200, 0.3, 'sine', 0.02, 500);   // a light bridge block fades away
      case 'deny': T(240, 0.09, 'triangle', 0.04); return T(170, 0.12, 'triangle', 0.04, undefined, 0.09);   // you cannot do that
      // -- items and the shop --
      case 'pickup': return T(660, 0.08, 'triangle', 0.06, 990);
      case 'pickupOre': T(880, 0.12, 'sine', 0.05); return T(1320, 0.18, 'sine', 0.04, undefined, 0.06);
      case 'buy': T(520, 0.08, 'triangle', 0.06); return T(780, 0.12, 'triangle', 0.06, undefined, 0.08);
      case 'armor': N(0.25, 0.05, 5000, 3000, 'bandpass', 4); T(300, 0.25, 'square', 0.03, 290); return T(600, 0.35, 'triangle', 0.04, undefined, 0.05);
      case 'open': N(0.08, 0.03, 3000, 2000, 'bandpass', 1); return T(440, 0.08, 'triangle', 0.04, 660);
      case 'close': N(0.08, 0.03, 2000, 3000, 'bandpass', 1); return T(660, 0.08, 'triangle', 0.035, 440);
      case 'select': return T(1200, 0.03, 'square', 0.012);
      case 'shape': return T(700, 0.06, 'triangle', 0.035, 950);
      case 'click': return T(1000, 0.03, 'triangle', 0.03);
      case 'page': return N(0.14, 0.04, 3200, 1800, 'bandpass', 0.8);
      case 'notify': return T(880, 0.12, 'sine', 0.018, 990);
      // -- powers --
      case 'power': return T(440, 0.2, 'triangle', 0.06, 1320);
      case 'recharge': return T(300, 0.12, 'triangle', 0.03, 260);
      // -- fighting --
      case 'hit': return T(120, 0.12, 'sawtooth', 0.08, 60);                                       // you got hit
      case 'thwack': N(0.08, 0.08, 1300, 600, 'bandpass', 1.5); return T(210, 0.1, 'triangle', 0.05, 100);   // someone else got hit
      case 'heal': return T(520, 0.3, 'sine', 0.03, 780);
      case 'sip': return [0, 0.45, 0.9].forEach(d => { N(0.16, 0.05, 900, 1700, 'bandpass', 3, d); T(260, 0.09, 'sine', 0.04, 180, d + 0.16); });   // drinking tea
      case 'warm': return [392, 494, 587, 784].forEach((f, i) => T(f, 0.4, 'sine', 0.035, f * 1.01, i * 0.07));                              // the tea works
      case 'reward': return [784, 1175].forEach((f, i) => T(f, 0.18, 'triangle', 0.05, undefined, 0.15 + i * 0.09));                       // a knockout pays
      case 'throw': return N(0.22, 0.09, 700, 2200, 'bandpass', 1.2);
      case 'gust': N(0.5, 0.22, 1800, 260, 'lowpass', 0.8); N(0.4, 0.08, 500, 2600, 'bandpass', 1.5); return T(330, 0.35, 'sine', 0.05, 110);   // a Gust orb bursts
      case 'heartbeat': T(62, 0.12, 'sine', 0.12, 45); return T(58, 0.12, 'sine', 0.09, 42, 0.22);
      case 'ko': return T(300, 0.5, 'sawtooth', 0.07, 60);                                         // you were knocked out
      case 'koOther': return T(420, 0.35, 'triangle', 0.04, 130);
      case 'eliminated': return [392, 330, 262].forEach((f, i) => T(f, 0.3, 'triangle', 0.05, undefined, i * 0.18));
      case 'respawn': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.25, 'sine', 0.035, undefined, i * 0.07)); return N(0.5, 0.03, 1500, 5000, 'bandpass', 1);
      // -- Beacons --
      case 'beacon': return T(880, 0.15, 'triangle', 0.05, 440);
      case 'shield': T(990, 0.6, 'sine', 0.03, 1050); return T(1480, 0.6, 'sine', 0.02, 1560, 0.05);
      case 'upgrade': return [440, 660, 880, 1320].forEach((f, i) => T(f, 0.45, 'sine', 0.035, f * 1.01, i * 0.09));
      case 'alarm': return [0, 0.22, 0.44].forEach(d => { T(988, 0.1, 'triangle', 0.07, 740, d); });   // someone is near your Beacon
      case 'broken': return T(200, 0.9, 'sawtooth', 0.08, 40);
      // -- the match --
      case 'teleport': N(0.6, 0.06, 300, 3000, 'bandpass', 2); return T(200, 0.6, 'sine', 0.04, 1200);
      case 'count': return T(600, 0.1, 'triangle', 0.06);
      case 'go': return T(900, 0.4, 'triangle', 0.08, 1400);
      case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.25, 'triangle', 0.07, undefined, i * 0.14)); return;
      case 'lose': return [523, 440, 349, 262].forEach((f, i) => T(f, 0.35, 'triangle', 0.05, undefined, i * 0.22));
      case 'cancel': T(330, 0.15, 'triangle', 0.05); return T(262, 0.25, 'triangle', 0.05, undefined, 0.15);
      // -- the lobby --
      case 'enter': return [523, 659, 784].forEach((f, i) => T(f, 0.3, 'sine', 0.04, undefined, i * 0.1));
      case 'queue': T(600, 0.1, 'sine', 0.05); return T(900, 0.15, 'sine', 0.05, undefined, 0.1);
      case 'unqueue': T(900, 0.1, 'sine', 0.05); return T(600, 0.15, 'sine', 0.05, undefined, 0.1);
      // -- nature (see ambient below) --
      case 'bird': {
        const f = 2200 + Math.random() * 1200, n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) T(f, 0.07, 'sine', 0.012, f * (1.2 + Math.random() * 0.3), i * 0.11);
        return;
      }
      case 'cricket': for (let i = 0; i < 4; i++) T(4300, 0.03, 'sine', 0.006, undefined, i * 0.06); return;
      case 'crackle': for (let i = 0; i < 3; i++) N(0.025, 0.05, 2500 + Math.random() * 2000, 1500, 'bandpass', 3, Math.random() * 0.3); return;
      case 'water': return N(0.5, 0.025, 700, 400, 'lowpass', 2);
      case 'wind': return N(2.5, 0.02, 300, 600, 'bandpass', 0.6);
    }
  },

  // Footsteps of OTHER players near you (o = anything to keep a timer on).
  remoteSteps(o, dt, x, y, z, moving, sprinting, world) {
    if (!moving) { o.stepT = 0; return; }
    o.stepT = (o.stepT || 0) + dt;
    if (o.stepT < (sprinting ? 0.27 : 0.38)) return;
    o.stepT = 0;
    const below = world.get(Math.floor(x), Math.floor(y - 0.1), Math.floor(z));
    if (below && below !== BB.B.WATER) this.at('step', x, y, z, below, 14);
  },

  // ---- background nature sounds -----------------------------------------------------
  // Called every frame by the lobby and the match: birds by day, crickets at
  // night, a crackle near a campfire, a burble near water, and soft wind.
  ambient(dt, world, night) {
    if (!this.ctx || !this.on) return;
    this.ambT = (this.ambT || 0) - dt;
    if (this.ambT > 0) return;
    this.ambT = 0.4;
    const [x, y, z] = this.listener, B = BB.B;
    if (Math.random() < 0.05 * (1 - night)) this.play('bird', 0.6 + Math.random() * 0.4);
    if (Math.random() < 0.12 * night) this.play('cricket', 0.5 + Math.random() * 0.5);
    if (Math.random() < 0.015) this.play('wind');
    // Look around you for a campfire or water (only a few cells per check).
    let fire = 99, water = 99;
    for (let i = 0; i < 40; i++) {
      const dx = Math.floor(Math.random() * 13) - 6, dy = Math.floor(Math.random() * 5) - 3, dz = Math.floor(Math.random() * 13) - 6;
      const id = world.get(Math.floor(x) + dx, Math.floor(y) + dy, Math.floor(z) + dz), d = Math.hypot(dx, dy, dz);
      if (id === B.FIREPIT) fire = Math.min(fire, d); else if (id === B.WATER) water = Math.min(water, d);
    }
    if (fire < 7 && Math.random() < 0.7) this.play('crackle', 1 - fire / 7);
    if (water < 7 && Math.random() < 0.3) this.play('water', 1 - water / 7);
  },
};

// =============================================================================
// MUSIC — background music composed by code while you play (original, no
// music files). There are several SONGS, each with its own key, chords,
// speed and rhythm. Every couple of minutes the music moves on to another
// song, so it never gets stale.
//
// Each song has layers that join in as things get more exciting:
//   level 0 (title and lobby): soft chords, a deep bass, gentle bells, a shaker
//   level 1 (a match):         + a soft kick drum and a rippling arpeggio
//   level 2 (the final fight): + a light snare and a brighter sound
// Everything goes through a soft filter so it never sounds harsh.
// Press M (or the note button) to turn the music off or on.
// =============================================================================
BB.music = {
  VOLUME: 0.3,         // how loud the music is next to the sound effects (0..1)
  SONG_CHORDS: 24,     // chords per song before switching (about 2 minutes)
  // Notes are MIDI numbers (60 = middle C). chords: the bass note first, then
  // the chord. scale: notes the bells and arpeggio may use. arp: which chord
  // notes the arpeggio plays, in order (one per step). bpm: speed.
  SONGS: [
    { name: 'Drift', bpm: 84, chords: [[36, 55, 64, 71], [33, 52, 60, 67], [29, 57, 64, 69], [31, 55, 59, 64]],
      scale: [72, 74, 76, 79, 81, 84, 86, 88], arp: [0, 1, 2, 1, 2, 0, 1, 2], wave: 'triangle' },
    { name: 'Ember', bpm: 92, chords: [[33, 57, 60, 64, 71], [29, 53, 57, 60, 64], [36, 55, 60, 64, 67], [31, 55, 59, 62, 67]],
      scale: [69, 72, 74, 76, 79, 81, 84, 86], arp: [0, 2, 1, 3, 0, 2, 1, 3], wave: 'triangle' },
    { name: 'Skyline', bpm: 96, chords: [[38, 57, 60, 65, 72], [40, 55, 59, 64, 67], [41, 57, 60, 64, 69], [40, 55, 59, 64, 71]],
      scale: [74, 76, 77, 79, 81, 84, 86, 88], arp: [0, 1, 2, 3, 2, 1, 0, 2], wave: 'sine' },
    { name: 'Glow', bpm: 88, chords: [[40, 55, 59, 62, 66], [36, 55, 59, 64, 67], [43, 55, 59, 62, 67], [38, 54, 57, 62, 64]],
      scale: [71, 74, 76, 78, 79, 83, 86, 88], arp: [0, 1, 3, 1, 2, 1, 3, 1], wave: 'triangle' },
    { name: 'Crystal', bpm: 100, chords: [[41, 57, 60, 64, 67], [43, 55, 59, 62, 69], [45, 57, 60, 64, 67], [40, 55, 59, 64, 71]],
      scale: [72, 76, 77, 79, 81, 84, 88, 89], arp: [2, 1, 0, 1, 3, 1, 0, 1], wave: 'sine' },
  ],
  started: false,
  on: true,
  level: 0,

  start() {
    const c = BB.audio.ctx;
    if (!c || this.started) return;
    this.started = true;
    this.on = BB.store.get('bb-music') !== 'off';
    // Sound path: notes -> soft filter -> (dry + echo) -> music volume -> speakers.
    this.out = c.createGain(); this.out.gain.value = 0.0001; this.out.connect(c.destination);
    this.soft = c.createBiquadFilter(); this.soft.type = 'lowpass'; this.soft.frequency.value = 2000; this.soft.Q.value = 0.5;
    this.soft.connect(this.out);
    // A gentle echo makes everything sound like it is in a big open space.
    this.echo = c.createDelay(2);
    const fb = c.createGain(); fb.gain.value = 0.3;
    const wet = c.createGain(); wet.gain.value = 0.25;
    this.soft.connect(this.echo); this.echo.connect(fb); fb.connect(this.echo); this.echo.connect(wet); wet.connect(this.out);
    this.song = Math.floor(Math.random() * this.SONGS.length);
    this.useSong(this.song);
    this.chord = 0; this.chordsPlayed = 0; this.step = 0;
    this.nextStep = c.currentTime + 0.3;
    // Plan the next notes a little ahead of time, so they play exactly on time.
    this.timer = setInterval(() => this.plan(), 150);
    document.addEventListener('visibilitychange', () => this.fade());
    this.fade();
  },
  useSong(i) {
    const s = this.SONGS[i];
    this.stepS = 60 / s.bpm / 2;   // one step = half a beat
    if (this.echo) this.echo.delayTime.value = this.stepS * 3;
  },
  // How exciting the music should be: 0 = calm, 1 = match, 2 = final fight.
  setLevel(n) {
    if (n === this.level) return;
    this.level = n;
    const c = BB.audio.ctx;
    if (c && this.soft) this.soft.frequency.setTargetAtTime(n >= 2 ? 2800 : n === 1 ? 2300 : 2000, c.currentTime, 2);
  },
  // Move on to another song (a different one from now).
  nextSong() {
    let n = this.song;
    while (n === this.song && this.SONGS.length > 1) n = Math.floor(Math.random() * this.SONGS.length);
    this.song = n; this.useSong(n); this.chord = 0; this.chordsPlayed = 0;
  },
  // Fade the music in or out (out while it is switched off or the game is hidden).
  fade() {
    const c = BB.audio.ctx; if (!c || !this.out) return;
    const want = this.on && !document.hidden ? this.VOLUME : 0.0001;
    this.out.gain.cancelScheduledValues(c.currentTime);
    this.out.gain.setTargetAtTime(want, c.currentTime, want > 0.01 ? 1.5 : 0.3);
  },
  toggle() {
    this.on = !this.on;
    BB.store.set('bb-music', this.on ? 'on' : 'off');
    this.fade();
    return this.on;
  },
  hz: (n) => 440 * Math.pow(2, (n - 69) / 12),
  // One note. Fades in over `rise` seconds; with `fall` it holds and then fades
  // out over the last `fall` seconds (smooth chords), without it it starts
  // fading right away (like a bell or a plucked string).
  note(n, t, len, vol, type, rise, fall) {
    const c = BB.audio.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = this.hz(n);
    o.detune.value = (Math.random() - 0.5) * 8;   // a tiny bit out of tune sounds warmer
    g.gain.setValueAtTime(0.0001, t);
    if (fall) {
      g.gain.linearRampToValueAtTime(vol, t + rise);
      g.gain.setValueAtTime(vol, t + Math.max(rise, len - fall));
      g.gain.linearRampToValueAtTime(0, t + len);
    } else {
      g.gain.exponentialRampToValueAtTime(vol, t + rise);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    }
    o.connect(g); g.connect(this.soft); o.start(t); o.stop(t + len + 0.1);
  },
  // Drums, made from short sounds too.
  kick(t, vol) {
    const c = BB.audio.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.35);   // skips the echo, so it stays tight
  },
  hiss(t, len, vol, f, kind) {
    const c = BB.audio.ctx, A = BB.audio;
    if (!A.noiseBuf) A.noise(0.01, 0.0001, 1000);   // makes the shared noise sample
    if (!A.noiseBuf) return;
    const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    src.buffer = A.noiseBuf; flt.type = kind; flt.frequency.value = f; flt.Q.value = 0.9;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(flt); flt.connect(g); g.connect(this.out); src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
  },
  plan() {
    const c = BB.audio.ctx;
    if (!c || document.hidden || !this.on) {   // paused: skip ahead quietly
      if (c) this.nextStep = Math.max(this.nextStep, c.currentTime + 0.3);
      return;
    }
    const ahead = c.currentTime + 0.8, L = this.level;
    while (this.nextStep < ahead) {
      const t = this.nextStep, song = this.SONGS[this.song], s = this.step % 16, ch = song.chords[this.chord];
      const chordLen = this.stepS * 16;
      // Start of a chord (every 16 steps = 2 bars): pad + bass.
      if (s === 0) {
        for (const n of ch.slice(1)) this.note(n, t, chordLen + 1.5, 0.022, 'triangle', 1.2, 1.5);
        this.note(ch[0] + 12, t, chordLen + 1, 0.05, 'sine', 0.6, 1);
      }
      // Bass: a little walking pattern (root, fifth, octave) on the beats.
      if (s % 4 === 0 && s > 0) this.note(ch[0] + 12 + [0, 7, 12, 7][s / 4], t, this.stepS * 3, 0.035, 'sine', 0.03);
      // Shaker: very quiet ticks, a little louder on the off-beats.
      if (s % 2 === 1 || L >= 2) this.hiss(t, 0.05, (s % 2 ? 0.018 : 0.01) * (L ? 1 : 0.6), 7000, 'highpass');
      if (L >= 1) {
        // Kick drum on the 1 and the 3 (soft, more a heartbeat than a thump).
        if (s % 8 === 0 || (L >= 2 && s % 8 === 6 && Math.random() < 0.5)) this.kick(t, s % 8 === 0 ? 0.16 : 0.09);
        // Arpeggio: the chord's notes one after another, an octave up.
        const notes = ch.slice(1), n = notes[song.arp[s % 8] % notes.length] + 12;
        if (Math.random() < (L >= 2 ? 0.95 : 0.8)) this.note(n, t, this.stepS * 2.5, 0.016, song.wave, 0.01);
      }
      // Light snare on 2 and 4 in the final fight.
      if (L >= 2 && s % 8 === 4) this.hiss(t, 0.12, 0.035, 1800, 'bandpass');
      // Bells: a little tune that wanders, more often in calm moments.
      if (s % 2 === 0 && Math.random() < (L ? 0.18 : 0.3)) {
        this.bell = Math.max(0, Math.min(song.scale.length - 1, (this.bell ?? 3) + Math.floor(Math.random() * 5) - 2));
        this.note(song.scale[this.bell], t, 2.2, 0.024, 'sine', 0.02);
        this.note(song.scale[this.bell] + 12, t, 1, 0.005, 'sine', 0.02);   // faint shimmer on top
      }
      this.nextStep += this.stepS;
      this.step++;
      if (this.step % 16 === 0) {
        this.chord = (this.chord + 1) % song.chords.length;
        if (++this.chordsPlayed >= this.SONG_CHORDS && this.chord === 0) this.nextSong();
      }
    }
  },
};
