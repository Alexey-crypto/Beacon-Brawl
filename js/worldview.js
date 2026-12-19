// =============================================================================
// worldview.js — turns the block data into 3D meshes you can see.
//
// For each chunk we build one mesh. We only draw block faces that touch air
// (or glass, water...). Faces hidden between two solid blocks are skipped,
// which is called "face culling" and keeps the game fast even though every
// block inside an island exists.
//
// Two things make blocks look more real:
//  - "Ambient occlusion": corners where blocks meet get a soft shadow, like
//    in real life where less light reaches into nooks.
//  - Textures repeat seamlessly, so the ground reads as one surface.
//
// Water is drawn as its own mesh: its surface sits a little lower than a full
// block, gently rises and falls in waves, and its picture slowly flows.
//
// BLOCK LIGHT: lanterns (and Lumite) light up the blocks around them. The
// light spreads out through open air one block at a time, getting weaker with
// every step, and stops at walls, so it never shines through a solid wall.
// We work this out when a chunk is built and store it on each corner, so any
// number of lanterns costs nothing while the game runs. It shows most at night.
// =============================================================================
(function () {
  // The 6 faces of a cube: which neighbour to check, the face normal,
  // and the 4 corners in counter-clockwise order (as seen from outside).
  const FACES = [
    { d: [1, 0, 0],  tile: 'side',   shade: 0.80, c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
    { d: [-1, 0, 0], tile: 'side',   shade: 0.80, c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
    { d: [0, 1, 0],  tile: 'top',    shade: 1.00, c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
    { d: [0, -1, 0], tile: 'bottom', shade: 0.55, c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
    { d: [0, 0, 1],  tile: 'side',   shade: 0.90, c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
    { d: [0, 0, -1], tile: 'side',   shade: 0.90, c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
  ];
  const QUAD_UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  // For each face corner: the two directions along the face that point away
  // from the face's middle. We look at the blocks there for the soft shadow.
  for (const f of FACES) {
    const n = f.d.findIndex(v => v !== 0), t = [0, 1, 2].filter(a => a !== n);
    f.ao = f.c.map(c => t.map(a => { const e = [0, 0, 0]; e[a] = c[a] ? 1 : -1; return e; }));
  }
  // How bright a corner is with 0, 1, 2 or 3 blocks pressing around it.
  const AO_LIGHT = [1.0, 0.84, 0.72, 0.6];

  // ---- block light ----
  const LMAX = 13;                                   // the furthest any light reaches
  const LIGHT_COLOR = { warm: [1.0, 0.7, 0.4], teal: [0.3, 0.95, 0.88], violet: [0.72, 0.42, 1.0] };
  // Light level (0..LMAX) to brightness: drops off gently, like real light.
  const BRIGHT = []; for (let l = 0; l <= LMAX; l++) BRIGHT.push(l ? Math.pow(0.8, LMAX - l) : 0);
  // How strong block light is right now (the sky turns it up at night).
  BB._blockLight = BB._blockLight || { value: 0.3 };
  // Add block light to a material: the light color is added on top of the
  // block's own picture, so a lit wall shows its real colors in the dark.
  function addBlockLight(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uBlockLight = BB._blockLight;
      sh.vertexShader = 'attribute vec3 blight;\nvarying vec3 vBlight;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlight = blight;');
      sh.fragmentShader = 'uniform float uBlockLight;\nvarying vec3 vBlight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vBlight * uBlockLight;');
    };
    return mat;
  }
  // Does this block stop light? (Solid, non-see-through cubes do.)
  const blocksLight = (id) => { const d = BB.BLOCKS[id]; return !!(d && d.see && d.shape === 'cube' && !d.transparent); };

  // Ready-made shapes for the rounded blocks, capsules, ramps and half blocks.
  // Each is a list of triangles with positions inside a 0..1 cell.
  let SHAPES = null;
  function buildShapes() {
    const toArrays = (geo) => {
      geo = geo.index ? geo.toNonIndexed() : geo;
      geo.computeVertexNormals();
      return { pos: Array.from(geo.attributes.position.array), nor: Array.from(geo.attributes.normal.array), uv: Array.from(geo.attributes.uv.array) };
    };
    // "Rounded box" trick: push each point of a finely cut box toward a
    // smaller inner box, then out again by a radius. Corners become round.
    const rounded = (ext, r) => {
      const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = [p.getX(i), p.getY(i), p.getZ(i)];
        const inner = v.map((c, k) => Math.max(-ext[k], Math.min(ext[k], c)));
        const off = v.map((c, k) => c - inner[k]);
        const len = Math.hypot(off[0], off[1], off[2]) || 1;
        p.setXYZ(i, inner[0] + off[0] / len * r + 0.5, inner[1] + off[1] / len * r + 0.5, inner[2] + off[2] / len * r + 0.5);
      }
      return toArrays(g);
    };
    const half = new THREE.BoxGeometry(1, 0.5, 1); half.translate(0.5, 0.25, 0.5);
    // A wedge that rises toward +z. Other ramp directions are this, turned.
    const w = new THREE.BufferGeometry();
    const P = (a, b, c) => [a, b, c];
    const tris = [
      // slope
      [P(0, 0, 0), P(1, 1, 1), P(1, 0, 0)], [P(0, 0, 0), P(0, 1, 1), P(1, 1, 1)],
      // back wall (z = 1)
      [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1)], [P(0, 0, 1), P(1, 1, 1), P(0, 1, 1)],
      // bottom
      [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1)], [P(0, 0, 0), P(1, 0, 1), P(0, 0, 1)],
      // sides
      [P(1, 0, 0), P(1, 1, 1), P(1, 0, 1)], [P(0, 0, 0), P(0, 0, 1), P(0, 1, 1)],
    ];
    const pos = [], uv = [];
    tris.forEach((t, ti) => t.forEach(v => {
      pos.push(v[0], v[1], v[2]);
      // simple planar UVs: sides use (z, y), others use (x, z) or (x, y)
      if (ti >= 6) uv.push(v[2], v[1]); else if (ti >= 4) uv.push(v[0], v[2]); else if (ti >= 2) uv.push(v[0], v[1]); else uv.push(v[0], v[2]);
    }));
    w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    SHAPES = {
      round: rounded([0.3, 0.3, 0.3], 0.2),
      capsule: rounded([0.02, 0.12, 0.02], 0.38),
      half: toArrays(half),
      ramp: toArrays(w),
    };
  }

  BB.WorldView = class {
    constructor(world, scene) {
      if (!SHAPES) buildShapes();
      if (!BB._atlas) BB._atlas = BB.makeAtlasTextures();
      this.world = world;
      this.scene = scene;
      this.group = new THREE.Group();
      scene.add(this.group);
      this.meshes = new Map();   // chunk key -> { solid, clear }
      this.dirty = new Set();
      // Normal blocks: the atlas gives color; the glow atlas makes ores and lights shine at night.
      this.matSolid = addBlockLight(new THREE.MeshLambertMaterial({ map: BB._atlas.map, emissiveMap: BB._atlas.glow, emissive: 0xffffff, vertexColors: true }));
      this.matClear = addBlockLight(new THREE.MeshLambertMaterial({ map: BB._atlas.map, emissiveMap: BB._atlas.glow, emissive: 0xffffff, vertexColors: true, transparent: true, depthWrite: false }));
      // Every block that gives off light, so we know where light comes from.
      this.lights = new Map();   // "x,y,z" -> { x, y, z, reach, color }
      for (const [k, data] of world.chunks) {
        const [cx, cy, cz] = k.split(',').map(Number);
        for (let i = 0; i < 4096; i++) if (data[i] && BB.BLOCKS[data[i]].light) this.noteLight(cx * 16 + (i & 15), cy * 16 + (i >> 8), cz * 16 + ((i >> 4) & 15), data[i]);
      }
      // Water: a flowing picture, and waves made on the graphics card. The
      // "wave" number on each corner says if that corner is on the surface
      // (1) and may bob up and down, or deeper down (0) and stays put.
      if (!BB._water) {
        const time = { value: 0 }, tex = BB.makeWaterTexture();
        const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: 0x0a2a5a });
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.uTime = time;
          sh.vertexShader = 'uniform float uTime;\nattribute float wave;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n' +
            'if (wave > 0.5) transformed.y += -0.13 + sin(uTime * 1.8 + position.x * 0.9 + position.z * 0.6) * 0.05 + sin(uTime * 2.7 - position.x * 0.5 + position.z * 1.1) * 0.03;');
        };
        BB._water = { mat, tex, time };
      }
      this.matWater = BB._water.mat;
      world.onChange = (x, y, z) => { this.markAround(x, y, z); this.lightChanged(x, y, z); };
      for (const k of world.chunks.keys()) this.dirty.add(k);
      this.update(Infinity);
    }

    // A changed block can reveal faces in the neighbouring chunk too.
    markAround(x, y, z) {
      const add = (a, b, c) => this.dirty.add(BB.World.chunkKey(a >> 4, b >> 4, c >> 4));
      add(x, y, z);
      // The corners count too: the soft corner shadows look at blocks diagonally.
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) add(x + a, y + b, z + c);
    }

    // Remember (or forget) a light-giving block at x, y, z.
    noteLight(x, y, z, id) {
      const k = x + ',' + y + ',' + z, L = BB.BLOCKS[id] && BB.BLOCKS[id].light;
      if (L) this.lights.set(k, { x, y, z, reach: L[0], color: L[1] }); else this.lights.delete(k);
    }

    // A block changed: if it is near a light, the light around it may now
    // spread differently (a wall was placed or mined), so rebuild those chunks.
    lightChanged(x, y, z) {
      this.noteLight(x, y, z, this.world.get(x, y, z));
      let near = false;
      for (const l of this.lights.values()) if (Math.abs(l.x - x) + Math.abs(l.y - y) + Math.abs(l.z - z) <= LMAX * 2) { near = true; break; }
      if (!near) return;
      for (let a = (x - LMAX) >> 4; a <= (x + LMAX) >> 4; a++) for (let b = (y - LMAX) >> 4; b <= (y + LMAX) >> 4; b++) for (let c = (z - LMAX) >> 4; c <= (z + LMAX) >> 4; c++) {
        const k = BB.World.chunkKey(a, b, c);
        if (this.world.chunks.has(k)) this.dirty.add(k);
      }
    }

    // Work out the light around one chunk. Returns a function that tells the
    // light (r, g, b) at any cell near the chunk, or null if no light is near.
    lightField(cx, cy, cz) {
      const N = 16 + 2 * LMAX, ox = cx * 16 - LMAX, oy = cy * 16 - LMAX, oz = cz * 16 - LMAX;
      const mine = [];
      for (const l of this.lights.values()) {
        const dx = l.x - ox, dy = l.y - oy, dz = l.z - oz;
        if (dx >= 0 && dy >= 0 && dz >= 0 && dx < N && dy < N && dz < N) mine.push(l);
      }
      if (!mine.length) return null;
      const W = this.world, idx = (x, y, z) => ((y - oy) * N + (z - oz)) * N + (x - ox);
      const solidCache = new Int8Array(N * N * N).fill(-1);
      const stops = (x, y, z, i) => { if (solidCache[i] < 0) solidCache[i] = blocksLight(W.get(x, y, z)) ? 1 : 0; return solidCache[i] === 1; };
      // Spread each color of light out from its sources, one step at a time.
      const spread = (color) => {
        const lv = new Uint8Array(N * N * N), q = [];
        for (const l of mine) if (l.color === color) { const i = idx(l.x, l.y, l.z); if (lv[i] < l.reach) { lv[i] = l.reach; q.push(l.x, l.y, l.z); } }
        if (!q.length) return null;
        for (let h = 0; h < q.length; h += 3) {
          const x = q[h], y = q[h + 1], z = q[h + 2], next = lv[idx(x, y, z)] - 1;
          if (next <= 0) continue;
          for (const f of FACES) {
            const nx = x + f.d[0], ny = y + f.d[1], nz = z + f.d[2];
            if (nx < ox || ny < oy || nz < oz || nx >= ox + N || ny >= oy + N || nz >= oz + N) continue;
            const i = idx(nx, ny, nz);
            if (lv[i] >= next || stops(nx, ny, nz, i)) continue;
            lv[i] = next; q.push(nx, ny, nz);
          }
        }
        return lv;
      };
      // One spread per light color that is nearby (warm, teal, violet).
      const fields = [];
      for (const color in LIGHT_COLOR) { const lv = spread(color); if (lv) fields.push([lv, LIGHT_COLOR[color]]); }
      if (!fields.length) return null;
      return (x, y, z) => {
        if (x < ox || y < oy || z < oz || x >= ox + N || y >= oy + N || z >= oz + N) return null;
        const i = idx(x, y, z);
        if (stops(x, y, z, i)) return null;   // inside a wall: does not count
        let r = 0, g = 0, b = 0;
        for (const [lv, c] of fields) { const v = BRIGHT[lv[i]]; r += v * c[0]; g += v * c[1]; b += v * c[2]; }
        return [r, g, b];
      };
    }

    // Rebuild changed chunks (a few per frame so the game never freezes).
    update(budget = 6) {
      // Make the water flow and wave.
      const t = performance.now() / 1000;
      BB._water.time.value = t;
      BB._water.tex.offset.set((t * 0.05) % 1, (t * 0.03) % 1);
      // Stop after a few milliseconds too, so lighting work never makes a frame stutter.
      let n = 0;
      const start = performance.now();
      for (const k of this.dirty) {
        this.dirty.delete(k);
        this.buildChunk(k);
        if (++n >= budget || (budget !== Infinity && performance.now() - start > 6)) break;
      }
    }

    buildChunk(k) {
      const old = this.meshes.get(k);
      if (old) { for (const m of [old.solid, old.clear, old.water]) if (m) { this.group.remove(m); m.geometry.dispose(); } this.meshes.delete(k); }
      const data = this.world.chunks.get(k);
      if (!data) return;
      const [cx, cy, cz] = k.split(',').map(Number);
      const S = { pos: [], nor: [], uv: [], col: [], lit: [] }, C = { pos: [], nor: [], uv: [], col: [], lit: [] }, Wt = { pos: [], nor: [], uv: [], col: [], wave: [] };
      const W = this.world, BL = BB.BLOCKS;
      // Block light for this chunk. A corner's light is the average of the
      // open cells around it (like the soft corner shadows).
      const field = this.lightField(cx, cy, cz);
      const cornerLight = (ox, oy, oz, a, b) => {
        if (!field) return [0, 0, 0];
        let r = 0, g = 0, bl = 0, n = 0;
        for (const e of [[0, 0, 0], a, b, [a[0] + b[0], a[1] + b[1], a[2] + b[2]]]) {
          const v = field(ox + e[0], oy + e[1], oz + e[2]);
          if (v) { r += v[0]; g += v[1]; bl += v[2]; n++; }
        }
        return n ? [r / n, g / n, bl / n] : [0, 0, 0];
      };
      for (let ly = 0; ly < 16; ly++) for (let lz = 0; lz < 16; lz++) for (let lx = 0; lx < 16; lx++) {
        const id = data[(ly * 16 + lz) * 16 + lx];
        if (!id) continue;
        const d = BL[id];
        if (!d.see) continue;
        const x = cx * 16 + lx, y = cy * 16 + ly, z = cz * 16 + lz;
        const out = d.transparent ? C : S;
        if (id === BB.B.WATER) {
          // Water faces: the picture is placed by world position so it flows
          // across many blocks as one surface.
          const topOpen = W.get(x, y + 1, z) !== id;
          for (const f of FACES) {
            const nid = W.get(x + f.d[0], y + f.d[1], z + f.d[2]);
            const nd = BL[nid];
            if (nid === id || (nd && nd.see && nd.shape === 'cube' && !nd.transparent)) continue;
            for (const i of [0, 1, 2, 0, 2, 3]) {
              const c = f.c[i], px = x + c[0], py = y + c[1], pz = z + c[2];
              Wt.pos.push(px, py, pz);
              Wt.nor.push(f.d[0], f.d[1], f.d[2]);
              Wt.uv.push(f.d[1] ? px : f.d[0] ? pz : px, f.d[1] ? pz : py);
              Wt.col.push(1, 1, 1);
              Wt.wave.push(topOpen && c[1] === 1 ? 1 : 0);
            }
          }
          continue;
        }
        if (d.shape === 'cube') {
          for (const f of FACES) {
            const nid = W.get(x + f.d[0], y + f.d[1], z + f.d[2]);
            const nd = BL[nid];
            // Hide the face if the neighbour is a solid, non-see-through cube,
            // or the same see-through block (glass next to glass).
            if (nd && nd.see && nd.shape === 'cube' && (!nd.transparent || nid === id)) continue;
            const [u0, v0, u1, v1] = BB.tileUV(BB.faceTile(id, f.tile));
            // Soft corner shadows (only for solid blocks, not glass or water).
            const ao = [1, 1, 1, 1];
            if (!d.transparent) {
              const ox = x + f.d[0], oy = y + f.d[1], oz = z + f.d[2];
              const occ = (e) => { const b = BL[W.get(ox + e[0], oy + e[1], oz + e[2])]; return b && b.see && b.shape === 'cube' && !b.transparent ? 1 : 0; };
              for (let i = 0; i < 4; i++) {
                const [a, b] = f.ao[i];
                const s1 = occ(a), s2 = occ(b), cn = occ([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
                ao[i] = AO_LIGHT[s1 && s2 ? 3 : s1 + s2 + cn];
              }
            }
            // A square face = 2 triangles. Pick the diagonal that makes the
            // shadow look smooth instead of streaky.
            const order = ao[0] + ao[2] >= ao[1] + ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
            const lit = [0, 1, 2, 3].map(i => cornerLight(x + f.d[0], y + f.d[1], z + f.d[2], f.ao[i][0], f.ao[i][1]));
            for (const i of order) {
              out.lit.push(...lit[i]);
              const c = f.c[i], q = QUAD_UV[i], l = f.shade * ao[i];
              out.pos.push(x + c[0], y + c[1], z + c[2]);
              out.nor.push(f.d[0], f.d[1], f.d[2]);
              out.uv.push(u0 + q[0] * (u1 - u0), v0 + q[1] * (v1 - v0));
              out.col.push(l, l, l);
            }
          }
        } else {
          // Special shapes are copied in whole (they are small, so no culling).
          const sp = SHAPES[d.shape];
          if (!sp) continue;
          const [u0, v0, u1, v1] = BB.tileUV(BB.faceTile(id, 'side'));
          const own = (field && field(x, y, z)) || [0, 0, 0];   // light in this block's own cell
          // Turn ramps to face the right way (around the cell's center).
          const r = d.rise || [0, 1];
          const rot = (px, pz) => {
            const a = px - 0.5, b = pz - 0.5;
            if (r[1] === 1) return [a, b];
            if (r[1] === -1) return [-a, -b];
            if (r[0] === 1) return [b, -a];
            return [-b, a];
          };
          for (let i = 0; i < sp.pos.length / 3; i++) {
            let px = sp.pos[i * 3], py = sp.pos[i * 3 + 1], pz = sp.pos[i * 3 + 2];
            let nx = sp.nor[i * 3], ny = sp.nor[i * 3 + 1], nz = sp.nor[i * 3 + 2];
            if (d.shape === 'ramp') {
              const [a, b] = rot(px, pz); px = a + 0.5; pz = b + 0.5;
              const [na, nb] = rot(nx + 0.5, nz + 0.5); nx = na; nz = nb;
            }
            out.pos.push(x + px, y + py, z + pz);
            out.nor.push(nx, ny, nz);
            out.uv.push(u0 + sp.uv[i * 2] * (u1 - u0), v0 + sp.uv[i * 2 + 1] * (v1 - v0));
            const s = 0.75 + 0.25 * Math.max(0, ny);
            out.col.push(s, s, s);
            out.lit.push(...own);
          }
        }
      }
      // Pack the lists of triangles into a mesh the graphics card can draw.
      const make = (A, mat) => {
        if (!A.pos.length) return null;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
        if (A.wave) g.setAttribute('wave', new THREE.Float32BufferAttribute(A.wave, 1));
        if (A.lit) g.setAttribute('blight', new THREE.Float32BufferAttribute(A.lit, 3));
        const m = new THREE.Mesh(g, mat);
        m.castShadow = !mat.transparent; m.receiveShadow = true;
        if (A.wave) m.renderOrder = 1;   // draw water after the see-through blocks
        this.group.add(m);
        return m;
      };
      const solid = make(S, this.matSolid);
      const clear = make(C, this.matClear);
      const water = make(Wt, this.matWater);
      this.meshes.set(k, { solid, clear, water });
    }

    dispose() {
      for (const { solid, clear, water } of this.meshes.values()) for (const m of [solid, clear, water]) if (m) m.geometry.dispose();
      this.matSolid.dispose(); this.matClear.dispose();
      this.scene.remove(this.group);
      this.world.onChange = null;
    }
  };
})();
