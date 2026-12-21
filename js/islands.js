// =============================================================================
// islands.js — builds the MATCH MAP: equal player islands (4 in Normal, 2 facing
// each other in Duels) around 1 middle island (the Lumite Crater), all at the same
// height. The player islands are "Crystal camps".
//
// How fairness is guaranteed: we generate ONE player island from the match's
// seed, then place a copy of it, turned to face the middle, on each
// side that has a player. Every player island therefore has exactly the same
// size, height, terrain and resources. A new seed each match gives new islands every match.
// (Open decision in the design doc: "unique islands with equal resources, or
// mirror copies". This build uses turned copies; easy to change later.)
// =============================================================================
(function () {
  const B = BB.B;

  // ---------------------------------------------------------------------------
  // The basic island shape, shared by player islands, the middle and the lobby.
  // put(x, y, z, id) receives each block. Returns the column info.
  //
  //  - flat grassy top at y = 0, optional hills near the rim
  //  - SOLID underside that curves down like a bowl to ONE single block
  //  - bumpy edges and bumpy underside so it never looks cut off
  // ---------------------------------------------------------------------------
  BB.islandShape = function (rnd, R, opts, put) {
    const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
    const depth = Math.round(R * 0.95);
    const cols = new Map();
    let maxKb = 0;
    for (let x = -R - 1; x <= R + 1; x++) for (let z = -R - 1; z <= R + 1; z++) {
      const a = Math.atan2(z, x);
      const n = Math.sin(a * 3 + ph[0]) * 0.55 + Math.sin(a * 5 + ph[1]) * 0.35;
      const Re = R - 0.4 + n;
      const d = Math.hypot(x, z);
      if (d > Re) continue;
      let h = 0;
      if (opts.hills && d > R - 4.5) h = Math.max(0, Math.round(Math.sin(x * 0.45 + ph[2]) + Math.cos(z * 0.4 + ph[3]) + 0.2));
      if (opts.mound && d < opts.mound) h = 1;
      const u = Math.min(1, d / Re);
      let kb = Math.round(2 + (depth - 2) * Math.pow(1 - Math.pow(u, 1.7), 0.75) + Math.sin(x * 0.7 + z * 0.5 + ph[2]) * 1.1);
      if (kb < 1) kb = 1;
      if (kb > maxKb) maxKb = kb;
      cols.set(x + ',' + z, { x, z, h, kb, d });
    }
    // Exactly one deepest block, right under the middle.
    cols.get('0,0').kb = maxKb + 1;
    if (opts.flat) for (const c of cols.values()) if (opts.flat(c.x, c.z)) c.h = 0;
    for (const c of cols.values()) {
      for (let y = c.h; y >= -c.kb; y--) {
        let id;
        if (y === c.h) id = opts.top(c);
        else if (y > -3) id = B.DIRT;
        else id = opts.deep || B.STONE;
        put(c.x, y, c.z, id);
      }
    }
    return cols;
  };

  // A tree: a trunk of logs with a leafy top (green leaves unless told otherwise).
  function tree(put, x, groundY, z, height, leaf = B.LEAVES) {
    const b = groundY + 1;
    for (let y = b; y < b + height; y++) put(x, y, z, B.LOG);
    const t = b + height - 1;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
      if (dx || dz) put(x + dx, t, z + dz, leaf);
      if (Math.abs(dx) < 2 && Math.abs(dz) < 2) put(x + dx, t + 1, z + dz, leaf);
    }
    put(x, t + 2, z, leaf);
  }

  // A tent: a striped cloth roof that slopes down in steps on both sides,
  // a closed back, and a front that is open in the middle (the door).
  // hw = half width (across x), hd = half depth (along z). The door faces -z.
  function tent(put, tx, tz, hw, hd) {
    for (let dx = -hw; dx <= hw; dx++) for (let dz = -hd; dz <= hd; dz++) {
      const roofY = hw + 1 - Math.abs(dx);
      put(tx + dx, roofY, tz + dz, B.TENT);
      if (Math.abs(dx) < hw) put(tx + dx, 0, tz + dz, B.PLANKS);            // a wooden floor inside
      // Back wall: fill in under the roof. Front wall: the same, minus the door.
      if (Math.abs(dz) === hd) for (let y = 1; y < roofY; y++) {
        if (dz === -hd && Math.abs(dx) <= 1 && y <= 2) continue;            // the doorway
        put(tx + dx, y, tz + dz, B.TENT);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // ONE player island (the "Crystal camp"), in its own local coordinates. The
  // middle island is toward -z ("in front"). Returns the blocks plus where
  // things are. The other 3 islands are exact turned copies of this one.
  //
  //  - a stone-tiled PATH from a plank landing at the front edge (where you
  //    start bridging to the middle) straight back to the Beacon
  //  - the BEACON on a tiled plaza at the back, with a glowing crystal at
  //    each corner
  //  - the big TRADING TENT beside the path, with the SHOP counter in front
  //  - a CAMPFIRE with benches next to where you spawn, and a small tent
  //  - the DIG SITE: a pit stepped into the ground, with the surface ores in
  //    its walls, the Crystal on its floor and a wooden crane over it
  //  - a CRYSTAL OUTCROP: a violet rock with big glowing crystals growing out
  //  - a grove of green trees, two of them with dusk-purple leaves
  //  - each match the whole layout may be flipped left-to-right, and the
  //    island's outline, hills and ore spots are new every match
  // ---------------------------------------------------------------------------
  function playerIsland(seed) {
    const C = BB.CONFIG, rnd = BB.util.rng(seed), R = Math.floor(C.PLAYER_ISLAND_WIDTH / 2);
    const cells = new Map();
    const put = (x, y, z, id) => { if (id) cells.set(BB.util.key(x, y, z), id); else cells.delete(BB.util.key(x, y, z)); };
    const get = (x, y, z) => cells.get(BB.util.key(x, y, z)) || 0;
    const m = rnd() < 0.5 ? 1 : -1;     // 1 = trading tent on the left, -1 = flipped

    // ---- where everything goes ----
    const beacon = [0, R - 6];                 // far side from the middle
    const homeC = [-6 * m, 3], thw = 3, thd = 2;   // trading tent: center, half width, half depth
    const shop = [-3 * m, -1];                 // shop counter center (3 blocks wide, along x)
    const spawn = [3 * m, 1];
    const fire = [6 * m, 1];                   // campfire
    const smallTent = [7 * m, 8];
    const dig = [-7 * m, -7];                  // the dig site (a pit)
    const outcrop = [7 * m, -6];               // crystal outcrop
    const road = (x, z) => Math.abs(x) <= 1 && z < beacon[1] - 3;
    const plaza = (x, z) => Math.abs(x - beacon[0]) <= 3 && Math.abs(z - beacon[1]) <= 3;
    const tentArea = (x, z, pad) => Math.abs(x - homeC[0]) <= thw + pad && Math.abs(z - homeC[1]) <= thd + pad;
    const smallArea = (x, z, pad) => Math.abs(x - smallTent[0]) <= 2 + pad && Math.abs(z - smallTent[1]) <= 2 + pad;
    const shopArea = (x, z) => Math.abs(x - shop[0]) <= 1 && z === shop[1];
    const fireD = (x, z) => Math.max(Math.abs(x - fire[0]), Math.abs(z - fire[1]));
    const digD = (x, z) => Math.hypot(x - dig[0], z - dig[1]);
    const outD = (x, z) => Math.hypot(x - outcrop[0], z - outcrop[1]);
    const landing = (x, z) => Math.abs(x) <= 1 && z <= -R + 3;
    // Places that must stay flat and free (no hills or trees).
    const busy = (x, z, pad = 0) =>
      road(x, z) || plaza(x, z) || tentArea(x, z, 1 + pad) || smallArea(x, z, 1 + pad) || shopArea(x, z) ||
      (Math.abs(x - spawn[0]) <= 1 + pad && Math.abs(z - spawn[1]) <= 1 + pad) ||
      fireD(x, z) <= 2 + pad || digD(x, z) < 4.6 + pad || outD(x, z) < 3 + pad;

    const cols = BB.islandShape(rnd, R, {
      hills: true,
      flat: (x, z) => busy(x, z, 1) || Math.abs(x) <= 2,
      top: (c) => landing(c.x, c.z) ? B.PLANKS : road(c.x, c.z) || plaza(c.x, c.z) ? B.VBRICK :
        digD(c.x, c.z) < 4.6 || outD(c.x, c.z) < 3.6 ? B.VSTONE :
        (c.d > R - 1.6 && Math.sin(c.x * 1.3 + c.z * 0.7) > 0.55) ? B.SAND : B.GRASS,
    }, put);

    // ---- Beacon on its plaza, with a glowing crystal at each corner ----
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) put(beacon[0] + x, 1, beacon[1] + z, B.BEACON_BASE);
    put(beacon[0], 2, beacon[1], B.CORE);
    for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { put(beacon[0] + x, 1, beacon[1] + z, B.GEODE); put(beacon[0] + x, 2, beacon[1] + z, B.GEODE); }

    // ---- the trading tent, with the shop counter in front ----
    tent(put, homeC[0], homeC[1], thw, thd);
    put(homeC[0], 3, homeC[1], B.LANTERN);                      // hangs from the ridge: the tent glows at night
    for (let i = -1; i <= 1; i++) put(shop[0] + i, 1, shop[1], B.COUNTER);

    // ---- campfire: glowing embers in the ground, with plank benches ----
    put(fire[0], 0, fire[1], B.FIREPIT);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) put(fire[0] + a, 0, fire[1] + b, B.COBBLE);
    for (const [a, b] of [[2, 0], [0, 2], [0, -2]]) put(fire[0] + a * m, 1, fire[1] + b, B.PLANKS);
    tent(put, smallTent[0], smallTent[1], 2, 2);

    // ---- lantern posts at the front landing and along the path ----
    for (const x of [-2, 2]) if (cols.has(x + ',' + (-R + 3))) { put(x, 1, -R + 3, B.PILLAR); put(x, 2, -R + 3, B.LANTERN); }
    for (const z of [-6, 2]) for (const x of [-2, 2]) { put(x, 1, z, B.PILLAR); put(x, 2, z, B.LANTERN); }

    // ---- crystal outcrop: a violet rock with big glowing crystals ----
    const rockH = (x, z) => { const d = outD(x, z); return d < 1.2 ? 2 : d < 2.6 ? 1 : 0; };
    for (const c of cols.values()) for (let y = 1; y <= rockH(c.x, c.z); y++) put(c.x, y, c.z, B.VSTONE);
    // Crystals stand on top of the rock: [across, along, how tall].
    for (const [a, b, h] of [[0, 0, 3], [1, 1, 1], [-1, -1, 2], [1, -1, 1], [-2, 1, 1]]) {
      const x = outcrop[0] + a * m, z = outcrop[1] + b, base = rockH(x, z) + 1;
      for (let y = base; y < base + h; y++) put(x, y, z, B.GEODE);
    }

    // ---- the dig site: a pit two steps deep, lined with violet stone ----
    const R2 = C.ISLAND_RESOURCES, oreId = { cu: B.CU, ag: B.AG, au: B.AU, cr: B.CR };
    for (const c of cols.values()) {
      const d = digD(c.x, c.z);
      if (d >= 3.8) continue;
      const floor = d < 2.6 ? -2 : -1;
      for (let y = 0; y > floor; y--) put(c.x, y, c.z, 0);                 // dig out
      for (let y = floor; y >= -3; y--) put(c.x, y, c.z, B.VSTONE);        // stone walls and floor
    }
    // Stone around the top edge of the pit too, so the walls are stone all the way.
    for (const c of cols.values()) { const d = digD(c.x, c.z); if (d >= 3.8 && d < 4.6) for (let y = -1; y >= -3; y--) put(c.x, y, c.z, B.VSTONE); }
    // A wooden crane over the pit with a lantern hanging down to light it.
    const cx = dig[0] + 3 * m, cz = dig[1] + 3;
    for (let y = 1; y <= 4; y++) put(cx, y, cz, B.PLANKS);
    for (let k = 1; k <= 3; k++) put(cx - k * m, 4, cz - k, B.PLANKS);
    put(cx - 3 * m, 3, cz - 3, B.LANTERN);
    // The Crystal sits on the pit floor; the other surface ores are in its walls.
    let crLeft = R2.surfaceOres.cr || 0;
    if (crLeft > 0) { put(dig[0], -1, dig[1], B.CR); crLeft--; }
    const face = [];
    for (const [key, id] of cells) {
      if (id !== B.VSTONE) continue;
      const [x, y, z] = key.split(',').map(Number);
      if (y > 0 || y < -2 || digD(x, z) >= 4.6) continue;
      if (!get(x + 1, y, z) || !get(x - 1, y, z) || !get(x, y, z + 1) || !get(x, y, z - 1)) face.push([x, y, z]);
    }
    face.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]));   // same order on every computer
    BB.util.shuffle(face, rnd);
    let f = 0;
    for (const [k, n] of Object.entries(R2.surfaceOres)) {
      const count = k === 'cr' ? crLeft : n;
      for (let j = 0; j < count && f < face.length; j++, f++) put(...face[f], oreId[k]);
    }

    // ---- trees: a grove behind the campfire ----
    const taken = new Set();
    let trees = 0;
    const grove = (x, z) => x * m >= 3 && z >= -2;
    // Trunks stand at least 3 blocks apart, so the leaves grow together.
    // If the grove is ever full, the last trees go anywhere else that is free.
    for (let t = 0; t < 4000 && trees < R2.trees; t++) {
      const x = Math.round((rnd() - 0.5) * 2 * (R - 3)), z = Math.round((rnd() - 0.5) * 2 * (R - 3));
      const c = cols.get(x + ',' + z);
      if (!c || c.d > R - 3 || (t < 800 && !grove(x, z)) || busy(x, z, 1)) continue;
      let ok = true;
      for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1; b++) if (taken.has((x + a) + ',' + (z + b))) { ok = false; break; }
      if (!ok) continue;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) taken.add((x + a) + ',' + (z + b));
      tree(put, x, c.h, z, 4 + (trees % 3), trees === 2 || trees === 5 ? B.DUSKLEAF : B.LEAVES);   // mostly green, two dusk-purple
      trees++;
    }

    // ---- ores in the rock underneath: only on stone that touches the open air ----
    const exposed = [];
    for (const [key, id] of cells) {
      if (id !== B.STONE) continue;
      const [x, y, z] = key.split(',').map(Number);
      if (y > -3) continue;
      if (!get(x + 1, y, z) || !get(x - 1, y, z) || !get(x, y, z + 1) || !get(x, y, z - 1) || !get(x, y - 1, z)) exposed.push([x, y, z]);
    }
    exposed.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2])); // same order on every computer
    BB.util.shuffle(exposed, rnd);
    let i = 0;
    for (const [k, n] of Object.entries(R2.undersideOres)) for (let j = 0; j < n && i < exposed.length; j++, i++) put(...exposed[i], oreId[k]);

    return { cells, beacon, shop, spawn, homeC, trees, R };
  }

  // ---------------------------------------------------------------------------
  // The MIDDLE island: the "Lumite Crater".
  //
  //  - EXACTLY the same from all 4 sides (we build one quarter and turn it
  //    4 times), so no player island gets an easier way in.
  //  - A round shape that reaches furthest toward each player island, with a
  //    cobblestone path and two lantern gate posts where your bridge lands.
  //  - A sunken crater in the center, two steps deep, with a Lumite spire and
  //    Lumite crystals on its floor. Grabbing Lumite puts you BELOW everyone
  //    standing on the rim, so it is risky.
  //  - Ruined walls on the 4 diagonals to hide behind in fights.
  //  - Underneath: gold and more Lumite, and the single tip block at the very
  //    bottom is Lumite too.
  // ---------------------------------------------------------------------------
  function middleIsland(seed, put) {
    const C = BB.CONFIG, rnd = BB.util.rng(seed ^ 0x5bd1e995), R = Math.floor(C.MIDDLE_ISLAND_WIDTH / 2);
    const cells = new Map();
    const p = (x, y, z, id) => { if (id) cells.set(BB.util.key(x, y, z), id); else cells.delete(BB.util.key(x, y, z)); };
    // The same thing at all 4 quarter turns (x, z are for the south side).
    const p4 = (x, y, z, id) => { for (let k = 0; k < 4; k++) { const [rx, rz] = turn(x, z, k); p(rx, y, rz, id); } };

    // ---- the shape: columns of rock with a bowl-shaped underside ----
    // cos(4a) is the same at all 4 quarter turns, so the shape is too.
    const depth = Math.round(R * 0.95);
    const cols = new Map();
    let maxKb = 0;
    for (let x = -R - 1; x <= R + 1; x++) for (let z = -R - 1; z <= R + 1; z++) {
      const a = Math.atan2(z, x), d = Math.hypot(x, z);
      const Re = R - 0.4 - 1.6 * (1 - Math.cos(4 * a)) / 2 + Math.sin(8 * a) * 0.3;   // furthest out toward the player islands
      if (d > Re) continue;
      const u = Math.min(1, d / Re);
      let kb = Math.round(2 + (depth - 2) * Math.pow(1 - Math.pow(u, 1.7), 0.75) + Math.cos(4 * a) * 0.6 + Math.sin(d * 0.9) * 0.7);
      if (kb < 1) kb = 1;
      if (kb > maxKb) maxKb = kb;
      // Top of the column: the crater dips down in the middle.
      const top = d < 2.5 ? -2 : d < 4.5 ? -1 : 0;
      cols.set(x + ',' + z, { x, z, d, kb, top });
    }
    cols.get('0,0').kb = maxKb + 1;   // exactly one deepest block, right under the middle
    const onPath = (x, z) => (Math.abs(x) <= 1 && Math.abs(z) > 5) || (Math.abs(z) <= 1 && Math.abs(x) > 5);
    for (const c of cols.values()) {
      for (let y = c.top; y >= -c.kb; y--) {
        let id;
        if (y === c.top) id = c.d >= 4.5 && c.d < 5.6 ? B.BRICK : onPath(c.x, c.z) ? B.COBBLE : B.DARK;   // brick rim around the crater
        else if (y > -3) id = B.DARK;
        else id = B.STONE;
        p(c.x, y, c.z, id);
      }
    }

    // ---- Lumite on top: a spire in the crater and crystals around it ----
    // Spire: dark stone foot with 2 Lumite stacked on it.
    p(0, -1, 0, B.DARK); p(0, 0, 0, B.LUM); p(0, 1, 0, B.LUM);
    p4(2, -1, 0, B.LUM);    // 4 crystals on the crater floor
    p4(3, 0, 3, B.LUM);     // 4 crystals on the crater step, on the diagonals

    // ---- gates: two lantern posts where each bridge lands ----
    for (const x of [-2, 2]) { for (let y = 1; y <= 3; y++) p4(x, y, R - 2, B.PILLAR); p4(x, 4, R - 2, B.LANTERN); }

    // ---- ruined cover walls on the diagonals ----
    for (const [x, z, h] of [[4, 7, 2], [5, 6, 3], [6, 5, 3], [7, 4, 2], [6, 6, 1]]) {
      for (let y = 1; y <= h; y++) p4(x, y, z, y === h && h === 3 ? B.BRICK : B.COBBLE);
    }

    // ---- underneath: gold and Lumite on the outside of the rock ----
    // Pick spots in ONE quarter, then copy them to the other three.
    const M = C.MIDDLE_RESOURCES;
    const exposed = [];
    for (const [key, id] of cells) {
      if (id !== B.STONE) continue;
      const [x, y, z] = key.split(',').map(Number);
      if (x < 1 || z < 0) continue;   // only the first quarter
      if (!cells.get(BB.util.key(x + 1, y, z)) || !cells.get(BB.util.key(x - 1, y, z)) || !cells.get(BB.util.key(x, y, z + 1)) || !cells.get(BB.util.key(x, y, z - 1)) || !cells.get(BB.util.key(x, y - 1, z))) exposed.push([x, y, z]);
    }
    exposed.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]));
    BB.util.shuffle(exposed, rnd);
    let i = 0;
    const tip = 2;   // the bottom tip block and the one above it are Lumite
    for (let j = 0; j < (M.lumiteUnderside - tip) / 4 && i < exposed.length; j++, i++) p4(...exposed[i], B.LUM);
    for (let j = 0; j < M.goldUnderside / 4 && i < exposed.length; j++, i++) p4(...exposed[i], B.AU);
    p(0, -(maxKb + 1), 0, B.LUM); p(0, -maxKb, 0, B.LUM);

    // ---- make it perfectly the same on all 4 sides ----
    // Keep the center column and one quarter, and copy that quarter around.
    for (const [key, id] of cells) {
      const [x, y, z] = key.split(',').map(Number);
      if (x === 0 && z === 0) put(x, y, z, id);
      else if (x >= 1 && z >= 0) for (let k = 0; k < 4; k++) { const [rx, rz] = turn(x, z, k); put(rx, y, rz, id); }
    }
    return { R };
  }

  // Turn local island coordinates by k quarter turns.
  const turn = (x, z, k) => k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x];

  // ---------------------------------------------------------------------------
  // Build the whole map of a mode into `world` from one seed.
  // ---------------------------------------------------------------------------
  BB.buildMatchMap = function (world, seed, mode) {
    const C = BB.CONFIG;
    const tpl = playerIsland(seed);
    const Rm = Math.floor(C.MIDDLE_ISLAND_WIDTH / 2);
    const D = tpl.R + Rm + C.ISLAND_GAP;
    // k = turns so that "front" faces the middle.
    const north = { cx: 0, cz: -D, k: 2 }, east = { cx: D, cz: 0, k: 3 }, south = { cx: 0, cz: D, k: 0 }, west = { cx: -D, cz: 0, k: 1 };
    // Two teams (Duels, Doubles): one island on each side of the middle. Otherwise one on every side.
    const SIDES = BB.modeOf(mode).teams === 2 ? [north, south] : [north, east, south, west];
    // Partners appear next to each other: one block to the left and right of the middle spot.
    const beside = BB.teamSize(mode) === 1 ? [0] : [-1, 1];
    const islands = SIDES.map((s, slot) => {
      const at = (lx, lz) => { const [x, z] = turn(lx, lz, s.k); return [s.cx + x, s.cz + z]; };
      for (const [key, id] of tpl.cells) {
        const [x, y, z] = key.split(',').map(Number);
        const [wx, wz] = at(x, z);
        world.set(wx, y, wz, id);
      }
      const b = at(...tpl.beacon), sp = at(...tpl.spawn), sh = at(...tpl.shop);
      return {
        slot,                                         // the number of the team that lives here
        cx: s.cx, cz: s.cz, R: tpl.R,
        beacon: [b[0], 2, b[1]],                      // the core cell
        spawn: [sp[0] + 0.5, 1, sp[1] + 0.5],         // where you appear
        spawns: beside.map(d => { const [x, z] = at(tpl.spawn[0] + d, tpl.spawn[1]); return [x + 0.5, 1, z + 0.5]; }),   // ... one spot for every partner
        shop: [sh[0] + 0.5, 1.5, sh[1] + 0.5],        // counter center
        faceYaw: Math.atan2(-s.cx, -s.cz),            // looking toward the middle
      };
    });
    const mid = middleIsland(seed, (x, y, z, id) => world.set(x, y, z, id));
    return { islands, middle: { R: mid.R }, D, seed };
  };

  // ---------------------------------------------------------------------------
  // FAIRNESS CHECK: count the resources on every player island. They must be
  // equal. Returns { ok, counts:[{wood, cu, ag, au, cr}, ...] }.
  // ---------------------------------------------------------------------------
  BB.fairnessCheck = function (world, map) {
    const counts = map.islands.map(isl => {
      const n = { wood: 0, cu: 0, ag: 0, au: 0, cr: 0, blocks: 0 };
      const R = isl.R + 3;
      for (let x = isl.cx - R; x <= isl.cx + R; x++) for (let z = isl.cz - R; z <= isl.cz + R; z++) for (let y = -20; y < 16; y++) {
        const id = world.get(x, y, z);
        if (!id) continue;
        n.blocks++;
        if (id === B.LOG) n.wood++; else if (id === B.CU) n.cu++; else if (id === B.AG) n.ag++; else if (id === B.AU) n.au++; else if (id === B.CR) n.cr++;
      }
      return n;
    });
    const s = JSON.stringify(counts[0]);
    return { ok: counts.every(c => JSON.stringify(c) === s), counts };
  };
})();
