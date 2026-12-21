// =============================================================================
// store.js — small things the game remembers between visits: your look,
// trophies, wins and stats, view, music on/off.
// The normal version keeps them in the browser's own storage. If the browser
// does not allow that, they are remembered until the page closes.
// The IU Arena version does not contain this file: there, Arena keeps your
// progress (see tools/arena/arena.js).
// =============================================================================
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
  // Is this the first time the game starts in this window? Then it shows the help.
  firstTime() {
    let seen = false;
    try { seen = !!sessionStorage.getItem('bb-helped'); sessionStorage.setItem('bb-helped', '1'); } catch (_) {}
    return !seen;
  },
};
