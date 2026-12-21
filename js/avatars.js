// =============================================================================
// avatars.js — what players look like: a blocky body or a round body, the
// player's own color, a glowing outline in their TEAM color, a name tag, and
// the item in their hand. Also the Beacon tower visuals (core + sky beam).
// =============================================================================
(function () {
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));

  // A floating name tag drawn on a little canvas.
  BB.makeLabel = function (text, color, sub) {
    const c = document.createElement('canvas'); c.width = 512; c.height = sub ? 160 : 96;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(10,8,25,0.72)';
    const w = Math.min(500, 60 + text.length * 30);
    g.fillRect((512 - w) / 2, 8, w, sub ? 144 : 80);
    g.textAlign = 'center'; g.fillStyle = color || '#ffffff';
    g.font = 'bold 52px "Red Hat Display", system-ui, sans-serif';
    g.fillText(text, 256, 66, 484);   // long names are squeezed to fit
    if (sub) { g.fillStyle = '#c8c6ee'; g.font = '38px "Red Hat Text", system-ui, sans-serif'; g.fillText(sub, 256, 128); }
    const tex = new THREE.CanvasTexture(c);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: false }));
    s.scale.set(sub ? 6 : 3.2, sub ? 1.9 : 0.6, 1);
    return s;
  };

  // Build a character. opts: { body: 'blocky' | 'round', color: '#hex', team: 0xRRGGBB, name }
  BB.makeAvatar = function (opts) {
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    const skin = lam(0xf0c9a0), shirt = lam(new THREE.Color(opts.color || '#3a7bd5'));
    const outline = new THREE.MeshBasicMaterial({ color: opts.team || 0xffffff, side: THREE.BackSide });
    const parts = {};
    const add = (geo, mat, x, y, z, glow) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; body.add(m);
      if (glow) { const o = new THREE.Mesh(geo, outline); o.scale.setScalar(1.12); m.add(o); }
      return m;
    };
    if (opts.body === 'round') {
      const torso = add(new THREE.SphereGeometry(0.4, 14, 12), shirt, 0, 0.85, 0, true); torso.scale.y = 1.4;
      parts.head = add(new THREE.SphereGeometry(0.3, 14, 12), skin, 0, 1.62, 0, true);
      parts.armR = add(new THREE.SphereGeometry(0.13, 8, 8), shirt, 0.42, 0.95, 0);
      parts.armL = add(new THREE.SphereGeometry(0.13, 8, 8), shirt, -0.42, 0.95, 0);
      parts.legL = add(new THREE.SphereGeometry(0.15, 8, 8), lam(0x2a3f6b), -0.18, 0.15, 0);
      parts.legR = add(new THREE.SphereGeometry(0.15, 8, 8), lam(0x2a3f6b), 0.18, 0.15, 0);
    } else {
      parts.legL = add(new THREE.BoxGeometry(0.24, 0.75, 0.3), lam(0x2a3f6b), -0.13, 0.38, 0, true);
      parts.legR = add(new THREE.BoxGeometry(0.24, 0.75, 0.3), lam(0x2a3f6b), 0.13, 0.38, 0, true);
      add(new THREE.BoxGeometry(0.62, 0.7, 0.36), shirt, 0, 1.1, 0, true);
      parts.head = add(new THREE.BoxGeometry(0.5, 0.5, 0.5), skin, 0, 1.7, 0, true);
      add(new THREE.BoxGeometry(0.08, 0.08, 0.02), lam(0x111111), -0.1, 1.75, 0.26);
      add(new THREE.BoxGeometry(0.08, 0.08, 0.02), lam(0x111111), 0.1, 1.75, 0.26);
      parts.armR = add(new THREE.BoxGeometry(0.18, 0.62, 0.22), shirt, 0.41, 1.12, 0, true);
      parts.armL = add(new THREE.BoxGeometry(0.18, 0.62, 0.22), shirt, -0.41, 1.12, 0, true);
    }
    // Pivot arms at the shoulder so they can swing.
    for (const a of [parts.armR, parts.armL]) a.geometry.translate(0, -0.25, 0), a.position.y += 0.25;
    for (const l of [parts.legL, parts.legR]) l.geometry.translate(0, -0.3, 0), l.position.y += 0.3;
    // Everything above the legs goes in its own group ("upper"), so a crouch
    // can lower the top half straight down while the legs get shorter.
    const upper = new THREE.Group(); body.add(upper);
    for (const m of body.children.slice()) if (m !== upper && m !== parts.legL && m !== parts.legR) upper.add(m);
    parts.upper = upper;
    // How far it is from the hips down to the feet (used by the crouch).
    parts.legLen = parts.legL.position.y;
    // Item in the right hand.
    const held = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.5), lam(0x999999));
    held.position.set(0, -0.5, 0.2); held.visible = false; parts.armR.add(held);
    parts.held = held;
    // Armor tint ring around the chest.
    const armor = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 20), lam(0x9a98ac, { emissive: 0x000000 }));
    armor.rotation.x = Math.PI / 2; armor.position.y = 1.05; armor.visible = false; parts.upper.add(armor);
    parts.armor = armor;
    // Name tag.
    if (opts.name) { const lab = BB.makeLabel(opts.name, opts.teamCss || '#ffffff'); lab.position.y = 2.35; root.add(lab); parts.label = lab; }
    root.userData = { parts, body, swing: 0, walk: 0 };
    return root;
  };

  // Free the graphics memory of a character that is not needed anymore.
  BB.disposeAvatar = function (av) {
    av.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  };

  const HELD = {
    sword: { c: 0xd8e0f0, s: [0.08, 0.08, 0.8] }, pickaxe: { c: 0x8a6a3a, s: [0.5, 0.1, 0.1] }, push: { c: 0x4ff0dc, s: [0.3, 0.3, 0.3] }, tea: { c: 0xe8762e, s: [0.2, 0.22, 0.2] },
    block: { c: 0xe8e4f4, s: [0.28, 0.28, 0.28] }, cu: { c: 0xff8a3a, s: [0.22, 0.22, 0.22] }, ag: { c: 0xe6ecf4, s: [0.22, 0.22, 0.22] },
    au: { c: 0xffd23a, s: [0.22, 0.22, 0.22] }, cr: { c: 0xc08aff, s: [0.22, 0.22, 0.22] }, lum: { c: 0x4ff0dc, s: [0.22, 0.22, 0.22] },
  };

  // Animate a character. state: { moving, swinging, held, armor, gliding, crouching, swimming, sprinting }
  BB.animateAvatar = function (av, dt, state) {
    const u = av.userData, p = u.parts;
    // Legs and arms swing faster and wider when sprinting.
    u.walk += dt * (state.swimming ? 6 : state.moving ? (state.crouching ? 6 : state.sprinting ? 14 : 10) : 0);
    const sw = state.moving ? Math.sin(u.walk) * (state.crouching ? 0.45 : state.sprinting ? 0.95 : 0.7) : 0;
    // Crouch: bend at the middle and sink straight down, no leaning forward
    // (eased in and out). The top half drops, and the legs get shorter by the
    // same amount, so the feet stay on the ground.
    u.crouch = (u.crouch || 0) + ((state.crouching ? 1 : 0) - (u.crouch || 0)) * Math.min(1, dt * 12);
    const drop = 0.45 * p.legLen * u.crouch;
    p.upper.position.y = -drop;
    p.legL.position.y = p.legR.position.y = p.legLen - drop;
    p.legL.scale.y = p.legR.scale.y = (p.legLen - drop) / p.legLen;
    if (state.swimming) {
      // Swimming: legs kick fast, arms sweep in big strokes.
      const k = Math.sin(u.walk * 2) * 0.5;
      p.legL.rotation.x = k; p.legR.rotation.x = -k;
      p.armL.rotation.x = -1.6 + Math.sin(u.walk) * 1.1;
    } else {
      p.legL.rotation.x = sw; p.legR.rotation.x = -sw;
      p.armL.rotation.x = -sw * 0.8;
    }
    if (state.swinging) u.swing = 1;
    u.swing = Math.max(0, u.swing - dt * 4);
    p.armR.rotation.x = u.swing > 0 ? -Math.sin(u.swing * Math.PI) * 1.8 - 0.3 : state.swimming ? -1.6 - Math.sin(u.walk) * 1.1 : sw * 0.8;
    if (state.gliding) { p.armL.rotation.z = 1.3; p.armR.rotation.z = -1.3; } else { p.armL.rotation.z = 0; p.armR.rotation.z = 0; }
    const h = HELD[state.held];
    if (h) { p.held.visible = true; p.held.material.color.setHex(h.c); p.held.scale.set(h.s[0] / 0.12, h.s[1] / 0.12, h.s[2] / 0.5); }
    else p.held.visible = false;
    const tier = state.armor || 0;
    p.armor.visible = tier > 0;
    if (tier > 0) { const col = new THREE.Color(BB.CONFIG.ARMOR[tier].color); p.armor.material.color.copy(col); p.armor.material.emissive.copy(col).multiplyScalar(0.35); }
  };

  // ---------------------------------------------------------------------------
  // BEACON visuals: a glowing core, a colored beam into the sky, a point light
  // and a shield bubble. The 3x3 base is made of normal blocks.
  // ---------------------------------------------------------------------------
  BB.BeaconView = class {
    constructor(scene, sky, cell, color) {
      this.color = new THREE.Color(color);
      const g = this.group = new THREE.Group();
      g.position.set(cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5);
      scene.add(g);
      this.coreMat = new THREE.MeshBasicMaterial({ color });
      this.core = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), this.coreMat);
      g.add(this.core);
      this.beamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false, fog: false });
      this.beamMat.userData.base = 1;
      this.beam = new THREE.Mesh(new THREE.BoxGeometry(0.6, 500, 0.6), this.beamMat);
      this.beam.position.y = 250.5;
      g.add(this.beam);
      sky.beams.push(this.beamMat);
      this.light = new THREE.PointLight(color, 1.2, 16);
      this.light.position.y = 1;
      g.add(this.light);
      this.shield = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.18, depthWrite: false }));
      this.shield.visible = false;
      g.add(this.shield);
      this.hp = 1; this.broken = false; this.t = Math.random() * 10;
      this.orbs = [];
    }
    // One small colored light circles the Beacon for every upgrade it has.
    setUpgrades(up) {
      for (const o of this.orbs) { this.group.remove(o); o.geometry.dispose(); o.material.dispose(); }
      this.orbs = Object.keys(BB.CONFIG.UPGRADES).filter(k => up[k]).map(k => {
        const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: BB.CONFIG.UPGRADES[k].color }));
        o.visible = !this.broken; this.group.add(o); return o;
      });
    }
    set(hpFrac, shield, broken) {
      this.hp = hpFrac; this.broken = broken;
      this.shield.visible = shield > 0 && !broken;
      if (broken) { this.coreMat.color.setHex(0x2a2838); this.beam.visible = false; this.light.intensity = 0; for (const o of this.orbs) o.visible = false; }
    }
    update(dt) {
      this.t += dt;
      if (this.broken) return;
      this.core.rotation.y += dt * 0.8;
      this.core.position.y = Math.sin(this.t * 2) * 0.08;
      this.orbs.forEach((o, i) => { const a = this.t * 1.4 + i * Math.PI * 2 / this.orbs.length; o.position.set(Math.cos(a) * 1.5, 0.9 + Math.sin(this.t * 2 + i) * 0.15, Math.sin(a) * 1.5); o.rotation.y = a; });
      // A damaged Beacon flickers.
      const flick = this.hp < 0.5 ? (Math.sin(this.t * 23) > (this.hp * 2 - 0.6) ? 0.35 : 1) : 1;
      this.beamMat.userData.base = flick;
      this.light.intensity = 1.2 * flick;
      this.shield.rotation.y += dt * 0.5;
    }
  };

  // ---------------------------------------------------------------------------
  // THE EDGE of the crumbling map: a see-through violet wall, and pieces of
  // ground that fall into the void when the map crumbles.
  // ---------------------------------------------------------------------------
  const PIECES = 140;
  // One small step of a flying Gust orb: gravity pulls it down. The host and every screen use
  // the same rule, so everybody sees it fly the same way. Changes v, returns the new place.
  BB.gustStep = function (p, v, dt) { v[1] -= BB.CONFIG.GUST.GRAVITY * dt; return p.map((c, i) => c + v[i] * dt); };

  // The Gust orbs you see: a pale blue ball with a spinning ring, and a growing ring of wind when it bursts.
  BB.GustView = class {
    constructor(scene, world) {
      this.scene = scene; this.world = world; this.fly = new Map(); this.rings = [];
      this.ball = new THREE.IcosahedronGeometry(0.17, 1); this.ring = new THREE.TorusGeometry(0.28, 0.035, 6, 20); this.wind = new THREE.TorusGeometry(1, 0.07, 6, 32);
      this.mat = new THREE.MeshBasicMaterial({ color: 0xd8f4ff }); this.matRing = new THREE.MeshBasicMaterial({ color: 0x7fd0ff });
    }
    start(nr, p, v) {
      const g = new THREE.Group(); g.add(new THREE.Mesh(this.ball, this.mat), new THREE.Mesh(this.ring, this.matRing));
      g.position.set(...p); this.scene.add(g); this.fly.set(nr, { g, p, v, t: 0, rest: 0 });
    }
    end(nr, x, y, z) {
      const o = this.fly.get(nr); if (o) { this.scene.remove(o.g); this.fly.delete(nr); }
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(this.wind, new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, depthWrite: false }));
        m.position.set(x, y, z); m.rotation.set(Math.PI / 2 + (i - 1) * 0.5, (i - 1) * 0.5, 0); m.scale.setScalar(0.01); this.scene.add(m); this.rings.push({ m, t: -i * 0.05 });
      }
    }
    update(dt) {
      for (const [nr, o] of this.fly) {
        o.t += dt;
        for (o.rest += dt; o.rest >= 0.02; o.rest -= 0.02) { const n = BB.gustStep(o.p, o.v, 0.02); if (!this.world.solid(...n.map(Math.floor))) o.p = n; }   // waits at a wall for the host
        o.g.position.set(...o.p); o.g.children[1].rotation.set(o.t * 9, o.t * 7, 0);
        if (o.t > BB.CONFIG.GUST.LIFE_S + 1) { this.scene.remove(o.g); this.fly.delete(nr); }
      }
      this.rings = this.rings.filter(r => {
        r.t += dt; const k = Math.max(0, r.t / 0.35);
        r.m.scale.setScalar(0.01 + BB.CONFIG.GUST.RADIUS * Math.sqrt(Math.min(1, k))); r.m.material.opacity = Math.max(0, 0.85 * (1 - k));
        if (k < 1) return true;
        this.scene.remove(r.m); r.m.material.dispose(); return false;
      });
    }
    dispose() { for (const g of [this.ball, this.ring, this.wind, this.mat, this.matRing]) g.dispose(); }
  };

  // Small pieces that fly off a block when it breaks. One mesh draws all of them.
  const BITS = 160;
  BB.Bits = class {
    constructor(scene, world) {
      this.world = world; this.list = []; this.m = new THREE.Matrix4(); this.s = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3();
      this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshLambertMaterial({ emissive: 0x1a1a1a }), BITS);
      this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));   // makes room for one color per piece
      this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
      this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;   // some people get dizzy from moving things
    }
    // n pieces of block id fly out of the cell x, y, z.
    burst(x, y, z, id, n) {
      const colors = this.calm ? null : BB.tileColors(id);
      if (!colors) return;
      const r = () => Math.random() - 0.5;
      for (let i = 0; i < n; i++) this.list.push({ x: x + 0.5 + r() * 0.8, y: y + 0.5 + r() * 0.8, z: z + 0.5 + r() * 0.8, vx: r() * 4, vy: 1.5 + Math.random() * 2.5, vz: r() * 4, t: 0, end: 0.5 + Math.random() * 0.4, c: colors[Math.floor(Math.random() * colors.length)] });
      if (this.list.length > BITS) this.list.splice(0, this.list.length - BITS);
    }
    update(dt) {
      this.mesh.visible = this.list.length > 0;
      if (!this.list.length) return;
      const solid = (x, y, z) => { const b = BB.BLOCKS[this.world.get(Math.floor(x), Math.floor(y), Math.floor(z))]; return b && b.solid; };
      this.list = this.list.filter(p => {
        p.t += dt; p.vy -= 16 * dt;
        if (solid(p.x, p.y + p.vy * dt - 0.06, p.z)) { p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; } else p.y += p.vy * dt;   // lies on the ground
        if (!solid(p.x + p.vx * dt, p.y, p.z + p.vz * dt)) { p.x += p.vx * dt; p.z += p.vz * dt; }
        return p.t < p.end;
      });
      this.mesh.count = this.list.length;
      this.list.forEach((p, i) => {
        this.m.compose(this.v.set(p.x, p.y, p.z), this.q, this.s.setScalar(Math.min(1, (p.end - p.t) * 4)));   // gets smaller at the end
        this.mesh.setMatrixAt(i, this.m); this.mesh.setColorAt(i, p.c);
      });
      this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
    }
  };

  BB.EdgeView = class {
    constructor(scene) {
      this.wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 60, 72, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xa06bff, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, fog: false }));
      this.wall.position.set(0.5, 4, 0.5); this.wall.visible = false; scene.add(this.wall);
      this.pieces = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshLambertMaterial({ color: 0x6b5f8c }), PIECES);
      this.pieces.frustumCulled = false; this.pieces.visible = false; scene.add(this.pieces);
      this.list = []; this.m = new THREE.Matrix4(); this.r = 0;
    }
    // Some of the removed blocks tumble down.
    fall(gone) {
      const top = gone.filter(g => g[1] > -4), n = Math.min(PIECES, top.length);
      this.list = [];
      for (let i = 0; i < n; i++) { const g = top[Math.floor(i * top.length / n)]; this.list.push({ x: g[0] + 0.5, y: g[1] + 0.5, z: g[2] + 0.5, v: -Math.random() * 3, t: 0 }); }
    }
    update(dt, edge) {
      this.wall.visible = edge < Infinity && edge >= 0;
      if (this.wall.visible) {
        const want = edge + 0.5;
        this.r = this.r ? this.r + (want - this.r) * Math.min(1, dt * 3) : want;   // it glides, it does not jump
        this.wall.scale.set(this.r, 1, this.r);
      }
      this.pieces.visible = this.list.length > 0;
      if (!this.list.length) return;
      this.list = this.list.filter(p => { p.v -= 18 * dt; p.y += p.v * dt; p.t += dt; return p.t < 2.2; });
      this.pieces.count = this.list.length;
      this.list.forEach((p, i) => { this.m.makeRotationX(p.t * 3 + i); this.m.setPosition(p.x, p.y, p.z); this.pieces.setMatrixAt(i, this.m); });
      this.pieces.instanceMatrix.needsUpdate = true;
    }
  };
})();
