// =============================================================================
// match.js — a MATCH as seen by one player.
//
// It draws the islands, moves your character, shows the other players, and
// sends your requests (mine, place, hit, buy, bridge) to the host. It never
// decides results by itself: it applies the host's numbered events in order.
// =============================================================================
(function () {
  const C = BB.CONFIG, B = BB.B;
  // Hotbar slots, in order (keys 1 to 9).
  const HOTBAR = ['sword', 'pickaxe', 'push', 'block', 'cu', 'ag', 'au', 'cr', 'lum'];
  BB.HOTBAR = HOTBAR;

  // ---------------------------------------------------------------------------
  // BREAKING CRACKS: while you mine a block, dark pixel cracks spread across it
  // from the middle out, in 8 steps. The cracks are drawn once, by code, on a
  // tiny 16x16 picture for each step, then shown on a box just over the block.
  // ---------------------------------------------------------------------------
  const CRACK_STEPS = 8;
  BB.makeCrackTextures = function () {
    const rnd = BB.util.rng(7331), N = 16;
    // Several cracks start near the middle and wander outward a pixel at a time.
    const walks = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd() * 0.6;
      let x = 7.5 + Math.cos(a) * 1.2, y = 7.5 + Math.sin(a) * 1.2, dir = a;
      const path = [];
      for (let k = 0; k < 14; k++) {
        path.push([Math.floor(x), Math.floor(y)]);
        dir += (rnd() - 0.5) * 1.1;            // wiggle a little
        x += Math.cos(dir) * 0.9; y += Math.sin(dir) * 0.9;
        if (x < 0 || y < 0 || x >= N || y >= N) break;
        if (k === 5 && rnd() < 0.7) walks.push({ x, y, dir: dir + (rnd() < 0.5 ? 1 : -1) * 1.1, start: k });  // a side branch
      }
      walks.push({ path, start: 0 });
    }
    // Turn the branches into paths too.
    for (const w of walks) if (!w.path) {
      const path = []; let { x, y, dir } = w;
      for (let k = 0; k < 6; k++) { path.push([Math.floor(x), Math.floor(y)]); dir += (rnd() - 0.5) * 1.1; x += Math.cos(dir) * 0.9; y += Math.sin(dir) * 0.9; if (x < 0 || y < 0 || x >= N || y >= N) break; }
      w.path = path;
    }
    // Order every crack pixel by "when it appears": all cracks grow together.
    const order = [];
    for (let k = 0; k < 20; k++) for (const w of walks) { const q = w.path[k - w.start]; if (q) order.push(q); }
    const textures = [];
    for (let s = 1; s <= CRACK_STEPS; s++) {
      const c = document.createElement('canvas'); c.width = c.height = N;
      const g = c.getContext('2d');
      const shown = order.slice(0, Math.ceil(order.length * s / CRACK_STEPS));
      // A soft dark shadow pixel next to each crack, then the crack itself.
      g.fillStyle = 'rgba(0,0,0,0.22)';
      for (const [x, y] of shown) g.fillRect(x + 1, y, 1, 1);
      g.fillStyle = 'rgba(12,8,20,0.78)';
      for (const [x, y] of shown) g.fillRect(x, y, 1, 1);
      // Later steps also darken the whole block a little.
      if (s > 4) { g.fillStyle = 'rgba(0,0,0,' + (0.05 * (s - 4)) + ')'; g.fillRect(0, 0, N, N); }
      const t = new THREE.CanvasTexture(c);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
      textures.push(t);
    }
    return textures;
  };

  BB.Match = class {
    // info = { id, mode, seed, players: [{ peer, name, color, body, slot }], host }
    constructor(game, info, room) {
      this.game = game; this.info = info; this.room = room;
      this.scene = new THREE.Scene();
      this.sky = new BB.Sky(this.scene, { extent: 46, fogNear: 160, fogFar: 420 });
      this.world = new BB.World();
      this.map = BB.buildMatchMap(this.world, info.seed, info.mode);
      this.view = new BB.WorldView(this.world, this.scene);
      this.me = info.players.find(p => p.peer === BB.net.myPeer);
      this.mySlot = this.me ? this.me.slot : -1;
      // My team = the number of my island and my Beacon. Without partners it is the same as my slot.
      this.teamSize = BB.teamSize(info.mode);
      this.myTeam = this.me ? BB.teamOf(info.mode, this.mySlot) : -1;

      // What this screen knows about every player and Beacon (a mirror of the host).
      this.players = info.players.map(p => ({ ...p, team: BB.teamOf(info.mode, p.slot), hp: C.MAX_HP, armor: 0, inv: BB.emptyInv(), alive: false, out: false, drinkAt: 0, ko: 0, down: 0, bk: 0, av: null, target: null, flags: 0, held: 'hand' }));
      this.beacons = this.map.islands.map(() => ({ hp: C.BEACON_HP, shield: 0, broken: false, up: {} }));
      this.beaconViews = this.map.islands.map(isl => new BB.BeaconView(this.scene, this.sky, isl.beacon, BB.TEAMS[isl.slot].color));
      // Middle island glow (Lumite).
      // Fireflies over every island at night.
      this.sky.addFireflies([...this.map.islands.map(i => ({ x: i.cx + 0.5, z: i.cz + 0.5, r: i.R - 3 })), { x: 0.5, z: 0.5, r: this.map.middle.R - 3 }], 28);
      const ml = new THREE.PointLight(0x4ff0dc, 1.6, 30); ml.position.set(0.5, 4, 0.5); this.scene.add(ml); this.sky.lamps.push(ml); ml.userData.base = 1.6;
      // A big teal crystal floats and spins above the Lumite spire in the crater.
      this.midCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshBasicMaterial({ color: 0x7ffff0 }));
      this.midCrystal.position.set(0.5, 4.2, 0.5); this.scene.add(this.midCrystal);

      for (const p of this.players) {
        p.av = BB.makeAvatar({ body: p.body, color: p.color, team: BB.TEAMS[p.team].color, teamCss: BB.TEAMS[p.team].css, name: p.name });
        p.av.visible = false;
        this.scene.add(p.av);
      }
      // Your own character uses the same model, without the name tag.
      this.player = new BB.LocalPlayer(this.world, game.camera);
      const home = this.map.islands[Math.max(0, this.myTeam)];
      this.player.teleport(...this.spawnSpot(Math.max(0, this.mySlot)), home.faceYaw);
      this.player.frozen = true;
      if (this.me) { const mine = this.players[this.mySlot]; mine.av.userData.parts.label.visible = false; mine.av.visible = true; }

      // Block highlight under the crosshair.
      this.outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
      this.outline.visible = false; this.scene.add(this.outline);
      // Cracks on the block you are breaking (see makeCrackTextures above).
      this.crackTex = BB.makeCrackTextures();
      this.cracks = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({
        map: this.crackTex[0], transparent: true, depthWrite: false, fog: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      this.cracks.visible = false; this.scene.add(this.cracks);
      this.ray = new THREE.Raycaster();

      this.slot = 0; this.shapeIdx = 0;
      this.mineT = null; this.mineP = 0; this.pending = new Map(); this.nextSwing = 0;
      this.rq = []; this.reqSeq = 0; this.lastPos = 0;
      this.nextSeq = 1; this.buffer = new Map();
      this.started = false; this.over = false; this.voidSent = false; this.deadUntil = 0; this.returnAt = 0;
      this.shopOpen = false;
      this.hostPeer = info.host;
      this.madeAt = performance.now();
      // The endgame: my match clock, and how far from the center the map still exists.
      this.startedAt = 0; this.edge = Infinity; this.stage = 'calm';
      this.edgeView = new BB.EdgeView(this.scene);
      this.bits = new BB.Bits(this.scene, this.world);
      this.gusts = new BB.GustView(this.scene, this.world); this.nextThrow = 0; this.oreSp = 1;

      this.unsubs = [
        room.on('ev', m => { if (this.fromHost(m.peer)) this.onBatch(m.data); }),
        room.onPeers(ch => this.onPeers(ch)),
      ];
      // Checked on a timer (not every frame) so it also works in a background window.
      this.hostTimer = setInterval(() => this.checkHost(performance.now()), 1000);
      // ack = the next event number I expect (the host resends anything I missed).
      room.presence({ n: this.me ? this.me.name : 'Watcher', p: this.posArr(), h: 'hand', a: 0, rq: [], ack: 1, ch: BB.net.canHost ? 1 : 0 });

      const fair = BB.fairnessCheck(this.world, this.map);
      BB.hud.feed(fair.ok ? 'Fairness check passed: every island has ' + fair.counts[0].wood + ' wood, ' + fair.counts[0].cu + ' copper, ' + fair.counts[0].ag + ' silver, ' + fair.counts[0].au + ' gold, ' + fair.counts[0].cr + ' crystal.' : 'Fairness check FAILED', '#9a98c8');
      BB.hud.showMatch(this);
      BB.hud.banner('Get ready', 'The match starts when the host says go', 0);
    }

    posArr() { const b = this.player.box, r = v => Math.round(v * 100) / 100; return [r(b.x), r(b.y), r(b.z), r(this.player.yaw)]; }
    held() { if (this.drinking(this.mySlot)) return 'tea'; const h = HOTBAR[this.slot]; const inv = this.myInv(); if (!inv) return 'hand'; if ((h === 'sword' || h === 'pickaxe' || h === 'push') && !inv[h]) return 'hand'; return h; }
    myInv() { return this.mySlot >= 0 ? this.players[this.mySlot].inv : null; }
    has(res) { const inv = this.myInv(); return !!inv && inv[res] > 0; }

    // ---- requests to the host --------------------------------------------------
    request(type, ...args) {
      if (this.mySlot < 0) return;
      this.rq.push([++this.reqSeq, type, ...args]);
      if (this.rq.length > 16) this.rq.shift();
      // Send where I stand and what I hold along with it, so the host judges
      // the request from this moment and not from a moment ago.
      this.room.presence({ rq: this.rq, p: this.posArr(), h: this.held() });
    }

    // Where this player appears on their island.
    spawnSpot(slot) { const all = this.map.islands[BB.teamOf(this.info.mode, slot)].spawns; return all[slot % all.length]; }
    // Do my wins and stats count here? (Not in practice, and not when I only watch.)
    counts() { return this.mySlot >= 0 && !this.info.practice && !this.over; }
    // Is this player my partner?
    partner(p) { return p.slot !== this.mySlot && p.team === this.myTeam; }

    // Seconds since the match started.
    elapsed() { return this.started ? (performance.now() - this.startedAt) / 1000 : 0; }
    // The host shares the match time now and then: follow it.
    setClock(s) { if (this.started && Math.abs(this.elapsed() - s) > 1.5) this.startedAt = performance.now() - s * 1000; }

    // ---- events from the host ----------------------------------------------------
    // Only the host may send results. If the host is gone, another player of
    // this match may take over.
    fromHost(peer) {
      if (peer === this.hostPeer) return true;
      if (!this.present || this.present.has(this.hostPeer) || !this.players.some(p => p.peer === peer)) return false;
      this.hostPeer = peer;
      return true;
    }
    // Item counts that arrive over the network: plain whole numbers only.
    cleanInv(v) {
      const inv = BB.emptyInv(), n = x => Math.max(0, Math.min(99999, Math.floor(Number(x)) || 0));
      if (!v || typeof v !== 'object') return inv;
      for (const r of BB.RESOURCES) inv[r.id] = n(v[r.id]);
      for (const b in inv.blocks) inv.blocks[b] = n(v.blocks && v.blocks[b]);
      inv.tea = Math.min(C.TEA.MAX, n(v.tea)); inv.gust = Math.min(C.GUST.MAX, n(v.gust));
      for (const t of ['sword', 'pickaxe', 'push']) inv[t] = v[t] === true;
      return inv;
    }
    onBatch(d) {
      if (!d || typeof d.s !== 'number' || !Array.isArray(d.e)) return;
      if (d.j && d.s > this.nextSeq) {          // host changed and cannot resend older events
        this.nextSeq = d.s;
        for (const s of this.buffer.keys()) if (s < d.s) this.buffer.delete(s);
      }
      d.e.forEach((ev, i) => { const s = d.s + i; if (s >= this.nextSeq) this.buffer.set(s, ev); });
      while (this.buffer.has(this.nextSeq)) {
        const ev = this.buffer.get(this.nextSeq); this.buffer.delete(this.nextSeq); this.nextSeq++;
        try { this.apply(ev); } catch (e) { console.error('event failed', ev, e); }
      }
      // Missing numbers? Ask the host to send them again.
      const need = this.buffer.size ? this.nextSeq : 0;
      if (need !== this.needSent) { this.needSent = need; this.room.presence({ need: need || null }); }
      if (this.nextSeq !== this.ackSent) { this.ackSent = this.nextSeq; this.room.presence({ ack: this.nextSeq }); }
    }

    apply(ev) {
      const t = ev[0], me = this.mySlot, mine = this.myTeam;   // Beacons are counted by team, players by slot
      const team = s => BB.TEAMS[s] ? BB.TEAMS[s] : { name: '?', css: '#fff' };
      const nameOf = s => this.players[s] ? this.players[s].name : 'Someone';
      switch (t) {
        case 'b': {
          const [, x, y, z, id] = ev;
          const before = this.world.get(x, y, z);
          this.world.set(x, y, z, id);
          this.pending.delete(BB.util.key(x, y, z));
          if (this.started && before !== id) {
            // What happened to the block decides the sound; further away is quieter.
            const A = BB.audio, cx = x + 0.5, cy = y + 0.5, cz = z + 0.5;
            if (!id && before !== B.LIGHT && Math.hypot(cx - A.listener[0], cy - A.listener[1], cz - A.listener[2]) < 30) this.bits.burst(x, y, z, before, 14);
            if (!id) A.at(before === B.LIGHT ? 'fade' : 'break', cx, cy, cz, before);
            else if (id === B.LIGHT) A.at('bridge', cx, cy, cz, id, 24);
            else if (!before && BB.BLOCKS[id].respawn) A.at('grow', cx, cy, cz, id, 14);   // grew back
            else A.at('place', cx, cy, cz, id);
          }
          break;
        }
        case 'inv': {
          const p = this.players[ev[1]]; if (!p) break;
          const had = p.inv;
          ev = [ev[0], ev[1], this.cleanInv(ev[2]), C.ARMOR[ev[3]] ? ev[3] : 0];
          p.inv = ev[2]; p.armor = ev[3];
          if (ev[1] === me) {
            const more = r => (ev[2][r] || 0) > (had[r] || 0), less = r => (ev[2][r] || 0) < (had[r] || 0);
            const ids = BB.RESOURCES.map(r => r.id);
            if (ev[3] > (this.myArmorBefore || 0)) BB.audio.play('armor');          // bought better armor
            else if (ids.some(less) && this.shopOpen) BB.audio.play('buy');         // paid for something at the shop
            else if (more('wood')) BB.audio.play('pickup');
            else if (ids.some(more)) BB.audio.play('pickupOre');
            this.myArmorBefore = ev[3];
            BB.hud.updateInventory(this);
          }
          break;
        }
        case 'hp': {
          const p = this.players[ev[1]]; if (!p) break;
          if (ev[1] === me && ev[2] > p.hp && this.started) BB.audio.play('heal');
          p.hp = ev[2]; if (ev[1] === me) BB.hud.updateHealth(this); else if (this.partner(p)) BB.hud.updateBeacons(this);
          break;
        }
        case 'hit': {
          if (ev[1] === me) { this.player.knock(ev[2], ev[3], ev[4]); BB.hud.flash(); BB.audio.play('hit'); }
          else if (this.players[ev[1]] && this.players[ev[1]].av) {
            const av = this.players[ev[1]].av; av.userData.hurt = 0.25;
            BB.audio.at('thwack', av.position.x, av.position.y + 1, av.position.z, 0, 24);
          }
          break;
        }
        case 'ko': {
          const [, s, by, out, cause, paid] = ev, p = this.players[s]; if (!p) break;
          p.drinkAt = 0; p.alive = false; p.out = !!out; p.hp = 0;
          // Count it for the results table, and for my own stats.
          if (!this.over && cause !== 'left') { p.down++; if (s === me && this.counts()) BB.stats.add('down'); }
          if (!this.over && by !== s && this.players[by]) { this.players[by].ko++; if (by === me && this.counts()) BB.stats.add('ko'); }
          if (s === me) BB.hud.updateHealth(this);
          const who = nameOf(s);
          let text = cause === 'left' ? who + ' left the match' : by >= 0 ? nameOf(by) + ' knocked out ' + who : cause === 'void' ? who + ' fell into the void' : who + ' was knocked out';
          if (out && cause !== 'left') text += ' — eliminated';
          BB.hud.feed(text, team(p.team).css);
          if (s !== me) BB.audio.play(out && cause !== 'left' ? 'eliminated' : 'koOther', 0.6);
          if (paid && by === me) {   // your reward
            BB.hud.toast('Knockout! ' + BB.RESOURCES.filter(r => C.KO_REWARD[r.id]).map(r => '+' + C.KO_REWARD[r.id] + ' ' + r.name).join(', ')); BB.audio.play('reward');
          }
          if (s === me) {
            BB.audio.play('ko');
            if (out) BB.audio.play('eliminated');
            this.player.frozen = true; this.closeShop();
            const still = this.players.find(q => this.partner(q) && !q.out);
            if (out) BB.hud.banner('You are out', still ? still.name + ' is still in. Stay and watch: if your team wins, you win too.' : 'Your Beacon is broken. Watch the rest of the match.', 0);
            else { this.deadUntil = performance.now() + C.RESPAWN_DELAY_S * 1000; BB.hud.banner('Knocked out', 'Your Beacon is lit, so you come back soon', 0); }
          }
          BB.hud.updateBeacons(this);
          break;
        }
        case 'spawn': {
          const p = this.players[ev[1]]; if (!p) break;
          p.alive = true; p.hp = C.MAX_HP; p.drinkAt = 0;
          const isl = this.map.islands[p.team], at = this.spawnSpot(p.slot);
          p.target = [...at, isl.faceYaw]; p.av.position.set(...at);
          if (ev[1] === me) {
            // Somebody built on your spawn? Then you appear on top of it, never inside.
            let y = at[1];
            while (y < 40 && this.world.boxBlocked(at[0], y, at[2], 0.3, C.STAND_HEIGHT)) y++;
            this.player.teleport(at[0], y, at[2], isl.faceYaw);
            this.player.frozen = false; this.voidSent = false; this.deadUntil = 0;
            BB.audio.play('respawn');
            BB.hud.banner(null); BB.hud.updateHealth(this);
            this.room.presence({ p: this.posArr() });
          }
          BB.hud.updateBeacons(this);
          break;
        }
        case 'bcn': {
          const [, s, hp, shield, broken, by] = ev, b = this.beacons[s]; if (!b) break;
          const wasBroken = b.broken, hadShield = b.shield > 0;
          if (shield > 0 && !hadShield) BB.audio.play('shield', s === mine ? 1 : 0.4);
          b.hp = hp; b.shield = shield; b.broken = !!broken;
          this.beaconViews[s].set(hp / C.BEACON_HP, shield, b.broken);
          if (b.broken && !wasBroken) {
            if (this.players[by]) { this.players[by].bk++; if (by === me && this.counts()) BB.stats.add('bk'); }
            if (by === -2) BB.hud.feed(team(s).name + ' Beacon faded out', team(s).css);
            else BB.hud.feed(team(s).name + ' Beacon was broken' + (by >= 0 ? ' by ' + nameOf(by) : '') + '!', team(s).css);
            BB.audio.play('broken');
            if (s === mine) BB.hud.banner(by === -2 ? 'Your Beacon faded out!' : 'Your Beacon is broken!', 'No more respawns. Stay on your feet.', 3500);
          } else if (by >= 0 && s === mine) { BB.hud.alertBeacon(); BB.audio.play('beacon'); }
          else if (by >= 0 && by === me) BB.audio.play('beacon');
          BB.hud.updateBeacons(this);
          if (s === mine && this.shopOpen) BB.hud.renderShop(this);
          break;
        }
        case 'throw': {   // a Gust orb
          if (!ev.slice(1).every(Number.isFinite)) break;
          this.gusts.start(ev[1], ev.slice(3, 6), ev.slice(6, 9));
          BB.audio.at('throw', ev[3], ev[4], ev[5], 0, 20);
          break;
        }
        case 'burst':
          if (!ev.slice(1).every(Number.isFinite)) break;
          this.gusts.end(ev[1], ev[2], ev[3], ev[4]); BB.audio.at('gust', ev[2], ev[3], ev[4], 0, 34);
          break;
        case 'drink': {   // Ember tea
          const p = this.players[ev[1]]; if (!p) break;
          p.drinkAt = ev[2] === 1 ? performance.now() : 0;
          if (ev[1] !== me) { if (ev[2]) BB.audio.at(ev[2] === 1 ? 'sip' : 'heal', p.av.position.x, p.av.position.y + 1, p.av.position.z, 0, 14); break; }
          if (ev[2] === 1) BB.audio.play('sip');
          else if (ev[2] === 2) { BB.hud.toast('+' + C.TEA.HEAL + ' health'); BB.audio.play('warm'); }
          else if (p.alive) { BB.hud.toast('You were hit! You still have your tea'); BB.audio.play('deny'); }
          break;
        }
        case 'up': {   // a Beacon got an upgrade
          const b = this.beacons[ev[1]]; if (!b || !C.UPGRADES[ev[2]] || b.up[ev[2]]) break;
          b.up[ev[2]] = true;
          this.beaconViews[ev[1]].setUpgrades(b.up);
          BB.audio.play('upgrade', ev[1] === mine ? 1 : 0.4);
          if (ev[1] !== mine) BB.hud.feed(team(ev[1]).name + ' upgraded their Beacon', team(ev[1]).css);
          BB.hud.updateBeacons(this);
          if (ev[1] === mine && this.shopOpen) BB.hud.renderShop(this);
          break;
        }
        case 'alarm':   // only the owners hear it
          if (ev[1] !== mine) break;
          BB.hud.toast('Alarm: ' + nameOf(ev[2]) + ' is near your Beacon!'); BB.hud.alertBeacon(); BB.audio.play('alarm');
          break;
        case 'start':
          this.started = true; this.startedAt = performance.now();
          if (this.counts() && this.streak === undefined) this.streak = BB.stats.start(BB.modeOf(this.info.mode).id);
          BB.hud.banner('Go!', this.info.practice ? 'Practice alone: mine, build, shop and cross to the other islands.' : this.info.mode === 'duels' ? 'Break the other Beacon, then knock the other player out.' : this.teamSize > 1 ? 'Break the other team\'s Beacon, then knock both players out.' : 'Break the other Beacons. Last one standing wins.', this.info.practice ? 3500 : 2200);
          BB.audio.play('go');
          break;
        case 'edge': {   // the map crumbled
          if (typeof ev[1] !== 'number' || ev[1] >= this.edge) break;
          this.edge = ev[1];
          const gone = BB.crumble(this.world, this.edge);
          this.edgeView.fall(gone);
          this.beaconViews.forEach((bv, i) => { const c = this.map.islands[i].beacon; if (BB.beyondEdge(c[0], c[2], this.edge)) bv.group.visible = false; });
          if (this.edge < 1) this.midCrystal.visible = false;
          // The sound comes from the nearest place where the ground breaks off.
          const b = this.player.box, l = Math.hypot(b.x, b.z) || 1, e = Math.max(0, this.edge);
          if (gone.length) BB.audio.at('break', b.x / l * e, b.y, b.z / l * e, B.STONE, 30);
          break;
        }
        case 'win': {
          if (this.over) break;
          const won = ev[1] >= 0 && ev[1] === mine && this.counts() && BB.stats.win(BB.modeOf(this.info.mode).id, this.streak || 0);
          this.over = true; this.player.frozen = true; this.closeShop();
          const s = ev[1], who = this.players.filter(p => p.team === s).map(p => p.name), pair = this.teamSize > 1;   // s = the winning team
          if (s >= 0 && s === mine) { BB.hud.banner(pair ? 'Your team wins!' : 'You win!', pair ? who.join(' and ') + ' are the last team standing' : 'Last player standing', 0); BB.audio.play('win'); }
          else if (s >= 0) { BB.hud.banner((pair ? team(s).name + ' team' : who[0]) + ' wins!', pair ? who.join(' and ') + ' are the last team standing' : team(s).name + ' island is the last one standing', 0); BB.audio.play('lose'); }
          else { BB.hud.banner('It is a draw!', 'Equal health on the very last ground', 0); BB.audio.play('lose'); }
          if (!this.info.practice) BB.hud.results(this, s, won);
          this.returnAt = performance.now() + C.RETURN_TO_LOBBY_S * 1000;
          break;
        }
        case 'cancel':
          this.over = true;
          BB.hud.banner('Match cancelled', 'A player did not arrive. Back to the lobby…', 0);
          BB.audio.play('cancel');
          this.returnAt = performance.now() + 3000; this.requeue = true;
          break;
        // After a change of host: is this player in the game right now?
        case 'st': {
          const p = this.players[ev[1]]; if (!p) break;
          if (ev[2] && !p.alive) this.apply(['spawn', ev[1]]);
          else if ((!ev[2] && p.alive) || (ev[3] && !p.out)) this.apply(['ko', ev[1], -1, ev[3], 'sync']);
          break;
        }
        case 'host': for (const p of this.players) p.drinkAt = 0; if (this.players.some(p => p.peer === ev[1])) this.hostPeer = ev[1]; BB.hud.feed('A new player is hosting the match', '#9a98c8'); BB.audio.play('notify'); break;
      }
    }

    // ---- other players' positions arrive through presence ------------------------
    onPeers(ch) {
      const present = new Set();
      for (const peer of ch.peers) {
        present.add(peer.peer);
        const p = this.players.find(q => q.peer === peer.peer);
        if (!p || p.slot === this.mySlot) continue;
        const pr = peer.presence || {};
        if (Array.isArray(pr.p) && pr.p.length >= 4 && pr.p.every(Number.isFinite)) p.target = pr.p;
        p.flags = pr.a | 0; p.held = typeof pr.h === 'string' ? pr.h : 'hand';
      }
      this.present = present;
      const hostNow = ch.peers.find(q => q.peer === this.hostPeer);
      if (hostNow && hostNow.presence && Number.isInteger(hostNow.presence.hs)) this.hostGen = Math.max(this.hostGen || 0, hostNow.presence.hs);
      const el = hostNow && hostNow.presence && hostNow.presence.el;
      if (Number.isFinite(el) && el !== this.hostEl) { this.hostEl = el; this.setClock(el); }
      // I was the host, my connection dropped, and someone took over meanwhile:
      // two hosts would disagree, so I step back and return to the lobby.
      const host = this.game.host;
      if (host && BB.net.droppedAt && !this.over && ch.peers.some(q => !q.isMe && q.presence && q.presence.hs > host.gen && this.players.some(p => p.peer === q.peer))) {
        host.stop(); this.game.host = null; this.over = true;
        BB.hud.toast('Your connection dropped, so another player took over the match');
        this.game.backToLobby({});
      }
      if (this.started && !this.over && this.hostPeer && !present.has(this.hostPeer)) {
        this.hostGone = this.hostGone || performance.now();
      } else this.hostGone = 0;
    }

    // If the host closed the game, the next player in line takes over hosting.
    checkHost(now) {
      // The match never started, because the host left during the countdown.
      // Nobody can take over yet, so go back and queue again.
      if (!this.started && !this.over) {
        this.noHost = this.present && !this.present.has(this.hostPeer) ? (this.noHost || 0) + 1 : 0;
        if (this.noHost >= 4 || now - this.madeAt > 25000) this.apply(['cancel']);
        return;
      }
      if (!this.hostGone || now - this.hostGone < 4000 || this.game.host) return;
      const peers = this.room.peers();
      const next = this.players.find(p => !p.out && p.peer !== this.hostPeer && peers.some(q => q.peer === p.peer && q.presence && q.presence.ch));
      if (next && next.peer === BB.net.myPeer) {
        this.game.host = new BB.Host(this.room, this.info, this);
        this.hostPeer = BB.net.myPeer;
      }
      this.hostGone = 0;
    }

    // ---- aiming --------------------------------------------------------------------
    aim() {
      const inp = this.game.input, cam = this.game.camera;
      const ndc = new THREE.Vector2(0, 0);
      this.ray.setFromCamera(ndc, cam);
      const o = this.ray.ray.origin, d = this.ray.ray.direction, b = this.player.box;
      const head = new THREE.Vector3(b.x, b.y + 1.5, b.z);
      let best = null;
      // Other players first.
      const tmp = new THREE.Vector3(), box = new THREE.Box3();
      for (const p of this.players) {   // (you hit right through your partner)
        if (p.team === this.myTeam || !p.alive || !p.av.visible) continue;
        const a = p.av.position;
        box.min.set(a.x - 0.45, a.y, a.z - 0.45); box.max.set(a.x + 0.45, a.y + 1.95, a.z + 0.45);
        if (this.ray.ray.intersectBox(box, tmp) && tmp.distanceTo(head) <= C.REACH - 0.6) {
          const dist = tmp.distanceTo(o);
          if (!best || dist < best.dist) best = { kind: 'player', slot: p.slot, dist };
        }
      }
      const hit = this.world.raycast(o.x, o.y, o.z, d.x, d.y, d.z, (this.player.firstPerson ? 0 : this.player.camDist) + C.REACH + 6);
      if (hit) {
        const c = new THREE.Vector3(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
        if (c.distanceTo(head) <= C.REACH + 0.6 && (!best || hit.dist < best.dist)) best = Object.assign({ kind: 'block' }, hit);
      }
      return best;
    }

    myIsland() { return this.map.islands[this.myTeam]; }
    nearShop() {
      if (this.mySlot < 0) return false;
      const s = this.myIsland().shop, b = this.player.box;
      return Math.hypot(b.x - s[0], b.z - s[2]) <= C.SHOP_RANGE;
    }
    openShop() { this.shopOpen = true; this.game.input.release(); this.game.input.enabled = false; BB.hud.openShop(this); BB.audio.play('open'); }
    closeShop() { if (!this.shopOpen) return; this.shopOpen = false; this.game.input.enabled = true; BB.hud.closeShop(); BB.audio.play('close'); if (!this.over && !this.game.input.menuOpen()) this.game.input.capture(); }
    buy(id) { this.request('buy', id); }
    // Is this player drinking tea right now? (The extra second: in case the end was never reported.)
    drinking(slot) { const p = this.players[slot]; return !!p && p.drinkAt > 0 && performance.now() - p.drinkAt < (C.TEA.DRINK_S + 1) * 1000; }
    throwGust(now) {
      if (now < this.nextThrow) return;
      if (!this.myInv().gust) { BB.hud.toast('No Gust orbs. Buy them at your shop'); BB.audio.play('deny'); return; }
      this.nextThrow = now + C.GUST.COOLDOWN_S * 1000;
      // Aim at the block or player the cross in the middle points at, from your own head. A little
      // higher the further away it is, because the orb falls while it flies (up to about 18 blocks).
      // Pointing at the empty sky? Then it simply goes that way.
      this.ray.setFromCamera(new THREE.Vector2(0, 0), this.game.camera);
      const P = this.player, o = this.ray.ray.origin, d = this.ray.ray.direction, back = P.firstPerson ? 0 : P.camDist;
      const hit = this.world.raycast(o.x, o.y, o.z, d.x, d.y, d.z, back + 40), spot = new THREE.Vector3(), box = new THREE.Box3();
      let dist = hit ? hit.dist : Infinity;
      for (const p of this.players) {
        if (p.team === this.myTeam || !p.alive || !p.av.visible) continue;
        const a = p.av.position; box.min.set(a.x - 0.6, a.y - 0.2, a.z - 0.6); box.max.set(a.x + 0.6, a.y + 2, a.z + 0.6);
        if (this.ray.ray.intersectBox(box, spot)) dist = Math.min(dist, spot.distanceTo(o));
      }
      const sky = dist > back + 40; dist = sky ? back + 40 : Math.max(back + 2, dist);
      const x = o.x + d.x * dist - P.box.x, y = o.y + d.y * dist - P.box.y - 1.5, z = o.z + d.z * dist - P.box.z, l = Math.hypot(x, y, z) || 1;
      const t = Math.min(l, 18) / C.GUST.SPEED, up = sky ? 0 : C.GUST.GRAVITY * t * t / 2 * l / Math.min(l, 18);
      this.request('throw', ...[x, y + up, z].map(v => +(v / l).toFixed(3)));
    }
    drinkTea() {
      const p = this.players[this.mySlot];
      const no = !p.inv.tea ? 'No Ember tea. Buy it at your shop' : p.hp >= C.MAX_HP ? 'You already have full health' : '';
      if (no) { BB.hud.toast(no); BB.audio.play('deny'); } else this.request('drink');
    }

    // ---- every frame ---------------------------------------------------------------
    update(dt) {
      const inp = this.game.input, now = performance.now(), P = this.player;
      const alive = this.mySlot >= 0 && this.players[this.mySlot].alive && !this.over;

      // Hotbar choice.
      for (let i = 1; i <= 9; i++) if (inp.took('key:' + i)) this.slot = i - 1;
      if (inp.wheel && (inp.locked || inp.touch || inp.keys.shift)) { this.slot = ((this.slot + inp.wheel) % 9 + 9) % 9; inp.wheel = 0; }
      if (inp.took('key:q') || inp.took('shape')) { if (this.slot === 3) this.shapeIdx = BB.nextShape(this.shapeIdx, this.myInv()); this.slot = 3; }
      if (inp.took('next')) this.slot = (this.slot + 1) % 9;
      if (this.slot !== this.slotBefore || this.shapeIdx !== this.shapeBefore) {
        if (this.slotBefore !== undefined) BB.audio.play(this.shapeIdx !== this.shapeBefore ? 'shape' : 'select');
        this.slotBefore = this.slot; this.shapeBefore = this.shapeIdx;
        BB.hud.updateInventory(this);   // the Blocks slot shows the chosen shape
      }
      const held = this.held();

      // Shop (E near your counter), help (H).
      if (inp.took('key:e') || inp.took('shop')) { if (this.shopOpen) this.closeShop(); else if (alive && this.nearShop()) this.openShop(); else BB.audio.play('deny'); }
      if (this.shopOpen && (inp.took('key:escape') || !this.nearShop())) this.closeShop();

      // Move (slower while you drink).
      const busy = this.drinking(this.mySlot);
      P.slowed = busy ? C.TEA.WALK : 1;
      P.update(dt, inp, held, r => this.has(r));
      if (alive && P.box.y < C.VOID_Y && (!this.voidSent || now - this.voidAt > 2000)) {
        if (!this.voidSent) BB.audio.play('fall');
        this.voidSent = true; this.voidAt = now; P.frozen = true; this.request('void');   // asked again if the host missed it
      }
      if (P.box.y < -200) { P.box.y = -200; P.vel.y = 0; }   // deep enough: stop falling

      // Powers and light bridge.
      const free = alive && inp.enabled && !busy;   // not while the shop is open, or your hands are busy with tea
      if (free && (inp.took('key:t') || inp.took('drink'))) this.drinkTea();
      if (free && !P.frozen && (inp.took('key:x') || inp.took('throw'))) this.throwGust(now);
      if (free && (inp.took('key:f') || inp.took('power'))) {
        if (held === 'cu' && this.has('cu')) { if (P.tryBurst(now)) { BB.audio.play('power'); BB.hud.toast('Copper speed burst!'); } else { BB.hud.toast('Speed burst is recharging'); BB.audio.play('recharge'); } }
        else { BB.hud.toast(BB.hud.powerHint(held)); BB.audio.play('deny'); }
      }
      if (free && (inp.took('key:b') || inp.took('bridge'))) {
        if (this.has('cr') || this.has('lum')) {
          const fx = -Math.sin(P.camYaw), fz = -Math.cos(P.camYaw);
          this.request('bridge', +fx.toFixed(2), +fz.toFixed(2));
          BB.audio.play('power');
        } else { BB.hud.toast('A light bridge costs 1 Crystal or 1 Lumite'); BB.audio.play('deny'); }
      }

      // Mine / attack (hold) and place.
      const target = alive && !P.frozen ? this.aim() : null;
      this.outline.visible = !!(target && target.kind === 'block');
      if (this.outline.visible) this.outline.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
      let swinging = false;
      // While you mine, your character turns to face where you are looking.
      if (alive && inp.mining && !busy && !P.frozen) P.yaw = Math.atan2(-Math.sin(P.camYaw), -Math.cos(P.camYaw));
      // You can only break a block that is in front of your character (not
      // beside you, behind you or right under your feet).
      // Mining also has a shorter reach than building: MINE_REACH blocks.
      const inFront = t => BB.util.inFront(P.box.x, P.box.z, P.yaw, t.x + 0.5, t.z + 0.5, C.MINE_FRONT_COS, 0.45) &&
        Math.hypot(t.x + 0.5 - P.box.x, t.y + 0.5 - (P.box.y + 1.5), t.z + 0.5 - P.box.z) <= C.MINE_REACH;
      if (alive && inp.mining && !busy && target && (target.kind === 'player' || inFront(target))) {
        if (target.kind === 'player' || target.id === B.CORE) {
          if (now >= this.nextSwing) {
            this.nextSwing = now + (target.kind === 'player' ? C.HIT_COOLDOWN_S * 1000 : 350);
            swinging = true; BB.audio.play('swing');
            if (target.kind === 'player') this.request('hitp', target.slot);
            else this.request('mine', target.x, target.y, target.z);
          }
          this.mineP = 0;
        } else {
          const k = BB.util.key(target.x, target.y, target.z), def = BB.BLOCKS[target.id];
          if (!def.mine) {   // you swing at it, but it does not break
            this.mineP = 0; this.mineT = null;
            swinging = (now % 400) < 200;
            if (now >= this.nextSwing) { this.nextSwing = now + 400; BB.audio.play('clunk'); }
          }
          else if (!this.pending.has(k) || now - this.pending.get(k) > 1500) {
            const same = k + ':' + target.id;   // the same block, and still the same kind of block
            if (this.mineT !== same) { this.mineT = same; this.mineP = 0; if (def.tough) this.request('dig', target.x, target.y, target.z); }
            const time = def.mine[held === 'pickaxe' ? 1 : 0];
            this.mineP += dt / time;
            if (Math.floor(this.mineP * 5) !== Math.floor((this.mineP - dt / time) * 5)) { BB.audio.play('tick', 1, target.id); this.bits.burst(target.x + target.nx * 0.55, target.y + target.ny * 0.55, target.z + target.nz * 0.55, target.id, 2); }
            swinging = (now % 400) < 200;
            if (this.mineP >= 1) { this.request('mine', target.x, target.y, target.z); this.pending.set(k, now); this.mineP = 0; this.mineT = null; }
          } else { this.mineP = 0; this.mineT = null; }   // already asked for this one
        }
      } else { this.mineP = 0; this.mineT = null; }
      // Show cracks that grow as the block gets closer to breaking.
      this.cracks.visible = this.mineP > 0 && !!target && target.kind === 'block';
      if (this.cracks.visible) {
        this.cracks.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
        const step = Math.min(CRACK_STEPS - 1, Math.floor(this.mineP * CRACK_STEPS));
        if (this.cracks.material.map !== this.crackTex[step]) { this.cracks.material.map = this.crackTex[step]; this.cracks.material.needsUpdate = true; }
      }

      if (free && (inp.took('place') || inp.took('key:g'))) {
        if (held !== 'block') { BB.hud.toast('Pick the Blocks slot (4) to build'); BB.audio.play('deny'); }
        else if (target && target.kind === 'block') {
          const x = target.x + target.nx, y = target.y + target.ny, z = target.z + target.nz;
          const shape = BB.PLACE_SHAPES[this.shapeIdx];
          const inv = this.myInv();
          if (!inv.blocks[shape.id]) { BB.hud.toast('No ' + shape.name.toLowerCase() + ' blocks left. Buy more at your shop.'); BB.audio.play('deny'); }
          else if (!(x + 1 > P.box.x - 0.3 && x < P.box.x + 0.3 && y + 1 > P.box.y && y < P.box.y + 1.75 && z + 1 > P.box.z - 0.3 && z < P.box.z + 0.3)) {
            const id = shape.id === 'ramp' ? BB.rampFor(-Math.sin(P.camYaw), -Math.cos(P.camYaw)) : shape.block;
            this.request('place', x, y, z, id);
            swinging = true;
          }
        }
      }

      // Share my position (about 15 times a second).
      if (now - this.lastPos > 1000 / C.NET.POSITION_HZ) {
        this.lastPos = now;
        const flags = (P.moving ? 1 : 0) | (swinging ? 2 : 0) | (P.gliding ? 4 : 0) | (P.crouching ? 8 : 0) | (P.swimming ? 16 : 0) | (P.sprinting ? 32 : 0);
        this.room.presence({ p: this.posArr(), h: held, a: flags });
      }

      // Draw characters.
      for (const p of this.players) {
        if (p.slot === this.mySlot) {
          p.av.visible = p.alive && P.box.y > C.VOID_Y && !P.camClose;   // hidden in first person
          p.av.position.set(P.box.x, P.box.y, P.box.z); p.av.rotation.y = P.yaw;
          BB.animateAvatar(p.av, dt, { moving: P.moving && (P.onGround || P.swimming), swinging, held, armor: p.armor, gliding: P.gliding, crouching: P.crouching, swimming: P.swimming, sprinting: P.sprinting });
        } else {
          p.av.visible = p.alive && !!p.target;
          if (p.target) {
            const a = p.av.position, k = Math.min(1, dt * 12);
            if (a.distanceTo(new THREE.Vector3(p.target[0], p.target[1], p.target[2])) > 6) a.set(p.target[0], p.target[1], p.target[2]);
            else { a.x += (p.target[0] - a.x) * k; a.y += (p.target[1] - a.y) * k; a.z += (p.target[2] - a.z) * k; }
            p.av.rotation.y = p.target[3];
          }
          BB.animateAvatar(p.av, dt, { moving: !!(p.flags & 1), swinging: !!(p.flags & 2), held: p.held, armor: p.armor, gliding: !!(p.flags & 4), crouching: !!(p.flags & 8), swimming: !!(p.flags & 16), sprinting: !!(p.flags & 32) });
          // Hear other players nearby: their footsteps and their swings.
          if (p.av.visible) {
            const a = p.av.position;
            BB.audio.remoteSteps(p, dt, a.x, a.y, a.z, !!(p.flags & 1) && !(p.flags & 16), !!(p.flags & 32), this.world);
            if ((p.flags & 2) && !(p.flagsBefore & 2)) BB.audio.at('swing', a.x, a.y + 1, a.z, 0, 12);
            p.flagsBefore = p.flags;
          }
        }
        if (p.av.userData.hurt > 0) { const h = p.av.userData.hurt = Math.max(0, p.av.userData.hurt - dt); p.av.userData.body.position.y = Math.sin(h * 40) * 0.05; }
      }

      // Camera: behind you while alive; a still view over the map while out
      // (it turns only when you move the mouse).
      const out = this.mySlot < 0 || this.players[this.mySlot].out;
      if (out || this.over) {
        const t = P.camYaw;
        const r = this.map.D + 30;
        this.game.camera.position.set(Math.sin(t) * r, 45, Math.cos(t) * r);
        this.game.camera.lookAt(0, -4, 0);
      } else P.updateCamera();

      for (const bv of this.beaconViews) bv.update(dt);
      this.updateEndgame(dt, alive);
      this.midCrystal.rotation.y += dt * 0.8; this.midCrystal.position.y = 4.2 + Math.sin(performance.now() / 600) * 0.25;
      // The sun's shadows follow you, or the middle of the map while you watch.
      this.bits.update(dt); this.gusts.update(dt);
      this.sky.update(this.game.camera, out || this.over ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(P.box.x, P.box.y, P.box.z));
      // Sounds: where your ears are, nature around you, your heartbeat when
      // you are nearly knocked out, and music that gets more exciting when
      // only two players (or teams) are left.
      const cam = this.game.camera.position;
      BB.audio.listener = (out || this.over) ? [cam.x, cam.y, cam.z] : [P.box.x, P.box.y + 1.5, P.box.z];
      BB.audio.ambient(dt, this.world, this.sky.night);
      if (alive && this.started && this.players[this.mySlot].hp <= 6 && now > (this.nextBeat || 0)) { this.nextBeat = now + 1100; BB.audio.play('heartbeat'); }
      const standing = new Set(this.players.filter(p => !p.out).map(p => p.team)).size;
      // With two teams there are always two, so there it starts when a Beacon breaks.
      const finale = standing <= 2 && !this.info.practice && (this.beacons.length > 2 || this.beacons.some(b => b.broken)) || !['calm', 'soon'].includes(this.stage);
      BB.music.setLevel(!this.started || this.over ? 0 : finale ? 2 : 1);
      this.view.update();
      BB.hud.tick(this, now);

      if (this.returnAt && now > this.returnAt) { this.returnAt = 0; this.game.backToLobby({ requeue: this.requeue && (this.info.mode || 'normal') }); }
      inp.endFrame();
    }

    // The endgame on this screen: the edge you can see, and a message at every new stage.
    updateEndgame(dt, alive) {
      if (!this.started || this.over || this.info.practice) { this.edgeView.update(dt, Infinity); return; }
      const g = this.end = BB.endgame(this.elapsed(), this.map);
      this.edgeView.update(dt, g.edge);
      const sp = BB.oreSpeed(this.elapsed());
      if (sp > this.oreSp && this.edge === Infinity) { BB.hud.feed('Ores now grow back ' + sp + 'x as fast', '#ffd23a'); BB.audio.play('grow'); }
      this.oreSp = sp;
      if (g.stage === this.stage) return;
      this.stage = g.stage;
      const say = {
        soon: ['All Beacons fade in 1 minute', 'After that, nobody comes back.'],
        fade: ['The Beacons are fading', 'Get ready to go to the middle island. The other islands crumble soon.'],
        crumble: ['The islands are crumbling!', 'Go to the middle island.'],
        last: ['Last stand', 'Soon the middle crumbles too.'],
        end: ['The last ground is crumbling!', 'Stay on it! If nobody falls off first, the most health wins.'],
      }[g.stage];
      if (!say) return;
      BB.hud.feed(say[0], '#c08aff');
      if (alive) BB.hud.banner(say[0], say[1], 4000);
      BB.audio.play(g.stage === 'soon' ? 'notify' : 'broken', 0.7);
    }

    dispose() {
      clearInterval(this.hostTimer);
      for (const u of this.unsubs) try { u(); } catch (_) {}
      this.view.dispose(); this.gusts.dispose();
      for (const t of this.crackTex) t.dispose();
      if (this.sky.sun.shadow.map) this.sky.sun.shadow.map.dispose();
      this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (BB._water && m === BB._water.mat) return; if (m.map && m.map !== BB._atlas.map) m.map.dispose(); m.dispose(); }); });
    }
  };
})();
