// =============================================================================
// util.js — small helpers used everywhere.
// =============================================================================
BB.util = {
  // A "seeded" random number generator. Give it the same seed and it returns
  // the same sequence of numbers on every computer. That is how every player
  // builds the exact same islands without sending the whole map over the network.
  rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  // Is the point (x, z) in front of someone standing at (px, pz) and facing
  // `yaw`? minCos says how wide "in front" is (1 = dead ahead only,
  // 0 = anything in the front half). A spot right under or over them
  // (closer than `minDist` sideways) does not count as in front.
  inFront(px, pz, yaw, x, z, minCos, minDist) {
    const dx = x - px, dz = z - pz, len = Math.hypot(dx, dz);
    if (len < minDist) return false;
    return (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / len >= minCos;
  },

  // Shuffle an array in place using a seeded random function.
  shuffle(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; },
  lerp(a, b, t) { return a + (b - a) * t; },

  // A short random id like "k3v6q2rt".
  id(len = 8) {
    const s = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let out = '';
    for (let i = 0; i < len; i++) out += s[Math.floor(Math.random() * s.length)];
    return out;
  },

  // Turn a block position into one text key, e.g. "3,-2,10".
  key(x, y, z) { return x + ',' + y + ',' + z; },

  // Usernames: 3 to 16 letters, numbers or underscores, with a tiny word filter.
  cleanName(raw) {
    let n = String(raw || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
    if ((BB.BAD_WORDS || []).some(w => n.toLowerCase().includes(w))) n = '';
    return n.length >= 3 ? n : '';
  },

  // Safe text for HTML: values from other players are never treated as markup.
  esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  // Which key was pressed, as a simple name ('w', '3', ' ', 'shift').
  // Letters work on every keyboard: on a Russian one, for example, the W key
  // types another letter, so we go by its place on the keyboard. Number keys
  // always count as numbers, also while Shift is held.
  keyName(e) {
    const k = String(e.key || '').toLowerCase(), code = e.code || '';
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Key[A-Z]$/.test(code) && !/^[a-z]$/.test(k)) return code.slice(3).toLowerCase();
    return k;
  },

  // Seconds as "0:15".
  mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
};

// Small things the game remembers (your look, trophies, view, music on/off).
// Normally that is the browser's own storage. If the browser does not allow
// it, they are remembered until the page closes. The IU Arena version swaps
// this for Arena's storage (see tools/arena/arena.js).
BB.store = {
  memory: new Map(),
  get(key) {
    try { const v = localStorage.getItem(key); if (v !== null) return v; } catch (_) {}
    return this.memory.has(key) ? this.memory.get(key) : null;
  },
  set(key, value) {
    this.memory.set(key, String(value));
    try { localStorage.setItem(key, String(value)); } catch (_) {}
  },
};
