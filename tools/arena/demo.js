// =============================================================================
// demo.js — the RECORDING MODE for the IU Arena video (see IU-VIDEO.md).
//
// It does nothing in a normal game. Only when globalThis.IUArenaRecording is
// true before the page starts, it offers globalThis.IUArenaDemo, and a recorder
// can ask for every picture of the film, one by one.
//
// The film is played by the real game: the real map, the real host that judges
// every hit, purchase and Beacon, and the real player movement. Only the four
// players are moved by the script below instead of by people. The clock and
// chance come from the script too, so every recording looks exactly the same.
// Nothing is saved or sent, and nobody else is online.
// =============================================================================
(function () {
  if (globalThis.IUArenaRecording !== true) return;
  const C = BB.CONFIG, B = BB.B;
  const FPS = 30, BPM = 120, W = 1280, H = 720, DT = 1 / FPS;
  const NAMES = [['Sunny_Fox', '#f0b030'], ['Lucky_Otter', '#3a7bd5'], ['Brave_Owl', '#e0504a'], ['Misty_Lynx', '#9a5ad8']];

  // ---- our own clock and chance, only while a picture is made -------------------
  let ms = 0, chance = null, hour = 10;
  const START = 1700000000000 - 1700000000000 % (C.DAY_LENGTH_S * 1000);   // the start of a game day (6:00)
  function own(fn) {
    const A = BB.audio, old = [BB.now, BB.today, BB.random, A.play, A.at];
    BB.now = () => ms; BB.today = () => START + (hour - 6) / 24 * C.DAY_LENGTH_S * 1000 + ms; BB.random = () => chance(); A.play = A.at = () => {};
    try { return fn(); } finally { [BB.now, BB.today, BB.random, A.play, A.at] = old; }
  }

  // ---- one player of the film -----------------------------------------------------
  class Actor {
    constructor(stage, slot) {
      this.stage = stage; this.slot = slot; this.team = BB.teamOf('doubles', slot); this.peer = 'demo' + slot;
      const T = BB.TEAMS[this.team];
      this.av = BB.makeAvatar({ body: 'blocky', color: NAMES[slot][1], team: T.color, teamCss: T.css, name: NAMES[slot][0] });
      stage.scene.add(this.av);
      this.P = new BB.LocalPlayer(stage.world, stage.camera); this.P.firstPerson = false;
      this.held = 'hand'; this.alive = false; this.armor = 0; this.rq = []; this.nr = 0; this.goal = null; this.job = null; this.swing = false; this.nextSwing = 0;
      // The "keys" this player holds.
      this.keys = { f: 0, s: 0, jump: false, run: false, enabled: true, lookDX: 0, lookDY: 0, wheel: 0, took: () => false, move() { return { f: this.f, s: this.s }; }, jumpHeld() { return this.jump; }, sprintHeld() { return this.run; }, crouchHeld: () => false };
    }
    get host() { return this.stage.host.players[this.slot]; }
    at(x, z, lookX, lookZ, y = 1) { this.P.teleport(x, y, z, Math.atan2(lookX - x, lookZ - z)); this.P.onGround = true; this.alive = true; this.goal = this.job = null; this.keys.run = this.keys.jump = false; return this; }
    look(x, z) { const b = this.P.box; this.P.yaw = Math.atan2(x - b.x, z - b.z); this.P.camYaw = this.P.yaw + Math.PI; }
    go(x, z, run) { this.goal = [x, z]; this.keys.run = !!run; }
    ask(type, ...args) { this.rq.push([++this.nr, type, ...args]); if (this.rq.length > 16) this.rq.shift(); }
    // Throw a Gust orb at a place, a little higher the further away it is (like the game does).
    throwAt(x, y, z) {
      const b = this.P.box, d = [x - b.x, y - b.y - 1.5, z - b.z], l = Math.hypot(...d), t = l / C.GUST.SPEED;
      this.look(x, z); this.ask('throw', d[0] / l, (d[1] + C.GUST.GRAVITY * t * t / 2) / l, d[2] / l); this.swing = true;
    }
    hit(other) { const b = other.P.box; this.look(b.x, b.z); this.swing = true; this.ask('hitp', other.slot); }
    // Work on a block until it breaks: the same time and rules as in a match.
    work(cell) { this.job = cell && { cell, done: 0 }; }

    step() {
      const P = this.P, k = this.keys, b = P.box;
      k.f = 0;
      if (this.goal && !P.frozen) {
        const dx = this.goal[0] - b.x, dz = this.goal[1] - b.z;
        if (Math.hypot(dx, dz) < 0.3) { this.goal = null; k.run = false; } else { P.camYaw = Math.atan2(-dx, -dz); k.f = 1; }
      }
      for (let i = 0; i < 2; i++) P.update(DT / 2, k, this.held, () => true);
      if (this.alive && b.y < C.VOID_Y && !this.fell) { this.fell = true; this.ask('void'); }
      this.dig();
    }
    dig() {
      const S = this.stage, j = this.job; if (!j) return;
      const [x, y, z] = j.cell, id = S.world.get(x, y, z), def = BB.BLOCKS[id];
      this.look(x + 0.5, z + 0.5);
      if (id === B.CORE) { if (ms >= this.nextSwing) { this.nextSwing = ms + 350; this.swing = true; this.ask('mine', x, y, z); } return; }
      if (!id) { this.job = null; S.cracks(this.slot); return; }
      const before = j.done; j.done += DT / def.mine[this.held === 'pickaxe' ? 1 : 0];
      this.swing = ms % 400 < 200;
      if (Math.floor(j.done * 5) !== Math.floor(before * 5)) S.bits.burst(x, y, z, id, 3);
      if (j.done >= 1 && !j.asked) { j.asked = true; this.ask('mine', x, y, z); }
      S.cracks(this.slot, j.cell, Math.min(0.99, j.done));
    }
    draw() {
      const P = this.P, b = P.box;
      this.av.visible = this.alive; this.av.position.set(b.x, b.y, b.z); this.av.rotation.y = P.yaw;
      BB.animateAvatar(this.av, DT, { moving: P.moving && P.onGround, swinging: this.swing, held: this.held, armor: this.armor, sprinting: P.sprinting });
      this.swing = false;
    }
    presence() { const b = this.P.box; return { p: [b.x, b.y, b.z, this.P.yaw], h: this.held, a: 0, rq: this.rq, ack: 1e9, ch: 1 }; }
  }

  // ---- one scene: a whole 2v2 match, put in the middle of the action ----------------
  class Stage {
    constructor(nr) {
      ms = 0; chance = BB.util.rng(900 + nr); hour = SCENES[nr].hour || 10; this.nr = nr;
      this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 2200);
      this.sky = new BB.Sky(this.scene, { extent: 46, fogNear: 160, fogFar: 420 });
      this.world = new BB.World(); this.map = BB.buildMatchMap(this.world, 2026, 'doubles');
      this.view = new BB.WorldView(this.world, this.scene);
      this.beacons = this.map.islands.map(i => new BB.BeaconView(this.scene, this.sky, i.beacon, BB.TEAMS[i.slot].color));
      const light = new THREE.PointLight(0x4ff0dc, 1.6, 30); light.position.set(0.5, 4, 0.5); this.scene.add(light);
      this.crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshBasicMaterial({ color: 0x7ffff0 })); this.crystal.position.set(0.5, 4.2, 0.5); this.scene.add(this.crystal);
      this.bits = new BB.Bits(this.scene, this.world); this.bits.calm = false;
      this.gusts = new BB.GustView(this.scene, this.world); this.edgeView = new BB.EdgeView(this.scene); this.edge = Infinity;
      this.crackTex = BB.makeCrackTextures(); this.crackBox = [];
      this.focus = new THREE.Vector3();
      this.actors = NAMES.map((_, i) => new Actor(this, i));
      // The real host of a match, in a room without a connection. We call its tick() ourselves.
      const room = { peers: () => this.actors.map(a => ({ peer: a.peer, presence: a.presence() })), onPeers: () => () => {}, presence: () => Promise.resolve(), emit: (topic, d) => { for (const e of d.e) this.apply(e); return Promise.resolve(); } };
      this.host = new BB.Host(room, { id: 'demo', mode: 'doubles', seed: 2026, players: this.actors.map(a => ({ peer: a.peer, slot: a.slot, name: NAMES[a.slot][0] })) });
      this.host.stop(); this.host.startAt = 0; this.host.tick();
      for (const a of this.actors) { Object.assign(a.host.inv, { sword: true, pickaxe: true, push: true, gust: 4, cr: 4, cu: 0 }); a.host.armor = a.armor = 1; }
    }
    // A result from the host, shown the way a match shows it.
    apply(e) {
      const a = this.actors[e[1]];
      switch (e[0]) {
        case 'b': { const [, x, y, z, id] = e, before = this.world.get(x, y, z); this.world.set(x, y, z, id); if (!id && before && before !== B.LIGHT && this.live) this.bits.burst(x, y, z, before, 14); break; }
        case 'spawn': { const i = this.map.islands[a.team], s = i.spawns[a.slot % i.spawns.length]; a.at(s[0], s[2], 0, 0); a.P.teleport(...s, i.faceYaw); a.P.frozen = false; a.fell = false; break; }
        case 'hit': a.P.knock(e[2], e[3], e[4]); a.av.userData.hurt = 0.25; break;
        case 'ko': a.alive = false; a.P.frozen = true; break;
        case 'bcn': this.beacons[e[1]].set(e[2] / C.BEACON_HP, e[3], !!e[4]); break;
        case 'throw': this.gusts.start(e[1], e.slice(3, 6), e.slice(6, 9)); break;
        case 'burst': this.gusts.end(e[1], e[2], e[3], e[4]); break;
        case 'edge': this.edge = e[1]; { const gone = BB.crumble(this.world, this.edge); if (this.live) this.edgeView.fall(gone); }
          this.beacons.forEach((v, i) => { const c = this.map.islands[i].beacon; if (BB.beyondEdge(c[0], c[2], this.edge)) v.group.visible = false; }); break;
        case 'win': this.won = e[1]; break;
      }
    }
    // The growing cracks on the block a player works on.
    cracks(slot, cell, part) {
      let m = this.crackBox[slot];
      if (!m) { m = this.crackBox[slot] = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({ map: this.crackTex[0], transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.scene.add(m); }
      m.visible = !!cell; if (cell) { m.position.set(cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5); m.material.map = this.crackTex[Math.floor(part * this.crackTex.length)]; }
    }
    // The end of a long match: all Beacons are out and only the middle is left. In "s" seconds the next ring falls.
    late(s) {
      this.host.startedAt = BB.today() - (C.ENDGAME.FADE_START_S + C.ENDGAME.FADE_S + 44 * C.ENDGAME.CRUMBLE_EVERY_S + s) * 1000;
      for (const b of this.host.beacons) { b.broken = true; b.hp = 0; } this.beacons.forEach(v => v.set(0, 0, true)); this.host.faded = C.BEACON_HP;
    }
    // Build a block for the scene, on the host and on the screen.
    block(x, y, z, id) { this.host.world.set(x, y, z, id); this.world.set(x, y, z, id); }
    // The height to stand on at a place.
    ground(x, z) { let y = 3; while (y > -20 && !this.world.solid(Math.floor(x), y, Math.floor(z))) y--; return y + 1; }
    put(slot, x, z, lookX, lookZ) { return this.actors[slot].at(x, z, lookX, lookZ, this.ground(x, z)); }
    away(...slots) { for (const s of slots) { this.actors[s].at(s * 3 + 200, 200, 0, 0); this.actors[s].P.frozen = true; this.actors[s].alive = false; } }
    cam(x, y, z, lx, ly, lz, fov = 50) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); this.camera.position.set(x, y, z); this.camera.lookAt(lx, ly, lz); this.focus.set(lx, ly, lz); }

    step(beat) {
      ms += 1000 / FPS;
      for (const a of this.actors) if (!a.P.frozen) a.step();
      this.host.tick();
      SCENES[this.nr].play(this, beat);
      this.look();
    }
    look() {
      for (const a of this.actors) { a.draw(); if (a.av.userData.hurt > 0) a.av.userData.hurt -= DT; }
      for (const v of this.beacons) v.update(DT);
      this.bits.update(DT); this.gusts.update(DT); this.edgeView.update(DT, this.edge);
      this.crystal.rotation.y += DT * 0.8; this.crystal.position.y = 4.2 + Math.sin(ms / 600) * 0.25;
      this.sky.update(this.camera, this.focus); this.view.update(Infinity);
    }
    dispose() {
      this.host.stop(); this.view.dispose(); this.gusts.dispose(); for (const t of this.crackTex) t.dispose();
      if (this.sky.sun.shadow.map) this.sky.sun.shadow.map.dispose();
      this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) { if (BB._water && m === BB._water.mat) continue; if (m.map && m.map !== BB._atlas.map) m.map.dispose(); m.dispose(); } });
    }
  }

  // Do something once, when the scene reaches a beat.
  const once = (S, beat, at, fn) => { S.did = S.did || new Set(); if (beat >= at && !S.did.has(at)) { S.did.add(at); fn(); } };
  // Blocks of a kind on an island that stand on the ground, with a free place in front of them.
  function reachable(S, island, id) {
    const out = [];
    S.world.forEach((x, y, z, b) => {
      if (b !== id || y < 0 || y > 1 || Math.hypot(x - island.cx, z - island.cz) > island.R) return;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = x + dx * 2 + 0.5, pz = z + dz * 2 + 0.5; if (!S.world.boxBlocked(px, 1, pz, 0.35, 1.8) && S.world.solid(Math.floor(px), 0, Math.floor(pz)) && !S.world.get(x + dx, 1, z + dz) && !S.world.get(x, y + 1, z) === (y === 0)) { out.push({ cell: [x, y, z], from: [px, pz], side: [dx, dz] }); return; } }
    });
    return out;
  }

  // ---- the film -------------------------------------------------------------------
  // set = where everything is at the start, play = what happens (beat = 0 to beats).
  const SCENES = [
    { tag: 'gust-hook', act: 0, beats: 4, action: 'A Gust orb blows a Green player off a narrow bridge into the void.', cues: [[0.5, 'boost'], [1, 'hit']],
      set(S) {
        for (let z = 11; z <= 25; z++) { S.block(0, 0, z, B.CUBE); if (z < 18) S.block(-6, 0, z, B.CUBE); }   // two bridges next to each other
        S.put(0, -5.5, 15.5, 0.5, 16); S.put(2, 0.5, 18.5, 0.5, 0).go(0.5, 11); S.away(1, 3); S.actors[2].held = 'sword';
        S.cam(-1.5, 4.6, 24.5, -1.2, 0.2, 14);
      },
      play(S, t) { once(S, t, 0.3, () => S.actors[0].throwAt(0.5, 2, 16.6)); } },
    { tag: 'mine-copper', act: 0, beats: 8, action: 'Two partners on the Blue island mine copper and wood with their pickaxes.', cues: [[2, 'block'], [4, 'block'], [6, 'block']],
      set(S) {
        const home = S.map.islands[0], ore = reachable(S, home, B.CU)[0], near = o => Math.hypot(o.cell[0] - ore.cell[0], o.cell[2] - ore.cell[2]);
        const log = reachable(S, home, B.LOG).filter(o => near(o) > 3).sort((a, b) => near(a) - near(b))[0];
        S.jobs = [ore, log]; S.away(2, 3);
        S.jobs.forEach((j, i) => { const a = S.put(i, ...j.from, j.cell[0] + 0.5, j.cell[2] + 0.5); a.held = 'pickaxe'; });
        const mx = (ore.cell[0] + log.cell[0] + 1) / 2, mz = (ore.cell[2] + log.cell[2] + 1) / 2;
        S.cam(mx + 6.2, 4.2, mz - 0.6, mx, 1.1, mz, 46);
      },
      play(S, t) {   // a new block on beats 1, 3 and 5: it breaks about a second later
        for (const beat of [1, 3, 5]) once(S, t, beat, () => S.jobs.forEach((j, i) => {
          const [x, y, z] = j.cell, b = S.actors[i].P.box;
          const next = [[0, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 2, 0]].map(d => [x + d[0], y + d[1], z + d[2]]).find(c => ['cu', 'ag', 'wood'].includes((BB.BLOCKS[S.world.get(...c)] || {}).drop) && Math.hypot(c[0] + 0.5 - b.x, c[1] - 1, c[2] + 0.5 - b.z) < C.MINE_REACH);
          if (next) S.actors[i].work(next);
        }));
        for (const a of S.actors.slice(0, 2)) a.keys.jump = t > 6.4 && t < 7.4;
      } },
    { tag: 'light-bridge', act: 1, beats: 8, action: 'Sunny_Fox spends a crystal on a light bridge, and both partners run across the void.', cues: [[1, 'bridge'], [2, 'boost']],
      set(S) {
        let z = -30; while (S.world.solid(0, 0, z + 1)) z++;
        S.edgeZ = z + 0.5; S.put(0, 0.5, S.edgeZ, 0.5, 0); S.put(1, 0.5, S.edgeZ - 1.8, 0.5, 0); S.away(2, 3); S.actors[0].held = 'cr';
        S.cam(10, 5.4, S.edgeZ - 2, 0.5, 0.3, S.edgeZ + 6.2, 46);
      },
      play(S, t) { once(S, t, 1, () => { S.actors[0].swing = true; S.actors[0].ask('bridge', 0, 1); }); once(S, t, 2, () => S.actors[0].go(0.5, S.edgeZ + 13.5, true)); once(S, t, 2.4, () => S.actors[1].go(0.5, S.edgeZ + 12, true)); } },
    { tag: 'sword-clash', act: 1, beats: 8, action: 'Sword fight on an unfinished bridge: Brave_Owl shoves Sunny_Fox off the end.', cues: [[1, 'blade'], [2, 'blade'], [3, 'blade'], [6, 'hit']],
      set(S) {
        let x = 4; while (S.world.solid(x + 1, 0, 0)) x++;
        for (let i = 1; i <= 5; i++) S.block(++x, 0, 0, B.CUBE);
        S.rim = x; S.put(0, x - 0.6, 0.5, 0, 0.5); S.put(2, x - 3.4, 0.5, 20, 0.5); S.away(1, 3); for (const i of [0, 2]) S.actors[i].held = 'sword';
        S.cam(x + 1.2, 3.2, 8.2, x - 0.6, 0.6, 0.5);
      },
      play(S, t) {
        const [a, , b] = S.actors;
        once(S, t, 1, () => a.hit(b)); once(S, t, 1.6, () => b.go(S.rim - 2.6, 0.5)); once(S, t, 2, () => { b.hit(a); }); once(S, t, 2.6, () => a.go(S.rim - 0.4, 0.5)); once(S, t, 3, () => a.hit(b));
        once(S, t, 3.6, () => b.go(S.rim - 2.4, 0.5)); once(S, t, 4.4, () => { b.hit(a); }); once(S, t, 5, () => { a.go(S.rim - 0.3, 0.5); b.go(S.rim - 1.9, 0.5); b.held = 'push'; }); once(S, t, 5.8, () => b.hit(a));
      } },
    { tag: 'beacon-respawn', act: 2, beats: 8, action: 'The Blue Beacon is still lit, so Sunny_Fox comes back and runs out again with Lucky_Otter.', cues: [[3, 'lift'], [5.5, 'boost']],
      set(S) {
        const h = S.map.islands[0], s = h.spawns; S.away(0, 2, 3); S.put(1, s[1][0], s[1][2], s[0][0], s[0][2]);
        const p = S.actors[0].host; p.alive = false; p.respawnAt = BB.today() + 1400; S.home = h;
        const c = h.beacon, f = Math.sign(-h.cz); S.f = f;
        S.cam(s[0][0] - 4, 3.6, s[0][2] + f * 6, (s[0][0] + c[0]) / 2 - 0.4, 2, (s[0][2] + c[2]) / 2, 56);
      },
      play(S, t) { const s = S.home.spawns; once(S, t, 3.2, () => { S.actors[0].held = S.actors[1].held = 'sword'; S.actors[1].keys.jump = true; }); once(S, t, 4, () => { S.actors[1].keys.jump = false; }); once(S, t, 5.4, () => { S.actors[0].go(1.1, s[0][2] + S.f * 9, true); S.actors[1].go(-0.1, s[1][2] + S.f * 9, true); }); } },
    { tag: 'duo-beacon', act: 2, beats: 8, action: 'Lucky_Otter blows the guard away with a Gust orb while Sunny_Fox breaks the Green Beacon.', cues: [[1, 'boost'], [1.5, 'hit'], [3, 'block'], [6, 'finish']],
      set(S) {
        const h = S.map.islands[1], c = h.beacon, f = Math.sign(-h.cz); S.core = c; S.f = f; S.away(3);
        S.put(2, c[0] + 0.5, c[2] + 0.5 + f * 2.6, c[0] + 0.5, 0); S.put(1, c[0] - 1.1, c[2] + 0.5 + f * 6, c[0], c[2] + f * 2.6); S.put(0, c[0] + 1.9, c[2] + 0.5 + f * 6.4, c[0], c[2]);
        S.actors[2].held = 'sword'; S.actors[0].held = 'pickaxe'; S.host.beacons[1].hp = 22; S.beacons[1].set(22 / C.BEACON_HP, 0, false);
        S.cam(c[0] + 0.5, 4.6, c[2] + f * 10.4, c[0] + 0.5, 2, c[2] + f * 1.5);
      },
      play(S, t) { const c = S.core; once(S, t, 0.8, () => { const b = S.actors[2].P.box; S.actors[1].throwAt(b.x, b.y + 1.1, b.z); }); once(S, t, 1.2, () => S.actors[0].go(c[0] + 0.2, c[2] + 0.5 + S.f * 2.5, true)); once(S, t, 2.6, () => { S.actors[0].goal = null; S.actors[0].work(c); }); if (S.beacons[1].broken) S.actors[0].work(null); once(S, t, 6.4, () => { S.actors[0].keys.jump = S.actors[1].keys.jump = true; }); } },
    { tag: 'last-stand', act: 3, beats: 8, hour: 16.6, action: 'The world crumbles around the middle island, and both Blue partners push the last Green player off the edge.', cues: [[1, 'blade'], [2, 'blade'], [4, 'blade'], [6, 'finish']],
      set(S) {
        S.late(2.9); S.host.players[3].out = true; S.away(3); S.host.tick();
        S.put(2, 0.5, 9.2, 0, 0); S.put(0, -2.6, 6.4, 0.5, 8); S.put(1, 3.6, 6.4, 0.5, 8); for (const i of [0, 1, 2]) S.actors[i].held = 'sword';
        S.cam(0.5, 4.3, 1.9, 0.5, 0.6, 9, 56);
      },
      play(S, t) {
        const [a, b, g] = S.actors, near = (p, s) => { const q = g.P.box; p.go(q.x + s, q.z - 1); };
        if (g.alive && t < 5.8) for (const [p, s] of [[a, -1.7], [b, t < 4.2 ? 1.7 : 0.5]])   // the push comes from the front
           if (Math.hypot(g.P.box.x + s - p.P.box.x, g.P.box.z - 1 - p.P.box.z) > 0.4) near(p, s);
        for (const [at, x, y] of [[1, a, g], [2, b, g], [3, g, a], [4, a, g]]) { once(S, t, at, () => x.hit(y)); once(S, t, at + 0.5, () => g.go(0.5, 9.4)); }
        once(S, t, 5, () => { b.held = 'push'; }); once(S, t, 5.8, () => b.hit(g));
        once(S, t, 6.8, () => { a.goal = b.goal = null; a.look(0.5, -4); b.look(0.5, -4); a.keys.jump = b.keys.jump = true; });
      } },
    { tag: 'team-win', act: 3, beats: 4, hour: 16.6, action: 'Sunny_Fox and Lucky_Otter are the last team standing and jump for joy.', cues: [[0, 'finish'], [2, 'jump']],
      set(S) { S.late(0); S.away(2, 3); S.host.tick(); S.put(0, -0.8, 6.5, 0.4, 12); S.put(1, 1.8, 6.5, 0.6, 12); for (const i of [0, 1]) { S.actors[i].held = 'sword'; } S.cam(0.5, 2.9, 12.4, 0.5, 1.9, 4); },
      play(S, t) { S.actors[0].keys.jump = t < 3.2; S.actors[1].keys.jump = t > 0.4 && t < 3.4; } },
  ];

  // ---- one picture after the other ---------------------------------------------------
  const screen = document.createElement('canvas'), out = document.createElement('canvas');
  out.width = W; out.height = H;
  let renderer = null, stage = null, next = -1;
  function draw(nr, frame, count) {
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas: screen, antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    own(() => {
      // A scene starts at picture 0. Asked for another picture? Then play up to it.
      if (!stage || stage.nr !== nr || frame === 0 || frame < next) {
        if (stage) stage.dispose();
        stage = null; const S = new Stage(nr); SCENES[nr].set(S); S.live = true; S.look(); stage = S; next = 0;
        if (frame === 0) next = 1;
      }
      for (; next <= frame; next++) stage.step(next / count * SCENES[nr].beats);
      renderer.render(stage.scene, stage.camera);
    });
    const g = out.getContext('2d', { alpha: false });
    g.drawImage(screen, 0, 0, W, H);
    return out;
  }

  globalThis.IUArenaDemo = {
    bpm: BPM,
    music: 'Original instrumental: bright synth bells and a warm bass over a light electronic drum beat, 120 BPM. It opens with a hit, grows in the fights, goes quiet for the Beacon and ends on one clear chord.',
    scenes: SCENES.map(({ tag, act, beats, action, cues }) => ({ tag, act, beats, action, cues })),
    async draw(sceneIndex, frameIndex, frameCount) { return draw(sceneIndex, frameIndex, frameCount); },
  };
})();
