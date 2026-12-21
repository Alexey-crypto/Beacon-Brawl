// =============================================================================
// stats.js — your WINS AND STATS: how many matches you played and won in every
// mode, your knockouts, broken Beacons and winning streak.
// They are saved in this browser (or in your Arena progress), next to your name
// and trophies. Practice does not count.
// =============================================================================
(function () {
  const COUNTS = ['ko', 'down', 'bk', 'streak', 'best'];   // knockouts, times knocked out, Beacons broken, wins in a row (now / best)
  const n = v => Number.isInteger(v) && v > 0 ? Math.min(v, 999999) : 0;

  BB.stats = {
    // Saved data can be old or damaged: only take over sensible numbers.
    clean(d) {
      if (!d || typeof d !== 'object') d = {};
      const s = { modes: {} };
      for (const k of COUNTS) s[k] = n(d[k]);
      for (const m of BB.MODES) {
        const o = (d.modes && d.modes[m.id]) || {}, p = n(o.p);
        if (p) s.modes[m.id] = { p, w: Math.min(p, n(o.w)) };   // p = played, w = won
      }
      return s;
    },
    load() { try { return this.clean(JSON.parse(BB.store.get('bb-stats'))); } catch (_) { return this.clean(); } },
    change(fn) { const s = this.load(); fn(s); BB.store.set('bb-stats', JSON.stringify(s)); return s; },
    add(what) { this.change(s => { s[what]++; }); },
    // A match counts as played the moment it starts, so leaving in the middle does not
    // hide a loss. The streak goes on when you win: remember it until then.
    start(mode) {
      const before = this.load().streak;
      this.change(s => { const m = s.modes[mode] = s.modes[mode] || { p: 0, w: 0 }; m.p++; s.streak = 0; });
      return before;
    },
    win(mode, before) {
      return this.change(s => { const m = s.modes[mode] = s.modes[mode] || { p: 1, w: 0 }; m.w = Math.min(m.p, m.w + 1); s.streak = before + 1; s.best = Math.max(s.best, s.streak); });
    },
    // [wins, matches] of all modes together. The other players in the lobby see these two numbers.
    total(s = this.load()) { return Object.values(s.modes).reduce((t, m) => [t[0] + m.w, t[1] + m.p], [0, 0]); },
  };
})();
