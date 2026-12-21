// =============================================================================
// lobbymap.js — builds the 3D LOBBY hub island (about 52 blocks wide):
// a stone-brick plaza ringed by grass and trees, a climbable center Beacon,
// five mode portals in a half circle (Duels, Normal and Doubles are open), two
// parkour courses (an easy one ending at a gold trophy and a harder Sky course
// ending at a teal trophy), a fountain, lamp posts that glow at night, and a
// border wall around the edge.
// =============================================================================
(function () {
  const B = BB.B;

  // Mode portals. `open` modes can be played; n = how many real players a match needs,
  // teams = how many islands (and Beacons) there are. So n / teams players share one island.
  BB.MODES = [
    { id: 'duels',   name: 'Duels',   tag: '1v1',     n: 2,  teams: 2, color: 0xff5a5a, css: '#ff8a8a', open: true },
    { id: 'normal',  name: 'Normal',  tag: '1v1v1v1', n: 4,  teams: 4, color: 0x5ab4ff, css: '#8acbff', open: true },
    { id: 'doubles', name: 'Doubles', tag: '2v2',     n: 4,  teams: 2, color: 0x5adf7a, css: '#8af0a0', open: true },
    { id: 'trios',   name: 'Trios',   tag: '3v3v3v3', n: 12, teams: 4, color: 0xffd24a, css: '#ffe07a', open: false },
    { id: 'squads',  name: 'Squads',  tag: '4v4v4v4', n: 16, teams: 4, color: 0xc08aff, css: '#d4b0ff', open: false },
  ];
  // Find a mode that can be played by its id (undefined if there is none).
  BB.openMode = (id) => BB.MODES.find(m => m.id === id && m.open);
  // The mode of a match (Normal if it does not say, for example in practice).
  BB.modeOf = (id) => BB.MODES.find(m => m.id === id) || BB.MODES[1];
  // How many players share one island, and which team a player is in: the
  // first two who queued are Blue, the next two are Green.
  BB.teamSize = (id) => { const m = BB.modeOf(id); return m.n / m.teams; };
  BB.teamOf = (id, slot) => Math.floor(slot / BB.teamSize(id));

  BB.buildLobby = function (world, scene, sky) {
    const rnd = BB.util.rng(41);
    const R = Math.floor(BB.CONFIG.LOBBY_ISLAND_WIDTH / 2);
    const taken = new Set();
    const mark = (x, z) => taken.add(x + ',' + z);
    const put = (x, y, z, id) => { world.set(x, y, z, id); if (y > 0) mark(x, z); };

    // The island itself: brick plaza in the middle, grass around it.
    const cols = BB.islandShape(rnd, R, { top: c => c.d < 19 ? B.BRICK : B.GRASS }, (x, y, z, id) => world.set(x, y, z, id));
    // A few ores in the rock underneath, just for looks (the lobby cannot be mined).
    for (const c of cols.values()) if (c.d > R - 3 && rnd() < 0.12) world.set(c.x, -3 - Math.floor(rnd() * 3), c.z, [B.CU, B.AG, B.AU, B.CR][Math.floor(rnd() * 4)]);

    // Center Beacon: a pillar base topped with Lumite, a floating core and a teal beam. You can climb it.
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) put(x, 1, z, B.PILLAR);
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) put(x, 2, z, B.LUM);
    put(0, 3, 0, B.LUM);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshBasicMaterial({ color: 0xbffff6 }));
    core.position.set(0.5, 5.4, 0.5); scene.add(core);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x4ff0dc, transparent: true, opacity: 0.35, depthWrite: false, fog: false });
    beamMat.userData.base = 1;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.6, 500, 0.6), beamMat); beam.position.set(0.5, 256, 0.5); scene.add(beam);
    sky.beams.push(beamMat);
    const cl = new THREE.PointLight(0x4ff0dc, 1.6, 26); cl.position.set(0.5, 6, 0.5); scene.add(cl);

    // Parkour course: colored steps up to a platform with a gold trophy.
    const steps = [[6, 8, 1], [8, 9, 2], [10, 11, 3], [11, 13, 4], [10, 15, 5]];
    steps.forEach((s, i) => { for (let y = 1; y <= s[2]; y++) put(s[0], y, s[1], B.PK0 + i); });
    for (let x = 9; x <= 11; x++) for (let z = 16; z <= 18; z++) for (let y = 1; y <= 5; y++) put(x, y, z, B.PK4);
    // A trophy cup standing at x, y, z. When someone claims it, it bursts into
    // sparkles, hides for a moment, then grows back so the next climber can
    // claim it too.
    const sparkGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const sparks = [];
    const trophies = [];
    // `area` = [x, z, radius]: standing inside it shows the course's hint.
    const makeTrophy = (x, y, z, color, glowColor, sparkColor, course, hint, area) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color, emissive: glowColor, emissiveIntensity: 0.6 });
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.45, 12), mat); cup.position.y = 0.55;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), mat); stem.position.y = 0.2;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.4), mat);
      g.add(cup, stem, foot); g.position.set(x, y + 0.05, z); scene.add(g);
      trophies.push({ x, y, z, course, hint, area, group: g, back: 0, sparkMat: new THREE.MeshBasicMaterial({ color: sparkColor }) });
    };
    makeTrophy(10.5, 6, 17.5, 0xffd23a, 0xaa8800, 0xffe27a, 'parkour course',
      'Climb the colored steps and touch the gold trophy to claim it', [10.5, 13.5, 7]);

    // Sky course (harder): single colored pillars that climb higher and
    // higher, with gaps to jump across, ending on a platform with a teal
    // trophy. Each entry is [x, z, height of the top block].
    // The jumps are: up one block over a 1-block gap, or across a 2-block gap
    // at the same height. You cannot skip ahead: every shortcut would need a
    // jump of 2 blocks up, which is higher than anyone can jump.
    const skyPath = [[-1, 12, 1], [-3, 12, 2], [-5, 12, 3], [-8, 12, 3], [-8, 14, 4], [-8, 17, 4],
                 [-6, 17, 5], [-4, 17, 6], [-1, 17, 6], [-1, 15, 7]];
    skyPath.forEach(([x, z, h], i) => { for (let y = 1; y <= h; y++) put(x, y, z, B.PK0 + (i % 5)); });
    for (let x = -5; x <= -3; x++) for (let z = 14; z <= 16; z++) for (let y = 1; y <= 8; y++) put(x, y, z, B.PK4);
    makeTrophy(-3.5, 9, 15.5, 0x5ff0e0, 0x0a8a80, 0x9ffff4, 'Sky course',
      'Sky course: jump from pillar to pillar and touch the teal trophy to claim it', [-4.5, 14.5, 5.5]);

    // Fountain: a brick ring with water and a splashing spout.
    const fx = -12, fz = 9;
    // The pool is 4 blocks deep, so you can swim and dive in it.
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
      world.set(fx + x, -3, fz + z, B.BRICK);   // pool floor
      if (Math.abs(x) === 2 || Math.abs(z) === 2) { put(fx + x, 1, fz + z, B.BRICK); for (let y = -2; y <= 0; y++) world.set(fx + x, y, fz + z, B.BRICK); }
      else if (x || z) { for (let y = -2; y <= 1; y++) world.set(fx + x, y, fz + z, B.WATER); mark(fx + x, fz + z); }
    }
    for (let y = -2; y <= 2; y++) put(fx, y, fz, B.BRICK);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 1.4, 10), new THREE.MeshLambertMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.65, emissive: 0x1a4a8a, emissiveIntensity: 0.4 }));
    spout.position.set(fx + 0.5, 3.7, fz + 0.5); scene.add(spout);

    // Lamp posts that glow at night.
    const lampAt = [[4, 4], [-4, 4], [15, 4], [-16, 3], [2, 13], [-8, -4], [8, -4]];
    for (const [x, z] of lampAt) {
      for (let y = 1; y <= 3; y++) put(x, y, z, B.LOG);
      put(x, 4, z, B.LANTERN);
      const l = new THREE.PointLight(0xffc46a, 1, 10); l.position.set(x + 0.5, 4.6, z + 0.5); l.userData.base = 1; scene.add(l); sky.lamps.push(l);
    }

    // Mode portals: stone arches in a half circle, each with a colored portal,
    // a floating label, a small spinning island model, and a glowing pad.
    const pads = [], minis = [];
    const box = new THREE.BoxGeometry(1, 1, 1), small = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0x8a86a8 });
    const mg = new THREE.MeshLambertMaterial({ color: 0x62a84e }), md = new THREE.MeshLambertMaterial({ color: 0x7a5a3a }), ms = new THREE.MeshLambertMaterial({ color: 0x544a70 });
    BB.MODES.forEach((m, i) => {
      const a = Math.PI + 0.35 + i * (Math.PI - 0.7) / 4;
      const cx = Math.cos(a) * 15, cz = Math.sin(a) * 15;
      const tx2 = -Math.sin(a), tz2 = Math.cos(a);
      // The two side pillars are real blocks (solid); the top beam and portal are decoration.
      const p1 = [Math.round(cx + tx2 * 2.2), Math.round(cz + tz2 * 2.2)], p2 = [Math.round(cx - tx2 * 2.2), Math.round(cz - tz2 * 2.2)];
      for (const p of [p1, p2]) for (let y = 1; y <= 5; y++) put(p[0], y, p[1], B.PILLAR);
      const g = new THREE.Group();
      g.position.set((p1[0] + p2[0]) / 2 + 0.5, 0, (p1[1] + p2[1]) / 2 + 0.5);
      g.rotation.y = Math.atan2(p2[0] - p1[0], p2[1] - p1[1]) + Math.PI / 2;
      scene.add(g);
      const span = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const top = new THREE.Mesh(new THREE.BoxGeometry(span + 1, 1, 1), pillarMat); top.position.y = 6.5; top.castShadow = true; g.add(top);
      const portal = new THREE.Mesh(new THREE.PlaneGeometry(span - 1, 5), new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: m.open ? 0.6 : 0.25, side: THREE.DoubleSide, depthWrite: false }));
      portal.position.y = 3.5; g.add(portal);
      const pl = new THREE.PointLight(m.color, m.open ? 1.4 : 0.5, 10); pl.position.set(0, 3, 1.5); g.add(pl);
      const lab = BB.makeLabel(m.name, '#ffffff', m.tag + ' · ' + m.n + ' players' + (m.open ? '' : ' · soon'));
      lab.position.set(0, 8.4, 0); g.add(lab);
      const mini = new THREE.Group(); mini.position.set(0, 11.6, 0); g.add(mini);
      [[3, mg, 0], [3, md, -1], [2, ms, -2], [1, ms, -3], [0, ms, -4]].forEach(r => {
        for (let x = -r[0]; x <= r[0]; x++) for (let z = -r[0]; z <= r[0]; z++) {
          if (Math.hypot(x, z) > r[0] + 0.4) continue;
          const b = new THREE.Mesh(small, r[1]); b.position.set(x * 0.5, r[2] * 0.5, z * 0.5); mini.add(b);
        }
      });
      const mb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6, 0.2), new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: 0.6 })); mb.position.set(0.8, 3.3, 0.5); mini.add(mb);
      minis.push({ mini, ph: i * 1.3 });
      // The pad in front of the portal: step on it to join the queue.
      const px = Math.cos(a) * 11.5, pz = Math.sin(a) * 11.5;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 2.4), new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: m.open ? 0.75 : 0.3 }));
      pad.position.set(px, 1.07, pz); pad.lookAt(0, 1.07, 0); scene.add(pad);
      pads.push({ mode: m, mesh: pad, x: px, z: pz });
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) mark(Math.round(px) + dx, Math.round(pz) + dz);
    });

    // Trees around the edge (skipping anything already built).
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + 0.2, rr = 21.5 + rnd() * 1.5, x = Math.round(Math.cos(a) * rr), z = Math.round(Math.sin(a) * rr);
      let ok = cols.has(x + ',' + z);
      for (let dx = -2; dx <= 2 && ok; dx++) for (let dz = -2; dz <= 2; dz++) if (taken.has((x + dx) + ',' + (z + dz))) { ok = false; break; }
      if (!ok) continue;
      const h = 4 + (i % 2), b = 1;
      for (let y = b; y < b + h; y++) put(x, y, z, B.LOG);
      const t = b + h - 1;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        if (dx || dz) put(x + dx, t, z + dz, B.LEAVES);
        if (Math.abs(dx) < 2 && Math.abs(dz) < 2) put(x + dx, t + 1, z + dz, B.LEAVES);
      }
      put(x, t + 2, z, B.LEAVES);
    }

    // Border wall around the edge of the island, so nobody walks off into the
    // void: stone bricks with a glass rail on top, and a glowing lantern post
    // every so often. An invisible barrier above it stops jumping over.
    const edge = [];
    for (const c of cols.values()) {
      const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !cols.has((c.x + dx) + ',' + (c.z + dz)));
      if (out) edge.push(c);
    }
    const POSTS = 28;                      // how many lantern posts around the ring
    const postAt = new Set();
    for (let i = 0; i < POSTS; i++) {
      const want = i / POSTS * Math.PI * 2 - Math.PI;
      let best = null, bd = 9;
      for (const c of edge) {
        let d = Math.abs(Math.atan2(c.z, c.x) - want); if (d > Math.PI) d = Math.PI * 2 - d;
        if (d < bd) { bd = d; best = c; }
      }
      if (best) postAt.add(best.x + ',' + best.z);
    }
    const fill = (x, y, z, id) => { if (world.get(x, y, z) === B.AIR) world.set(x, y, z, id); };
    for (const c of edge) {
      const post = postAt.has(c.x + ',' + c.z);
      fill(c.x, 1, c.z, post ? B.PILLAR : B.BRICK);
      fill(c.x, 2, c.z, post ? B.PILLAR : B.GLASS);
      if (post) fill(c.x, 3, c.z, B.LANTERN);
      for (let y = post ? 4 : 3; y <= 14; y++) fill(c.x, y, c.z, B.BARRIER);
    }

    return {
      spawn: [0.5, 1, 8.5],
      pads,
      // Where the trophies stand, so the lobby can tell when you touch one.
      trophies,
      // Pop a trophy: sparkles fly out and it comes back after `ms`.
      claimTrophy(T, ms) {
        for (let i = 0; i < 40; i++) {
          const m = new THREE.Mesh(sparkGeo, T.sparkMat);
          m.position.set(T.x, T.y + 0.6, T.z);
          const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 3;
          m.userData.v = new THREE.Vector3(Math.cos(a) * sp, 3 + Math.random() * 4, Math.sin(a) * sp);
          m.userData.life = 1.2 + Math.random() * 0.6;
          scene.add(m); sparks.push(m);
        }
        T.group.visible = false; T.back = performance.now() + (ms || 4000);
      },
      update(dt, now) {
        // Sparkles fall and fade away.
        for (let i = sparks.length - 1; i >= 0; i--) {
          const m = sparks[i], v = m.userData.v;
          v.y -= 9 * dt; m.position.addScaledVector(v, dt); m.rotation.x += dt * 6;
          m.userData.life -= dt;
          if (m.userData.life <= 0) { scene.remove(m); sparks.splice(i, 1); }
        }
        // A hidden trophy grows back.
        for (const T of trophies) {
          const g = T.group;
          if (!g.visible && now >= T.back) { g.visible = true; g.scale.setScalar(0.01); }
          if (g.visible && g.scale.x < 1) g.scale.setScalar(Math.min(1, g.scale.x + dt * 2));
          g.rotation.y += dt * 1.5;
        }
        for (const o of minis) { o.mini.rotation.y += dt * 0.6; o.mini.position.y = 11.6 + Math.sin(now / 700 + o.ph) * 0.4; }
        core.rotation.y += dt; core.position.y = 5.4 + Math.sin(now / 500) * 0.12;
        spout.scale.y = 1 + Math.sin(now / 180) * 0.12;
      },
    };
  };
})();
