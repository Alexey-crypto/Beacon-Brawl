// =============================================================================
// host.js — the MATCH SERVER ("host").
//
// One player's browser runs this for each match. It is the only place that
// decides what really happens: mining, placing, hits, Beacon damage,
// purchases, knockouts, respawns and the winner ("server-authoritative").
//
// How it talks:
//  - Players put their REQUESTS ("I want to mine 3,-2,10") into their shared
//    presence. The host reads them, checks they are allowed, and applies them.
//  - The host sends the RESULTS to everyone as numbered EVENTS on the 'ev'
//    topic. Every player applies the events in order. If a player misses some
//    numbers, they ask again (presence `need`) and the host sends them again.
//
// Event list (each is a small array):
//  ['b', x, y, z, id]                  a block changed
//  ['inv', slot, inventory, armor]     a player's items changed
//  ['hp', slot, hp]                    a player's health changed
//  ['hit', slot, kx, ky, kz, bySlot]   a player was hit (with knockback)
//  ['ko', slot, bySlot, out, cause, paid]   a player was knocked out (out=1: eliminated, paid=1: bySlot got the reward)
//  ['throw', nr, slot, x, y, z, vx, vy, vz]   a Gust orb flies (every screen draws the same path)
//  ['burst', nr, x, y, z]              Gust orb number nr bursts here
//  ['drink', slot, state]              Ember tea: 1 = starts drinking, 2 = finished, 0 = stopped (the tea is kept)
//  ['spawn', slot]                     a player (re)spawned at home
//  ['bcn', team, hp, shield, broken, bySlot]   a Beacon changed
//  ['up', team, name]                  a Beacon got an upgrade ('heal', 'alarm' or 'grow')
//  ['alarm', team, bySlot]             somebody came near a Beacon that has the alarm
//  ['st', slot, alive, out]            who is in the game (sent after a change of host)
//  ['edge', r]                         the map crumbled: nothing is left further than r from the center
//  ['start'] / ['win', team] / ['cancel', reason] / ['host', peer]
// =============================================================================
(function () {
  const C = BB.CONFIG, B = BB.B;
  const emptyInv = () => ({ wood: 0, cu: 0, ag: 0, au: 0, cr: 0, lum: 0, tea: 0, gust: 0, blocks: { cube: 0, round: 0, capsule: 0, ramp: 0, half: 0, copper: 0, silver: 0, crystal: 0 }, sword: false, pickaxe: false, push: false });
  BB.emptyInv = emptyInv;

  BB.Host = class {
    // info = { id, mode, seed, players: [{ peer, name, color, body, slot }] }
    // from = optional match client to take over from (if the old host left)
    constructor(room, info, from) {
      this.room = room;
      this.info = info;
      // The host's OWN copy of the world (separate from what it draws on screen).
      const fresh = new BB.World();
      this.map = BB.buildMatchMap(fresh, info.seed, info.mode);
      this.fair = BB.fairnessCheck(fresh, this.map);
      // Remember where every respawning resource started, to grow it back later.
      this.origin = new Map();
      fresh.forEach((x, y, z, id) => { if (BB.BLOCKS[id].respawn) this.origin.set(BB.util.key(x, y, z), id); });
      this.coreSlot = new Map(this.map.islands.map(isl => [BB.util.key(...isl.beacon), isl.slot]));
      this.world = from ? from.world.clone() : fresh;

      this.players = info.players.map(p => ({
        peer: p.peer, name: p.name, slot: p.slot, team: BB.teamOf(info.mode, p.slot),   // team = the number of their island and Beacon
        hp: C.MAX_HP, armor: 0, inv: emptyInv(), alive: false, out: false, respawnAt: 0,
        lastHitBy: -1, lastHitAt: 0, lastDamageAt: 0, lastRegen: 0, nextHit: 0, nextMine: 0, dig: null, drink: 0, nextThrow: 0,
        pos: null, held: 'hand', present: false, ready: false, goneSince: 0, lastReq: 0,
      }));
      this.beacons = this.map.islands.map(() => ({ hp: C.BEACON_HP, shield: 0, shieldUntil: 0, broken: false, up: {}, near: new Set(), alarmAt: 0 }));
      this.seq = 1; this.logStart = 1; this.log = []; this.out = []; this.lastFlush = 0;
      this.respawns = new Map();   // cell key -> { x, y, z, id, at }
      this.bridges = [];           // { cells: [[x,y,z]...], at }
      this.gusts = []; this.gustNr = 0;   // Gust orbs in the air
      this.oreSp = 1;              // how many times faster ores grow back right now
      this.replayed = {};
      this.started = false; this.over = false;
      this.startedAt = 0; this.faded = 0; this.edge = Infinity; this.decideAt = 0; this.finalists = [];   // endgame
      this.startAt = Date.now() + (info.practice ? 0 : C.COUNTDOWN_S * 1000);   // practice starts right away
      this.gen = from ? (from.hostGen || 0) + 1 : 0;   // how many times this match has changed host

      if (from) this.takeOver(from, fresh);
      this.unsub = room.onPeers(ch => this.onPeers(ch.peers));
      this.timer = setInterval(() => this.tick(), C.NET.HOST_TICK_MS);
      console.log('[host] match', info.id, 'fairness check:', this.fair.ok ? 'PASSED' : 'FAILED', this.fair.counts[0]);
    }

    // Continue a match whose host left, from what this player's screen knows.
    takeOver(mc, fresh) {
      const now = Date.now();
      // Some players may already have heard a little more from the old host than
      // I did. Number my events well past that, so nobody skips them as "old".
      const heard = this.room.peers().map(q => q.presence && q.presence.ack).filter(n => Number.isInteger(n) && n < mc.nextSeq + 5000);
      this.seq = this.logStart = Math.max(mc.nextSeq, ...heard) + 1000;
      this.started = true; this.over = mc.over;
      // The match clock and the crumbled edge go on where they were.
      this.startedAt = now - mc.elapsed() * 1000; this.edge = mc.edge;
      this.faded = this.fadeSteps(mc.elapsed());
      this.gustNr = this.gen * 100000;   // numbers the old host never used
      if (!this.info.practice) this.oreSp = BB.oreSpeed(mc.elapsed());
      for (const p of this.players) {
        const s = mc.players[p.slot];
        Object.assign(p, { hp: s.hp, armor: s.armor, inv: JSON.parse(JSON.stringify(s.inv)), alive: s.alive, out: s.out });
        if (!p.alive && !p.out) p.respawnAt = now + C.RESPAWN_DELAY_S * 1000;
      }
      mc.beacons.forEach((b, i) => Object.assign(this.beacons[i], { hp: b.hp, shield: b.shield, broken: b.broken, up: { ...b.up }, shieldUntil: b.shield ? now + C.BEACON_SHIELD_S * 1000 : 0 }));
      // Anything missing that should grow back gets a fresh timer.
      for (const [k, id] of this.origin) {
        const [x, y, z] = k.split(',').map(Number);
        if (BB.beyondEdge(x, z, this.edge)) continue;
        if (this.world.get(x, y, z) === 0) this.scheduleRespawn(x, y, z, id);
      }
      // Lights left over from bridges fade soon.
      const lights = [];
      this.world.forEach((x, y, z, id) => { if (id === B.LIGHT) lights.push([x, y, z]); });
      if (lights.length) this.bridges.push({ cells: lights, at: now + 5000 });
      // Do not re-run requests the old host already handled.
      for (const peer of this.room.peers()) {
        const p = this.players.find(q => q.peer === peer.peer), rq = peer.presence && peer.presence.rq;
        if (p && Array.isArray(rq)) for (const r of rq) p.lastReq = Math.max(p.lastReq, r[0]);
      }
      this.push(['host', BB.net.myPeer]);
      // Tell everyone how things stand now, in case somebody missed the last
      // messages of the old host: players, Beacons and every changed block.
      for (const p of this.players) { this.push(['st', p.slot, p.alive ? 1 : 0, p.out ? 1 : 0]); this.push(['hp', p.slot, p.hp]); this.pushInv(p); }
      this.beacons.forEach((b, slot) => { this.push(['bcn', slot, b.hp, b.shield, b.broken ? 1 : 0, -1]); for (const u in b.up) this.push(['up', slot, u]); });
      if (this.edge < Infinity) { this.push(['edge', this.edge]); BB.crumble(fresh, this.edge); }   // one message instead of thousands of blocks
      fresh.forEach((x, y, z, id) => { const now = this.world.get(x, y, z); if (now !== id) this.push(['b', x, y, z, now]); });
      this.world.forEach((x, y, z, id) => { if (!fresh.get(x, y, z)) this.push(['b', x, y, z, id]); });
      this.room.presence({ hs: this.gen, el: Math.round(mc.elapsed()) });   // tell everyone I run the match now
    }

    stop() { clearInterval(this.timer); if (this.unsub) this.unsub(); }

    // ---- sending events --------------------------------------------------
    push(ev) { this.out.push(ev); }
    flush() {
      if (!this.out.length) return;
      // Messages may be at most 4 KB, so long lists are split into batches.
      let batch = [], size = 0;
      const send = () => { if (!batch.length) return; this.room.emit('ev', { s: this.seq, e: batch }).catch(() => {}); this.log.push(...batch); this.seq += batch.length; batch = []; size = 0; };
      for (const ev of this.out) {
        const n = JSON.stringify(ev).length + 1;
        if (size + n > 3000) send();
        batch.push(ev); size += n;
      }
      send();
      this.out = [];
      this.lastFlush = Date.now();
    }
    // Send old events again to a player who missed some.
    replay(peer, need) {
      const now = Date.now(), r = this.replayed[peer];
      if (r && r.need === need && now - r.at < 1500) return;
      this.replayed[peer] = { need, at: now };
      if (need < this.logStart) { this.room.emit('ev', { s: this.logStart, e: [], j: 1 }).catch(() => {}); need = this.logStart; }
      let i = need - this.logStart, batch = [], size = 0, s = need;
      const send = () => { if (batch.length) this.room.emit('ev', { s, e: batch, r: 1 }).catch(() => {}); s += batch.length; batch = []; size = 0; };
      for (; i < this.log.length; i++) {
        const n = JSON.stringify(this.log[i]).length + 1;
        if (size + n > 3000) send();
        batch.push(this.log[i]); size += n;
      }
      send();
    }
    pushInv(p) { this.push(['inv', p.slot, p.inv, p.armor]); }

    // ---- reading requests --------------------------------------------------
    onPeers(peers) {
      for (const p of this.players) p.present = false;
      for (const peer of peers) {
        const p = this.players.find(q => q.peer === peer.peer);
        if (!p) continue;
        p.present = true;
        const pr = peer.presence || {};
        if (Array.isArray(pr.p) && pr.p.length >= 3 && pr.p.every(Number.isFinite)) p.pos = pr.p;
        if (pr.ack > 0) p.ready = true;   // their match screen is open
        if (typeof pr.h === 'string') p.held = pr.h;
        if (Array.isArray(pr.rq)) for (const r of pr.rq) {
          if (!Array.isArray(r) || typeof r[0] !== 'number' || r[0] <= p.lastReq) continue;
          p.lastReq = r[0];
          try { this.handle(p, r); } catch (e) { console.warn('[host] bad request', r, e); }
        }
        if (typeof pr.need === 'number' && pr.need > 0) this.replay(peer.peer, pr.need);
      }
      this.flush();
    }

    // Every player shares `ack` = the next event number they expect. If someone
    // is behind for a while (a message got lost, or they joined late), resend.
    checkAcks() {
      const now = Date.now();
      if (now - this.lastFlush < 800) return;
      for (const peer of this.room.peers()) {
        const ack = peer.presence && peer.presence.ack;
        if (typeof ack === 'number' && ack > 0 && ack < this.seq) this.replay(peer.peer, ack);
      }
    }

    handle(p, r) {
      const type = r[1], a = r.slice(2);
      if (!this.started || this.over) return;
      if (type === 'void') return this.onVoid(p);
      if (!p.alive) return;
      const n = (v) => Math.round(Number(v)) || 0;
      if (type === 'drink') return this.drink(p);
      if (p.drink && type !== 'buy') return;   // your hands are busy while you drink
      if (type === 'mine') return this.mine(p, n(a[0]), n(a[1]), n(a[2]));
      if (type === 'dig') { p.dig = { x: n(a[0]), y: n(a[1]), z: n(a[2]), at: Date.now() }; return; }   // starts breaking a tough block
      if (type === 'place') return this.place(p, n(a[0]), n(a[1]), n(a[2]), n(a[3]));
      if (type === 'hitp') return this.hitPlayer(p, n(a[0]));
      if (type === 'throw') return this.throwGust(p, Number(a[0]) || 0, Number(a[1]) || 0, Number(a[2]) || 0);
      if (type === 'buy') return this.buy(p, String(a[0]));
      if (type === 'bridge') return this.bridge(p, Number(a[0]) || 0, Number(a[1]) || 0);
    }

    // Is a point within reach of this player's head?
    near(p, x, y, z, range) {
      if (!p.pos) return false;
      return Math.hypot(p.pos[0] - x, p.pos[1] + 1.5 - y, p.pos[2] - z) <= range;
    }
    toolOf(p) {
      if (p.held === 'sword' && p.inv.sword) return 'sword';
      if (p.held === 'pickaxe' && p.inv.pickaxe) return 'pickaxe';
      if (p.held === 'push' && p.inv.push) return 'push';
      return 'hand';
    }

    // ---- actions ---------------------------------------------------------------
    mine(p, x, y, z) {
      const now = Date.now();
      if (now < p.nextMine) return;
      p.nextMine = now + 60;
      if (!this.near(p, x + 0.5, y + 0.5, z + 0.5, C.MINE_REACH + 1.2)) return;   // a little extra: positions arrive a moment late
      // Only blocks in front of the player. The host is a little more generous
      // than the player's own screen, because positions arrive a moment late.
      if (typeof p.pos[3] === 'number' && !BB.util.inFront(p.pos[0], p.pos[2], p.pos[3], x + 0.5, z + 0.5, -0.1, 0) &&
        Math.hypot(p.pos[0] - x - 0.5, p.pos[2] - z - 0.5) > 1) return;
      const id = this.world.get(x, y, z), d = BB.BLOCKS[id];
      if (!id) return;
      if (id === B.CORE) { const slot = this.coreSlot.get(BB.util.key(x, y, z)); if (slot !== undefined) this.hitBeacon(p, slot); return; }
      if (!d.mine) return;
      if (d.kind === 'terrain' && !C.TERRAIN_BREAKABLE) return;
      // Tough blocks: did this player start on exactly this block long enough ago?
      // A little is forgiven, because messages arrive unevenly.
      if (d.tough) {
        const g = p.dig, need = d.mine[p.inv.pickaxe ? 1 : 0] * 800 - 300;
        if (!g || g.x !== x || g.y !== y || g.z !== z || now - g.at < need) return;
        p.dig = null;
      }
      this.world.set(x, y, z, 0);
      this.push(['b', x, y, z, 0]);
      if (d.drop) { p.inv[d.drop]++; this.pushInv(p); }
      if (id === B.LIGHT) for (const br of this.bridges) br.cells = br.cells.filter(c => !(c[0] === x && c[1] === y && c[2] === z));
      const orig = this.origin.get(BB.util.key(x, y, z));
      if (orig) this.scheduleRespawn(x, y, z, orig);
    }

    scheduleRespawn(x, y, z, id) {
      const kind = BB.BLOCKS[id].respawn;
      const s = kind === 'wood' ? C.WOOD_RESPAWN_S : kind === 'lumite' ? C.LUMITE_RESPAWN_S : C.ORE_RESPAWN_S;
      // The growth light of a Beacon makes its island grow back faster.
      const isl = this.map.islands.find(i => Math.hypot(x - i.cx, z - i.cz) <= i.R + 3);
      const faster = (isl && this.has(isl.slot, 'grow') ? C.UPGRADES.grow.speed : 1) * (kind === 'wood' ? 1 : this.oreSp);
      this.respawns.set(BB.util.key(x, y, z), { x, y, z, id, at: Date.now() + s * 1000 / faster });
    }

    // Does this Beacon have an upgrade that works right now?
    has(slot, name) { const b = this.beacons[slot]; return !b.broken && !!b.up[name]; }
    // Is this player within so many blocks of a Beacon?
    nearBeacon(p, slot, range) { const c = this.map.islands[slot].beacon; return !!p.pos && Math.hypot(p.pos[0] - c[0] - 0.5, p.pos[1] - c[1], p.pos[2] - c[2] - 0.5) <= range; }

    // Anti-stuck rule: is any player standing in or touching this cell?
    occupied(x, y, z, margin = 0.1) {
      for (const p of this.players) {
        if (!p.alive || !p.pos) continue;
        const [px, py, pz] = p.pos, hw = 0.3 + margin;
        if (px + hw > x && px - hw < x + 1 && py + 1.75 + margin > y && py - margin < y + 1 && pz + hw > z && pz - hw < z + 1) return true;
      }
      return false;
    }

    place(p, x, y, z, id) {
      const d = BB.BLOCKS[id];
      if (!d || !d.place || !(p.inv.blocks[d.place] > 0)) return;
      if (this.world.get(x, y, z) !== 0 || y > 40 || y < -40 || BB.beyondEdge(x, z, this.edge)) return;
      if (!this.near(p, x + 0.5, y + 0.5, z + 0.5, C.REACH + 1.5)) return;
      const W = this.world;
      const touches = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => { const n = W.get(x + a, y + b, z + c); return n && n !== B.WATER; });
      if (!touches) return;
      if (this.occupied(x, y, z, 0)) return;
      W.set(x, y, z, id);
      p.inv.blocks[d.place]--;
      this.push(['b', x, y, z, id]);
      this.pushInv(p);
    }

    hitPlayer(p, slot) {
      const t = this.players[slot], now = Date.now();
      if (!t || t.team === p.team || !t.alive || !t.pos || !p.pos) return;   // never yourself or your partner
      if (now < p.nextHit) return;
      p.nextHit = now + C.HIT_COOLDOWN_S * 1000 - 60;
      const dx = t.pos[0] - p.pos[0], dy = t.pos[1] - p.pos[1], dz = t.pos[2] - p.pos[2];
      if (Math.hypot(dx, dy, dz) > C.REACH - 0.5) return;
      const tool = this.toolOf(p);
      let kb = tool === 'push' ? C.KNOCKBACK.push : C.KNOCKBACK.normal;
      if (p.held === 'au' && p.inv.au > 0) kb *= C.KNOCKBACK.goldMultiplier;   // Gold power: stronger push
      const l = Math.hypot(dx, dz) || 1;
      const ky = tool === 'push' ? 6.5 : 4.5;
      this.hurt(t, p, C.DAMAGE[tool], dx / l * kb, ky, dz / l * kb);
    }
    // Player p hurts player t (armor blocks a part) and pushes them away.
    hurt(t, p, damage, kx, ky, kz) {
      const dmg = Math.max(0.5, Math.round(damage * (1 - C.ARMOR[t.armor].protect) * 2) / 2);
      t.hp = Math.max(0, t.hp - dmg); t.lastHitBy = p.slot; t.lastHitAt = t.lastDamageAt = Date.now();
      this.push(['hit', t.slot, +kx.toFixed(2), +ky.toFixed(2), +kz.toFixed(2), p.slot]);
      this.push(['hp', t.slot, t.hp]);
      this.stopDrink(t);
      if (t.hp <= 0) this.ko(t, p.slot, 'hit');
    }

    // Gust orb: throw it in the direction (dx, dy, dz).
    throwGust(p, dx, dy, dz) {
      const now = Date.now(), G = C.GUST, l = Math.hypot(dx, dy, dz);
      if (!(p.inv.gust > 0) || !p.pos || now < p.nextThrow || !(l > 0.01) || !Number.isFinite(l)) return;
      p.nextThrow = now + G.COOLDOWN_S * 1000 - 60;
      p.inv.gust--; this.pushInv(p);
      const o = { nr: ++this.gustNr, by: p, at: now, born: now, p: [p.pos[0], p.pos[1] + 1.5, p.pos[2]], v: [dx, dy, dz].map(v => v / l * G.SPEED) };
      this.gusts.push(o);
      this.push(['throw', o.nr, p.slot, ...o.p.map(v => +v.toFixed(2)), ...o.v.map(v => +v.toFixed(2))]);
    }
    // Move the orbs that are in the air, in small steps so they never skip a wall or a player.
    moveGusts(now) {
      this.gusts = this.gusts.filter(o => {
        for (; o.at + 20 <= now; o.at += 20) {
          const next = BB.gustStep(o.p, o.v, 0.02);
          const hit = this.players.find(t => t.team !== o.by.team && t.alive && t.pos && Math.hypot(t.pos[0] - next[0], t.pos[2] - next[2]) < 0.65 && next[1] > t.pos[1] - 0.2 && next[1] < t.pos[1] + 2);
          const wall = this.world.solid(...next.map(Math.floor));
          if (!wall) o.p = next;
          if (hit || wall) { this.burst(o, hit); return false; }
          if (o.at - o.born > C.GUST.LIFE_S * 1000 || o.p[1] < C.VOID_Y) { this.burst(o); return false; }
        }
        return true;
      });
    }
    burst(o, direct) {
      const G = C.GUST, [x, y, z] = o.p;
      this.push(['burst', o.nr, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]);
      const fl = Math.hypot(o.v[0], o.v[2]) || 1;
      for (const t of this.players) {
        if (t.team === o.by.team || !t.alive || !t.pos) continue;   // not the thrower, not their partner
        const dx = t.pos[0] - x, dy = t.pos[1] + 1 - y, dz = t.pos[2] - z, far = Math.hypot(dx, dy, dz);
        if (t !== direct && (far > G.RADIUS || !this.open(o.p, [t.pos[0], t.pos[1] + 1, t.pos[2]]))) continue;
        // Away from the burst; whoever is hit directly flies on the way the orb was going.
        let kx = dx, kz = dz; if (t === direct) { kx = o.v[0] / fl; kz = o.v[2] / fl; }
        const l = Math.hypot(kx, kz) || 1, k = G.PUSH * (t === direct ? 1 : 1 - 0.5 * far / G.RADIUS);
        this.hurt(t, o.by, G.DAMAGE, kx / l * k, G.LIFT, kz / l * k);
      }
    }
    // Is there no wall between two points?
    open(a, b) {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.2);
      for (let i = 1; i < n; i++) if (this.world.solid(...a.map((v, k) => Math.floor(v + (b[k] - v) * i / n)))) return false;
      return true;
    }

    // Ember tea: takes a moment to drink (tick() finishes it).
    drink(p) {
      if (p.drink || !(p.inv.tea > 0) || p.hp >= C.MAX_HP) return;
      p.drink = Date.now(); this.push(['drink', p.slot, 1]);
    }
    stopDrink(p) { if (p.drink) { p.drink = 0; this.push(['drink', p.slot, 0]); } }

    hitBeacon(p, slot) {
      const b = this.beacons[slot], now = Date.now();
      if (slot === p.team || !b || b.broken) return;
      if (now < p.nextHit) return;
      p.nextHit = now + 330;
      let dmg = C.BEACON_DAMAGE[this.toolOf(p)];
      if (b.shield > 0) { const s = Math.min(b.shield, dmg); b.shield -= s; dmg -= s; }
      b.hp = Math.max(0, b.hp - dmg);
      if (b.hp <= 0) b.broken = true;
      this.push(['bcn', slot, b.hp, b.shield, b.broken ? 1 : 0, p.slot]);
    }

    buy(p, itemId) {
      const item = C.SHOP.find(i => i.id === itemId);
      if (!item) return;
      const isl = this.map.islands[p.team];
      if (!p.pos || Math.hypot(p.pos[0] - isl.shop[0], p.pos[2] - isl.shop[2]) > C.SHOP_RANGE + 0.5) return;
      for (const [res, n] of Object.entries(item.cost)) if ((p.inv[res] || 0) < n) return;
      const g = item.give, b = this.beacons[p.team];
      if (g.tool && p.inv[g.tool]) return;                 // already owned
      if ((g.tea && p.inv.tea >= C.TEA.MAX) || (g.gust && p.inv.gust >= C.GUST.MAX)) return;   // cannot carry more
      if (g.armor && p.armor >= g.armor) return;           // already as good
      if ((g.shield || g.up || g.repair) && b.broken) return;   // nothing to protect
      if (g.up && b.up[g.up]) return;                      // already owned
      if (g.repair && (b.hp >= C.BEACON_HP || this.faded)) return;   // not needed, or too late
      for (const [res, n] of Object.entries(item.cost)) p.inv[res] -= n;
      if (g.block) p.inv.blocks[g.block] += g.n;
      if (g.tool) p.inv[g.tool] = true;
      if (g.tea) p.inv.tea += g.tea;
      if (g.gust) p.inv.gust += g.gust;
      if (g.armor) p.armor = g.armor;
      if (g.shield) { b.shield = C.BEACON_SHIELD_HP; b.shieldUntil = Date.now() + C.BEACON_SHIELD_S * 1000; this.push(['bcn', p.team, b.hp, b.shield, 0, -1]); }
      if (g.up) { b.up[g.up] = true; this.push(['up', p.team, g.up]); }
      if (g.repair) { b.hp = Math.min(C.BEACON_HP, b.hp + g.repair); this.push(['bcn', p.team, b.hp, b.shield, 0, -1]); }
      this.pushInv(p);
    }

    // Light bridge: spend 1 Crystal (or 1 Lumite) for a bridge of light that fades.
    bridge(p, dx, dz) {
      const res = p.inv.cr > 0 ? 'cr' : p.inv.lum > 0 ? 'lum' : null;
      if (!res || !p.pos) return;
      const [sx, sz] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz) || 1];
      const fx = Math.floor(p.pos[0]), fz = Math.floor(p.pos[2]), y = Math.floor(p.pos[1] + 0.01) - 1;
      const cells = [];
      for (let i = 1; i <= C.LIGHT_BRIDGE_LENGTH; i++) {
        const x = fx + sx * i, z = fz + sz * i;
        if (this.world.get(x, y, z) !== 0 || BB.beyondEdge(x, z, this.edge) || this.occupied(x, y, z, 0)) continue;   // never inside a player
        this.world.set(x, y, z, B.LIGHT);
        this.push(['b', x, y, z, B.LIGHT]);
        cells.push([x, y, z]);
      }
      if (!cells.length) return;
      p.inv[res]--;
      this.pushInv(p);
      this.bridges.push({ cells, at: Date.now() + C.LIGHT_BRIDGE_LIFE_S * 1000 });
    }

    onVoid(p) {
      if (!p.alive) return;
      const by = Date.now() - p.lastHitAt < 8000 ? p.lastHitBy : -1;
      this.ko(p, by, 'void');
    }

    spawn(p) {
      const isl = this.map.islands[p.team], at = isl.spawns[p.slot % isl.spawns.length];
      p.alive = true; p.hp = C.MAX_HP; p.respawnAt = 0; p.lastHitBy = -1;
      p.pos = [...at, 0];
      this.push(['spawn', p.slot]);
      this.push(['hp', p.slot, p.hp]);
    }

    ko(p, by, cause) {
      this.stopDrink(p);
      p.alive = false; p.hp = 0;
      const out = this.beacons[p.team].broken;
      if (out) p.out = true; else p.respawnAt = Date.now() + C.RESPAWN_DELAY_S * 1000;
      if (!C.KEEP_ITEMS) { const keep = { sword: p.inv.sword, pickaxe: p.inv.pickaxe, push: p.inv.push }; p.inv = Object.assign(emptyInv(), keep); this.pushInv(p); }
      // A small reward for whoever did it.
      const k = by >= 0 && by !== p.slot ? this.players[by] : null, paid = !!k && !k.out;
      if (paid) { for (const r in C.KO_REWARD) k.inv[r] += C.KO_REWARD[r]; this.pushInv(k); }
      this.push(['ko', p.slot, by, out ? 1 : 0, cause, paid ? 1 : 0]);
      this.checkWin();
    }

    checkWin() {
      if (this.over || this.info.practice) return;   // practice has no opponents, so nobody can win it
      if (this.decideAt) return;   // the last ground is gone: finish() decides
      // A team is in as long as one of its players is.
      const left = [...new Set(this.players.filter(p => !p.out).map(p => p.team))];
      if (left.length <= 1) { this.over = true; this.push(['win', left.length ? left[0] : -1]); }
    }
    // The last ground is gone while several players were still standing on it.
    // The most health wins (partners count together), equal health is a draw. (Not "who falls last":
    // a slow computer or connection would decide that.)
    finish() {
      // Somebody's connection just dropped? Wait a few seconds: they come back, or they count as left.
      const who = f => this.players[f.slot];
      if (this.finalists.some(f => who(f).goneSince && !who(f).left)) return;
      this.finalists = this.finalists.filter(f => !who(f).left);
      const hp = new Map();   // team -> the health of its players together
      for (const f of this.finalists) hp.set(who(f).team, (hp.get(who(f).team) || 0) + f.hp);
      const [first, second] = [...hp].sort((a, b) => b[1] - a[1]);
      this.over = true; this.push(['win', first && (!second || first[1] > second[1]) ? first[0] : -1]);
    }

    // ---- the endgame (see endgame.js) -------------------------------------------
    // How much health the Beacons have lost by fading, s seconds into the match.
    fadeSteps(s) { const E = C.ENDGAME; return BB.util.clamp(Math.floor((s - E.FADE_START_S) / (E.FADE_S / C.BEACON_HP)), 0, C.BEACON_HP); }
    endgame(now) {
      if (this.info.practice) return;   // practice goes on as long as you like
      const s = (now - this.startedAt) / 1000;
      if (now - (this.clockAt || 0) > 5000) { this.clockAt = now; this.room.presence({ el: Math.round(s) }); }   // everyone's timer follows the host
      // Ores grow back faster later in the match. Those already growing speed up too.
      const sp = BB.oreSpeed(s);
      if (sp !== this.oreSp) {
        for (const r of this.respawns.values()) if (BB.BLOCKS[r.id].respawn !== 'wood') r.at = now + (r.at - now) * this.oreSp / sp;
        this.oreSp = sp;
      }
      // 1. All Beacons fade equally fast. A shield does not stop it.
      const lost = this.fadeSteps(s) - this.faded;
      if (lost > 0) {
        this.faded += lost;
        this.beacons.forEach((b, slot) => {
          if (b.broken) return;
          b.hp = this.faded >= C.BEACON_HP ? 0 : Math.max(0, b.hp - lost);
          if (b.hp <= 0) { b.broken = true; b.shield = 0; }
          this.push(['bcn', slot, b.hp, b.shield, b.broken ? 1 : 0, -2]);   // -2 = it faded, nobody hit it
        });
      }
      // 2. The map crumbles from the outside in.
      const edge = BB.endgame(s, this.map).edge;
      if (edge < this.edge) {
        this.edge = edge;
        if (edge < 0) {   // nothing is left to stand on: who made it this far? (not those already falling)
          this.finalists = this.players.filter(p => p.alive && p.pos && p.pos[1] > -12).map(p => ({ slot: p.slot, hp: p.hp }));
          this.decideAt = now + C.ENDGAME.END_WAIT_S * 1000;
        }
        BB.crumble(this.world, edge);
        this.push(['edge', edge]);
      }
      if (this.decideAt && now >= this.decideAt) this.finish();
    }

    // ---- timers ----------------------------------------------------------------
    tick() {
      const now = Date.now();
      // Also read requests here, in case the host's window is in the background.
      this.onPeers(this.room.peers());
      this.checkAcks();
      if (!this.started) {
        if (now < this.startAt) return;
        const missing = this.players.filter(p => !p.present);
        // A little grace time, so everyone sees the start.
        if (this.players.some(p => !p.present || !p.ready) && now < this.startAt + 6000) return;
        if (missing.length) { this.over = true; this.push(['cancel', 'missing']); this.flush(); return; }
        this.started = true; this.startedAt = now;
        this.push(['start']);
        for (const p of this.players) this.spawn(p);
        this.flush();
        return;
      }
      if (this.over) { this.flush(); return; }
      for (const p of this.players) {
        // Players who closed the game are out.
        if (!p.present && !p.out) { if (!p.goneSince) p.goneSince = now; else if (now - p.goneSince > 6000) { p.out = true; p.alive = false; p.left = true; this.push(['ko', p.slot, -1, 1, 'left']); this.checkWin(); } }
        else p.goneSince = 0;
        if (!p.alive && !p.out && p.respawnAt && now >= p.respawnAt) this.spawn(p);
        // Finished drinking?
        if (p.drink && now - p.drink >= C.TEA.DRINK_S * 1000) {
          p.drink = 0; p.inv.tea--; p.hp = Math.min(C.MAX_HP, p.hp + C.TEA.HEAL);
          this.pushInv(p); this.push(['hp', p.slot, p.hp]); this.push(['drink', p.slot, 2]);
        }
        // Health comes back by itself, and faster near a Beacon with the healing light.
        const U = C.UPGRADES.heal, glow = p.alive && p.hp < C.MAX_HP && this.has(p.team, 'heal') && this.nearBeacon(p, p.team, U.range);
        if (p.alive && p.hp < C.MAX_HP && now - p.lastDamageAt > (glow ? U.delayS : C.REGEN_DELAY_S) * 1000 && now - p.lastRegen > (glow ? U.everyS : C.REGEN_EVERY_S) * 1000) {
          p.hp = Math.min(C.MAX_HP, p.hp + 1); p.lastRegen = now; this.push(['hp', p.slot, p.hp]);
        }
      }
      this.moveGusts(now);
      // Alarm light: tell the owner when somebody comes near their Beacon.
      this.beacons.forEach((b, slot) => {
        if (!this.has(slot, 'alarm')) return;
        for (const p of this.players) {
          if (p.team === slot) continue;
          const inside = p.alive && this.nearBeacon(p, slot, C.UPGRADES.alarm.range);
          if (inside && !b.near.has(p.slot) && now > b.alarmAt) { b.alarmAt = now + C.UPGRADES.alarm.againS * 1000; this.push(['alarm', slot, p.slot]); b.near.add(p.slot); }
          else if (!inside) b.near.delete(p.slot);
        }
      });
      this.endgame(now);
      // Wood and ores grow back, but only when nobody stands in or touches the spot.
      for (const [k, r] of this.respawns) {
        if (BB.beyondEdge(r.x, r.z, this.edge)) { this.respawns.delete(k); continue; }   // that ground is gone
        if (now < r.at) continue;
        if (this.world.get(r.x, r.y, r.z) !== 0 || this.occupied(r.x, r.y, r.z)) continue;
        this.world.set(r.x, r.y, r.z, r.id);
        this.push(['b', r.x, r.y, r.z, r.id]);
        this.respawns.delete(k);
      }
      // Light bridges fade away.
      this.bridges = this.bridges.filter(br => {
        if (now < br.at) return true;
        for (const [x, y, z] of br.cells) if (this.world.get(x, y, z) === B.LIGHT) { this.world.set(x, y, z, 0); this.push(['b', x, y, z, 0]); }
        return false;
      });
      // Beacon shields run out.
      this.beacons.forEach((b, slot) => { if (b.shield > 0 && now > b.shieldUntil) { b.shield = 0; this.push(['bcn', slot, b.hp, 0, b.broken ? 1 : 0, -1]); } });
      this.flush();
    }
  };
})();
