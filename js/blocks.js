// =============================================================================
// blocks.js — the BLOCK REGISTRY and the 16x16 pixel-art textures.
//
// Every block type has a number (its id). The world stores only these numbers.
// The registry below says what each number means: its name, texture, shape,
// whether you can walk through it, how long it takes to mine, and what it drops.
//
// Textures are painted pixel by pixel with code (original art, nothing copied),
// then packed into one picture called an "atlas" so the graphics card can draw
// the whole island in very few steps.
// =============================================================================
(function () {
  const B = BB.B = {
    AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, LOG: 5, LEAVES: 6, PLANKS: 7, COBBLE: 8,
    GLASS: 9, ROOF: 10, CU: 11, AG: 12, AU: 13, CR: 14, LUM: 15, DARK: 16, BEACON_BASE: 17,
    COUNTER: 18, BRICK: 19, PILLAR: 20, LANTERN: 21, LIGHT: 22,
    CUBE: 23, ROUND: 24, CAPSULE: 25, RAMP_N: 26, RAMP_E: 27, RAMP_S: 28, RAMP_W: 29, HALF: 30,
    WATER: 31, PK0: 32, PK1: 33, PK2: 34, PK3: 35, PK4: 36, CORE: 37, BARRIER: 38,
    VSTONE: 39, VBRICK: 40, TENT: 41, GEODE: 42, FIREPIT: 43, DUSKLEAF: 44,
    CUBLOCK: 45, AGBLOCK: 46, CRBLOCK: 47,
  };

  // mine: [seconds by hand, seconds with a pickaxe], times MINE_TIME in config.js. null = cannot be broken.
  // drop: which resource you get. respawn: does it grow back ('wood', 'ore', 'lumite').
  // kind: terrain (never respawns), resource, structure (base buildings), player (placed blocks).
  const D = [];
  const def = (id, o) => { D[id] = Object.assign({ id, shape: 'cube', solid: true, see: true, transparent: false, mine: null, drop: null, respawn: null, kind: 'structure' }, o); if (o.mine) D[id].mine = o.mine.map(t => t * BB.CONFIG.MINE_TIME); };

  def(B.AIR,        { name: 'Air', shape: 'none', solid: false, see: false });
  def(B.GRASS,      { name: 'Grass', tex: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, mine: [0.5, 0.3], kind: 'terrain' });
  def(B.DIRT,       { name: 'Dirt', tex: 'dirt', mine: [0.5, 0.3], kind: 'terrain' });
  def(B.STONE,      { name: 'Void stone', tex: 'stone', mine: [1.6, 0.6], kind: 'terrain' });
  def(B.SAND,       { name: 'Sand', tex: 'sand', mine: [0.5, 0.3], kind: 'terrain' });
  def(B.LOG,        { name: 'Wood', tex: { top: 'log_top', side: 'log_side', bottom: 'log_top' }, mine: [1.0, 0.6], drop: 'wood', respawn: 'wood', kind: 'resource' });
  def(B.LEAVES,     { name: 'Leaves', tex: 'leaves', mine: [0.25, 0.2], respawn: 'wood', kind: 'resource' });
  def(B.PLANKS,     { name: 'Planks', tex: 'planks' });
  def(B.COBBLE,     { name: 'Cobblestone', tex: 'cobble' });
  def(B.GLASS,      { name: 'Glass', tex: 'glass', transparent: true });
  def(B.ROOF,       { name: 'Roof tile', tex: 'roof' });
  def(B.CU,         { name: 'Copper ore', tex: 'ore_cu', mine: [1.8, 0.7], drop: 'cu', respawn: 'ore', kind: 'resource' });
  def(B.AG,         { name: 'Silver ore', tex: 'ore_ag', mine: [2.0, 0.8], drop: 'ag', respawn: 'ore', kind: 'resource' });
  def(B.AU,         { name: 'Gold ore', tex: 'ore_au', mine: [2.2, 0.9], drop: 'au', respawn: 'ore', kind: 'resource' });
  def(B.CR,         { name: 'Crystal ore', tex: 'ore_cr', mine: [2.6, 1.0], drop: 'cr', respawn: 'ore', kind: 'resource' });
  // light: [how far it shines (blocks), 'warm' lamp light, 'teal' Lumite light or 'violet' crystal light]
  def(B.LUM,        { name: 'Lumite', tex: 'ore_lum', mine: [3.0, 1.2], drop: 'lum', respawn: 'lumite', kind: 'resource', light: [7, 'teal'] });
  def(B.DARK,       { name: 'Dark stone', tex: 'dark', mine: [1.6, 0.6], kind: 'terrain' });
  def(B.BEACON_BASE,{ name: 'Beacon base', tex: 'beacon_base' });
  def(B.COUNTER,    { name: 'Shop counter', tex: { top: 'counter_top', side: 'counter_side', bottom: 'planks' } });
  def(B.BRICK,      { name: 'Stone brick', tex: 'brick' });
  def(B.PILLAR,     { name: 'Pillar', tex: 'pillar' });
  def(B.LANTERN,    { name: 'Lantern', tex: 'lantern', light: [13, 'warm'] });
  def(B.LIGHT,      { name: 'Light bridge', tex: 'light', transparent: true, mine: [0.3, 0.2], kind: 'light', light: [6, 'teal'] });
  def(B.CUBE,       { name: 'Cube block', tex: 'p_cube', mine: [0.9, 0.5], kind: 'player', place: 'cube' });
  def(B.ROUND,      { name: 'Rounded block', tex: 'p_round', shape: 'round', mine: [0.9, 0.5], kind: 'player', place: 'round' });
  def(B.CAPSULE,    { name: 'Capsule block', tex: 'p_capsule', shape: 'capsule', mine: [0.9, 0.5], kind: 'player', place: 'capsule' });
  // Ramps: the number says which way the ramp RISES (N = toward -z, E = +x, S = +z, W = -x).
  def(B.RAMP_N,     { name: 'Ramp', tex: 'p_ramp', shape: 'ramp', rise: [0, -1], mine: [0.9, 0.5], kind: 'player', place: 'ramp' });
  def(B.RAMP_E,     { name: 'Ramp', tex: 'p_ramp', shape: 'ramp', rise: [1, 0], mine: [0.9, 0.5], kind: 'player', place: 'ramp' });
  def(B.RAMP_S,     { name: 'Ramp', tex: 'p_ramp', shape: 'ramp', rise: [0, 1], mine: [0.9, 0.5], kind: 'player', place: 'ramp' });
  def(B.RAMP_W,     { name: 'Ramp', tex: 'p_ramp', shape: 'ramp', rise: [-1, 0], mine: [0.9, 0.5], kind: 'player', place: 'ramp' });
  def(B.HALF,       { name: 'Half block', tex: 'p_half', shape: 'half', mine: [0.6, 0.4], kind: 'player', place: 'half' });
  // Tougher blocks for protecting your Beacon. Each one takes longer to break.
  // tough: the host checks that somebody really worked on it long enough.
  def(B.CUBLOCK,    { name: 'Copper block', tex: 'p_copper', mine: [2.5, 1.2], kind: 'player', tough: true, place: 'copper' });
  def(B.AGBLOCK,    { name: 'Silver block', tex: 'p_silver', mine: [5, 2.5], kind: 'player', tough: true, place: 'silver' });
  def(B.CRBLOCK,    { name: 'Crystal block', tex: 'p_crystal', mine: [10, 5], kind: 'player', tough: true, place: 'crystal' });
  def(B.WATER,      { name: 'Water', tex: 'water', solid: false, transparent: true });
  def(B.PK0,        { name: 'Parkour block', tex: 'pk0' });
  def(B.PK1,        { name: 'Parkour block', tex: 'pk1' });
  def(B.PK2,        { name: 'Parkour block', tex: 'pk2' });
  def(B.PK3,        { name: 'Parkour block', tex: 'pk3' });
  def(B.PK4,        { name: 'Parkour block', tex: 'pk4' });
  // The Crystal camp (player islands).
  def(B.VSTONE,     { name: 'Violet stone', tex: 'vstone', mine: [1.6, 0.6], kind: 'terrain' });
  def(B.VBRICK,     { name: 'Stone tiles', tex: 'vbrick' });
  def(B.TENT,       { name: 'Tent cloth', tex: 'tent' });
  def(B.GEODE,      { name: 'Glow crystal', tex: 'geode', light: [11, 'violet'] });
  def(B.FIREPIT,    { name: 'Campfire', tex: { top: 'embers', side: 'cobble', bottom: 'cobble' }, light: [12, 'warm'] });
  def(B.DUSKLEAF,   { name: 'Dusk leaves', tex: 'duskleaf', mine: [0.25, 0.2], respawn: 'wood', kind: 'resource' });
  // The Beacon core is solid and can be hit, but it is drawn separately (it glows in team color).
  def(B.CORE,       { name: 'Beacon core', shape: 'none', see: false });
  // An invisible wall: you bump into it, but you cannot see it or point at it.
  def(B.BARRIER,    { name: 'Barrier', shape: 'none', see: false, ray: false });

  BB.BLOCKS = D;

  // The block shapes a player can place, in hotbar order.
  BB.PLACE_SHAPES = [
    { id: 'cube', name: 'Cube', block: B.CUBE },
    { id: 'round', name: 'Rounded', block: B.ROUND },
    { id: 'capsule', name: 'Capsule', block: B.CAPSULE },
    { id: 'ramp', name: 'Ramp', block: B.RAMP_S },
    { id: 'half', name: 'Half', block: B.HALF },
    { id: 'copper', name: 'Copper', block: B.CUBLOCK },
    { id: 'silver', name: 'Silver', block: B.AGBLOCK },
    { id: 'crystal', name: 'Crystal', block: B.CRBLOCK },
  ];
  // The next shape after shape number i. It skips the ones you have none of
  // (inv = your items), unless you have no blocks at all.
  BB.nextShape = function (i, inv) {
    const S = BB.PLACE_SHAPES, n = S.length, some = inv && S.some(s => inv.blocks[s.id] > 0);
    for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!some || inv.blocks[S[j].id] > 0) return j; }
    return i;
  };
  // Pick the ramp that rises in the direction (dx, dz).
  BB.rampFor = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? B.RAMP_E : B.RAMP_W) : (dz > 0 ? B.RAMP_S : B.RAMP_N);

  // Collision boxes for each shape, inside a 1x1x1 cell: [minX,minY,minZ,maxX,maxY,maxZ].
  // Ramps are two steps (a half step, then a full one) so you can walk up them.
  BB.blockBoxes = function (id) {
    const d = D[id];
    if (!d || !d.solid) return null;
    if (d.shape === 'half') return [[0, 0, 0, 1, 0.5, 1]];
    if (d.shape === 'ramp') {
      const [rx, rz] = d.rise;
      const hi = rx === 1 ? [0.5, 0.5, 0, 1, 1, 1] : rx === -1 ? [0, 0.5, 0, 0.5, 1, 1]
               : rz === 1 ? [0, 0.5, 0.5, 1, 1, 1] : [0, 0.5, 0, 1, 1, 0.5];
      return [[0, 0, 0, 1, 0.5, 1], hi];
    }
    return [[0, 0, 0, 1, 1, 1]];
  };

  // --------------------------------------------------------------------------
  // TEXTURES. Every block picture is painted by code (there are no image
  // files) as 16 x 16 pixel art: our own "texture pack" with a small set of
  // shades per material. A little "noise" (smooth random patterns) decides
  // where the lighter and darker pixels go, so stone, dirt and leaves look
  // natural without looking photographic.
  //
  // A painter function gets a pixel (x, y) and returns [red, green, blue,
  // alpha, glow]. Alpha is see-through-ness (255 = solid, the default) and
  // glow = 1 makes that pixel shine in the dark (ores, lanterns, light).
  // --------------------------------------------------------------------------
  const S = 16;              // pixels on each side of a tile
  const GUT = 8;             // a border copied around each tile, so far-away
                             // (shrunk) textures never mix with their neighbours
  const SLOT = S + GUT * 2;  // space one tile takes in the big atlas picture

  // ---- small helpers -------------------------------------------------------
  let seed = 12345;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // A fixed random number (0..1) for grid point (i, j) in "layer" k.
  const hash = (i, j, k) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const wrap = (a, n) => ((a % n) + n) % n;
  // Smooth noise that repeats exactly once per tile, so neighbouring blocks
  // join without a visible seam. cx / cy = how many bumps across / down.
  const noise2 = (x, y, cx, cy, k) => {
    const fx = x / S * cx, fy = y / S * cy;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const x0 = wrap(ix, cx), x1 = wrap(ix + 1, cx), y0 = wrap(iy, cy), y1 = wrap(iy + 1, cy);
    const a = hash(x0, y0, k), b = hash(x1, y0, k), c = hash(x0, y1, k), d = hash(x1, y1, k);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const noise = (x, y, cells, k) => noise2(x, y, cells, cells, k);
  // "Fractal" noise: big shapes plus finer and finer detail on top.
  const fbm = (x, y, cells, k, oct = 4) => {
    let v = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) { v += noise(x, y, cells << o, k + o * 17) * amp; tot += amp; amp *= 0.5; }
    return v / tot;
  };
  // "Cells": splits the tile into round blobs (stones, pebbles, leaves, ore
  // nuggets). d1 = distance to the nearest blob centre, d2 = to the second
  // nearest (d2 - d1 is small on the line between two blobs), id = which blob.
  const cellsAt = (x, y, cells, k) => {
    const cs = S / cells, gx = Math.floor(x / cs), gy = Math.floor(y / cs);
    let d1 = 1e9, d2 = 1e9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = gx + i, cy = gy + j, wx = wrap(cx, cells), wy = wrap(cy, cells);
      const px = (cx + 0.15 + 0.7 * hash(wx, wy, k)) * cs, py = (cy + 0.15 + 0.7 * hash(wx, wy, k + 1)) * cs;
      const d = Math.hypot(x - px, y - py);
      if (d < d1) { d2 = d1; d1 = d; id = wx + wy * cells; } else if (d < d2) d2 = d;
    }
    return { d1, d2, id, cs };
  };
  // Colors are [r, g, b] lists.
  const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f, c[3], c[4]];
  const glow = (c) => [c[0], c[1], c[2], 255, 1];
  const span = (v, lo, hi) => (v - lo) / (hi - lo);   // stretch 0.3..0.7 noise to 0..1

  // ---- palettes --------------------------------------------------------------
  // Each material has a few hand-picked shades, darkest first. Using only
  // these few colors (instead of smooth gradients) is what gives the blocks
  // their crisp pixel-art look.
  const PAL = {
    stone:  [0x3a3352, 0x4a4266, 0x5a527a, 0x6c6490],
    dirt:   [0x5a3e26, 0x6e4e30, 0x84603c, 0x9a744a],
    grass:  [0x3e7a2e, 0x4f9238, 0x62a844, 0x7cc054],
    sand:   [0xc4ac72, 0xd6c086, 0xe4d298, 0xf0e2b0],
    bark:   [0x3a2716, 0x4e3520, 0x654529, 0x7a5634],
    wood:   [0x6e4a28, 0x8c6236, 0xa67946, 0xc09058],
    leaves: [0x1c4a22, 0x2a642e, 0x3a823a, 0x52a046],
    cobble: [0x403e4a, 0x585662, 0x706e7c, 0x8c8a98],
    brick:  [0x55536a, 0x737190, 0x8a88a6, 0xa4a2bc],
    roof:   [0x66221a, 0x843224, 0xa0432e, 0xb85a3a],
    violet: [0x3c3446, 0x50465c, 0x645a72, 0x7c708a],
    tile:   [0x4a4650, 0x67626e, 0x7c7784, 0x96919e],
    dusk:   [0x3a1f4e, 0x522c68, 0x6c3c84, 0x8a52a2],
  };
  for (const k in PAL) PAL[k] = PAL[k].map(rgb);
  // Pick a shade from a palette: t = 0 gives the darkest, t = 1 the lightest.
  const pick = (pal, t) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(t * pal.length)))];
  // A noisy value for natural surfaces: big soft patches plus single-pixel speckle.
  const tone = (x, y, k, speck = 0.5) => span(fbm(x, y, 4, k, 2), 0.3, 0.7) * (1 - speck) + rnd() * speck;

  // Original look (kept for the Beacon blocks): a color shaded a little up or down at random.
  const sh = (h, v) => mul(rgb(h), 1 + (rnd() - 0.5) * v);

  // ---- base materials (also used inside other textures) ----------------------
  const stoneAt = (x, y) => (Math.abs(fbm(x, y, 2, 140, 2) - 0.5) < 0.035 ? PAL.stone[0] : pick(PAL.stone, tone(x, y, 100) * 0.85 + 0.15));
  const darkAt = () => sh(0x26223a, 0.35);
  const dirtAt = (x, y) => (hash(x, y, 205) < 0.06 ? rgb(0x9a9284) : pick(PAL.dirt, tone(x, y, 200)));
  const grassAt = (x, y) => (hash(x, y, 305) < 0.05 ? rgb(0x9ad466) : pick(PAL.grass, tone(x, y, 300)));
  const planksAt = (x, y) => {
    const board = y >> 2, by = y & 3;
    if (by === 3) return PAL.wood[0];                                   // gap between boards
    if (x === (board % 2 ? 11 : 3)) return PAL.wood[0];                 // where two boards meet
    const t = noise2(x, y, 2, 16, 701) * 0.7 + rnd() * 0.3;            // grain along the board
    return pick(PAL.wood, by === 0 ? 0.99 : 0.25 + t * 0.6);           // top edge catches the light
  };
  // Ore: stone with chunky nuggets of the mineral.
  const ore = (hex, glows) => {
    const b = rgb(hex), pal = [mul(b, 0.55), mul(b, 0.8), b, mix(b, [255, 255, 255], 0.45)];
    return (x, y) => {
      const w = cellsAt(x, y, 3, 1000 + (hex % 97));
      if (hash(w.id, 1, 1002) < 0.75 && w.d1 < 1.9) {
        const c = pal[w.d1 < 0.7 ? 3 : w.d1 < 1.3 ? 2 : 1];
        return glows ? glow(c) : c;
      }
      if (hash(w.id, 1, 1002) < 0.75 && w.d1 < 2.6) return PAL.stone[0];   // dark rim
      return stoneAt(x, y);
    };
  };
  // Smooth colored game blocks with a 1-pixel raised rim (light top-left, dark bottom-right).
  const framed = (hex, edgeHex) => (x, y) => {
    const e = rgb(edgeHex), c = rgb(hex);
    if (x === 0 || y === 0) return x === 15 || y === 15 ? e : mix(c, [255, 255, 255], 0.35);
    if (x === 15 || y === 15) return e;
    return hash(x, y, 1500) < 0.12 ? mul(c, 0.94) : c;
  };

  // Tough blocks: metal plates with a rim and a bolt in every corner.
  const plate = (hex, darkHex) => (x, y) => {
    const c = rgb(hex), d = rgb(darkHex), e = Math.min(x, y, 15 - x, 15 - y);
    if (e === 0) return x === 0 || y === 0 ? mix(c, [255, 255, 255], 0.4) : d;
    if (e === 2) return d;
    const bolt = (a, b) => Math.abs(x - a) + Math.abs(y - b) < 2;
    if (bolt(4, 4) || bolt(11, 4) || bolt(4, 11) || bolt(11, 11)) return mix(c, [255, 255, 255], 0.55);
    return mul(c, 0.86 + noise2(x, y, 2, 8, 2500) * 0.2);                 // brushed metal
  };

  const P = {
    grass_top: grassAt,
    grass_side: (x, y) => {
      const depth = 3 + (hash(x, 0, 320) < 0.45 ? 1 : 0) + (hash(x, 0, 321) < 0.2 ? 2 : 0);   // ragged grass edge
      if (y === 0) return PAL.grass[3];
      if (y < depth) return grassAt(x, y);
      return y === depth ? PAL.dirt[0] : dirtAt(x, y);
    },
    dirt: dirtAt,
    stone: stoneAt,
    sand: (x, y) => pick(PAL.sand, (Math.sin((y + (x >> 2)) * Math.PI / 2.67) * 0.5 + 0.5) * 0.4 + rnd() * 0.6),
    log_side: (x, y) => {
      if (x % 5 === 0 && hash(x, y >> 1, 501) < 0.8) return PAL.bark[0];     // grooves in the bark
      return pick(PAL.bark, noise2(x, y, 8, 2, 500) * 0.6 + rnd() * 0.4 + 0.1);
    },
    log_top: (x, y) => {
      const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));          // square growth rings
      if (r > 6.5) return pick(PAL.bark, rnd() * 0.8);
      if (r < 1) return PAL.wood[1];
      return (Math.floor(r) % 2) ? PAL.wood[2] : PAL.wood[3];
    },
    leaves: (x, y) => {
      const v = hash(x, y, 600);
      if (v < 0.1) return PAL.leaves[0];                                   // gaps
      if (v > 0.93) return rgb(0x6cba52);                                  // shiny leaf tips
      return pick(PAL.leaves, tone(x, y, 602, 0.6) * 0.8 + 0.15);
    },
    planks: planksAt,
    cobble: (x, y) => {
      const w = cellsAt(x, y, 3, 800);
      if (w.d2 - w.d1 < 0.9) return PAL.cobble[0];                         // mortar between stones
      const base = 1 + Math.floor(hash(w.id, 0, 801) * 2);
      return PAL.cobble[Math.min(3, base + (w.d1 < 1.6 ? 1 : 0))];        // stones lighter in the middle
    },
    glass: (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return [210, 230, 245, 245];       // frame
      if ((x === 3 && y >= 2 && y <= 5) || (x === 4 && y >= 2 && y <= 3) || (x === 12 && y === 11) || (x === 11 && y === 12)) return [255, 255, 255, 190];
      return [150, 205, 240, 55];
    },
    roof: (x, y) => {
      const ry = y & 3, ox = (x + ((y >> 2) % 2) * 2) & 3;
      if (ry === 3) return PAL.roof[0];                                    // shadow under each tile row
      if (ox === 0) return PAL.roof[1];
      return pick(PAL.roof, ry === 0 ? 0.99 : 0.5 + rnd() * 0.3);
    },
    ore_cu: ore(0xff8a3a), ore_ag: ore(0xe6ecf4), ore_au: ore(0xffd23a),
    ore_cr: ore(0xc08aff, true),
    // Lumite and the Beacon blocks keep their original look.
    ore_lum: (x, y) => ((((x * 3 + y * 5) % 7 < 2) || ((x + y * 2) % 9 === 0)) && rnd() < 0.88) ? glow(rnd() < 0.3 ? rgb(0xf2fffd) : sh(0x4ff0dc, 0.2)) : sh(0x1c1a2e, 0.3),
    dark: darkAt,
    beacon_base: (x, y) => (x < 1 || y < 1 || x > 14 || y > 14) ? rgb(0x8aa3d1) : ((x === 7 || y === 7) ? glow(rgb(0xbfe8ff)) : sh(0x2c2545, 0.25)),
    counter_top: (x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? PAL.wood[1] : ((x + y) % 2 ? rgb(0xc0503c) : rgb(0xb04634)),
    counter_side: (x, y) => {
      if (y < 3) return y === 2 ? rgb(0x8a3020) : rgb(0xc0503c);           // red trim
      if (x >= 6 && x <= 9 && y >= 7 && y <= 10) return glow((x === 6 || y === 7) ? rgb(0xfff0a0) : rgb(0xffc83a));  // gold coin sign
      return planksAt(x, y);
    },
    brick: (x, y) => {
      const ry = y & 3, row = y >> 2, ox = (x + (row % 2) * 4) & 7, id = ((x + (row % 2) * 4) >> 3) + row * 2;
      if (ry === 3 || ox === 7) return PAL.brick[0];                      // mortar
      if (ry === 0 || ox === 0) return PAL.brick[3];                      // lit top-left edge
      return pick(PAL.brick, 0.3 + hash(id & 7, 0, 1200) * 0.4 + (rnd() < 0.1 ? -0.25 : 0));
    },
    pillar: (x) => (x < 2 || x > 13) ? sh(0x3a3550, 0.15) : sh(0x8a86a8, 0.15),
    lantern: (x, y) => {
      if (x < 2 || x > 13 || y < 2 || y > 13 || x === 7 || x === 8 || y === 7 || y === 8) return (x + y) % 5 ? rgb(0x2e2218) : rgb(0x45331f);  // iron frame
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      return glow(d < 4 ? rgb(0xfff2b8) : rgb(0xf0b450));                  // warm light
    },
    light: (x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? [220, 250, 255, 245, 1] : ((x + y) % 6 === 0 ? [200, 240, 255, 150, 1] : [143, 216, 255, 110, 1]),
    p_cube: framed(0xe8e4f4, 0x9a94c0),
    p_round: framed(0xffc9a8, 0xd0886a),
    p_capsule: framed(0xd8c4ff, 0x9a7ad8),
    p_ramp: (x, y) => (y & 3) === 0 ? rgb(0x5ab88a) : rgb(0xa8f0cc),
    p_half: framed(0xa8dcff, 0x5a9ad0),
    p_copper: plate(0xe07c3c, 0x8a4218), p_silver: plate(0xc8d0dc, 0x747e90),
    p_crystal: (x, y) => {
      const e = Math.min(x, y, 15 - x, 15 - y);
      if (e === 0) return glow(rgb(0xe6d0ff));                            // bright rim
      const a = Math.abs(x - 7.5) + Math.abs(y - 7.5);                    // a cut gem: rings of facets
      if (Math.abs(a - 6) < 0.6 || x === y || x === 15 - y) return glow(rgb(0xb98aff));
      return a < 6 ? rgb(0x8a5ad8) : rgb(0x6a40b4);
    },
    water: (x, y) => {
      const v = noise2(x, y, 4, 4, 1900);
      const c = v > 0.7 ? rgb(0x9ad4ff) : v > 0.45 ? rgb(0x4a9aee) : rgb(0x3a84dc);
      return [c[0], c[1], c[2], v > 0.7 ? 180 : 150];
    },
    // ---- Crystal camp ----
    vstone: (x, y) => (Math.abs(fbm(x, y, 2, 2140, 2) - 0.5) < 0.04 ? PAL.violet[0] : pick(PAL.violet, tone(x, y, 2100) * 0.85 + 0.15)),
    vbrick: (x, y) => {
      const ox = x & 7, oy = y & 7, id = (x >> 3) + (y >> 3) * 2;
      if (ox === 7 || oy === 7) return PAL.tile[0];                       // grout between the square tiles
      if (ox === 0 || oy === 0) return PAL.tile[3];                       // lit top-left edge
      return pick(PAL.tile, 0.3 + hash(id, 0, 2200) * 0.4 + (rnd() < 0.12 ? -0.25 : 0));
    },
    tent: (x, y) => {
      const stripe = (x >> 2) % 2 === 0;                                  // wide cream and rust-red stripes
      const c = stripe ? rgb(0xe8dcc0) : rgb(0xa8503a);
      if (y === 0 || y === 15) return mul(c, 0.72);                       // stitched seam
      return (x + y) % 2 && rnd() < 0.5 ? mul(c, 0.92) : c;               // woven cloth
    },
    geode: (x, y) => {
      const band = (x + y * 2) % 11, edge = (x * 2 - y + 32) % 9;          // crystal facets in slanted bands
      if (band === 0 || edge === 0) return glow(rgb(0xe0b8ff));            // bright facet edges
      if (band < 4) return glow(rgb(0x9a58e8));
      if (band < 7) return glow(rgb(0x7438c8));
      return glow(rgb(0x52229a));
    },
    embers: (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 6.8) return PAL.cobble[1];                                   // stone ring
      if ((x + y * 3) % 5 === 0 && d > 2) return rgb(0x3a2418);            // charred sticks
      const t = noise2(x, y, 4, 4, 2300) * 0.6 + rnd() * 0.4;
      return glow(t > 0.75 ? rgb(0xffe08a) : t > 0.45 ? rgb(0xff9a3a) : rgb(0xd0501e));
    },
    duskleaf: (x, y) => {
      const v = hash(x, y, 2400);
      if (v < 0.1) return PAL.dusk[0];                                     // gaps
      if (v > 0.94) return rgb(0xd8a0f0);                                  // shiny leaf tips
      return pick(PAL.dusk, tone(x, y, 2402, 0.6) * 0.8 + 0.15);
    },
    pk0: framed(0xff8a3a, 0xc05a1a), pk1: framed(0x5ab4ff, 0x2a74c0), pk2: framed(0x5adf7a, 0x2a9f4a),
    pk3: framed(0xffd23a, 0xc09a0a), pk4: framed(0xc08aff, 0x7a4ac0),
  };

  // Paint every tile into one big "atlas" picture (8 tiles per row). The
  // graphics card likes sizes that are powers of two, so we round up.
  const names = Object.keys(P);
  const COLS = 8, ROWS = Math.ceil(names.length / COLS);
  const AW = COLS * SLOT;
  let AH = 1; while (AH < ROWS * SLOT) AH *= 2;
  const color = document.createElement('canvas');
  const glowCv = document.createElement('canvas');
  color.width = glowCv.width = AW;
  color.height = glowCv.height = AH;
  const gc = color.getContext('2d'), gg = glowCv.getContext('2d');
  const cimg = gc.createImageData(AW, AH), gimg = gg.createImageData(AW, AH);
  for (let i = 3; i < gimg.data.length; i += 4) gimg.data[i] = 255;   // glow picture starts black
  const TILE = {};
  const px = new Array(S * S);
  names.forEach((name, i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    TILE[name] = { col, row };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) px[y * S + x] = P[name](x, y);
    // Copy the tile into its slot; the border repeats the tile's edge pixels.
    for (let sy = 0; sy < SLOT; sy++) for (let sx = 0; sx < SLOT; sx++) {
      const p = px[Math.min(S - 1, Math.max(0, sy - GUT)) * S + Math.min(S - 1, Math.max(0, sx - GUT))];
      const o = ((row * SLOT + sy) * AW + col * SLOT + sx) * 4;
      const a = p[3] === undefined ? 255 : p[3];
      cimg.data[o] = p[0]; cimg.data[o + 1] = p[1]; cimg.data[o + 2] = p[2]; cimg.data[o + 3] = a;
      if (p[4]) { gimg.data[o] = p[0] * a / 255; gimg.data[o + 1] = p[1] * a / 255; gimg.data[o + 2] = p[2] * a / 255; }
    }
  });
  gc.putImageData(cimg, 0, 0); gg.putImageData(gimg, 0, 0);

  // Where a tile sits in the atlas, as texture coordinates (0..1).
  BB.tileUV = function (name) {
    const t = TILE[name] || TILE.stone;
    const u0 = (t.col * SLOT + GUT) / AW, u1 = (t.col * SLOT + GUT + S) / AW;
    const v1 = 1 - (t.row * SLOT + GUT) / AH, v0 = 1 - (t.row * SLOT + GUT + S) / AH;
    return [u0, v0, u1, v1];
  };
  // Which tile a block shows on a face ('top', 'side' or 'bottom').
  BB.faceTile = function (id, face) {
    const t = D[id].tex;
    if (!t) return 'stone';
    return typeof t === 'string' ? t : t[face];
  };

  // Turn the painted canvases into textures. Up close every pixel stays a
  // crisp square; far away, "mipmaps" (pre-shrunk copies) stop flickering.
  BB.makeAtlasTextures = function () {
    const mk = (cv) => {
      const t = new THREE.CanvasTexture(cv);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true; t.anisotropy = 8;
      return t;
    };
    return { map: mk(color), glow: mk(glowCv) };
  };
  // Water gets its own picture (not part of the atlas) so it can repeat and
  // slide across the surface, which makes the water look like it is flowing.
  BB.makeWaterTexture = function () {
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'), img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = noise2(x, y, 4, 4, 1900) * 0.7 + noise2(x, y, 8, 8, 1950) * 0.3;
      const crest = Math.abs(noise2(x, y, 2, 4, 1960) - 0.5) < 0.05;   // light ripple lines
      const c = crest ? [170, 220, 255] : v > 0.6 ? [84, 160, 240] : v > 0.42 ? [62, 136, 226] : [48, 116, 210];
      const o = (y * S + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = crest ? 215 : 165;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  // A few colors of a block's side, for the pieces that fly off when it breaks.
  const bits = {};
  BB.tileColors = function (id) {
    const name = BB.BLOCKS[id] && BB.BLOCKS[id].tex ? BB.faceTile(id, 'side') : null, t = TILE[name];
    if (!t) return null;
    if (!bits[name]) {
      const d = gc.getImageData(t.col * SLOT + GUT, t.row * SLOT + GUT, S, S).data;
      bits[name] = [18, 45, 77, 101, 134, 162, 199, 230].map(i => new THREE.Color(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255));
    }
    return bits[name];
  };
  // A small picture of one tile, used for hotbar icons.
  BB.tileDataURL = function (name, size = 32) {
    const t = TILE[name]; const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(color, t.col * SLOT + GUT, t.row * SLOT + GUT, S, S, 0, 0, size, size);
    return c.toDataURL();
  };
})();
