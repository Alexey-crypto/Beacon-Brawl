// Twinkling stars behind the title screen.
{
  const c = document.getElementById('stars'), g = c.getContext('2d');
  const draw = () => {
    c.width = innerWidth; c.height = innerHeight;
    let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 220; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.7) + ')'; const z = r() < 0.1 ? 2 : 1; g.fillRect(r() * c.width, r() * c.height, z, z); }
  };
  draw(); addEventListener('resize', draw);
}

// =============================================================================
// config.js — ALL the game's numbers live here.
//
// If you want to rebalance the game (prices, timers, island sizes, damage),
// change the numbers in this file. You should not need to touch any other code.
//
// Everything in the game hangs off one global object called `BB`
// (short for Beacon Brawl). Each file adds its own part to it.
// =============================================================================
window.BB = window.BB || {};

BB.CONFIG = {
  // ---- Matches ----------------------------------------------------------
  COUNTDOWN_S: 15,             // seconds between "queue is full" and teleport
  RESPAWN_DELAY_S: 4,          // seconds before you come back while your Beacon stands
  RETURN_TO_LOBBY_S: 12,       // seconds after a win before everyone goes back
  KEEP_ITEMS: true,            // items are never lost (a private-match setting could turn this off)

  // ---- Endgame: every match comes to an end (see endgame.js) --------------
  ENDGAME: {
    FADE_START_S: 600,         // all Beacons start to fade after this long (10 minutes)
    WARN_S: 60,                // the warning comes this long before
    FADE_S: 120,               // a full Beacon fades out in this long; then the map starts to crumble
    CRUMBLE_EVERY_S: 4,        // the edge of the map moves 1 block toward the middle this often
    LAST_RADIUS: 6,            // the edge stops here for a while (blocks from the center)
    LAST_STAND_S: 45,          // ... for this long
    LAST_EVERY_S: 5,           // then it closes 1 block at a time until nothing is left
    END_WAIT_S: 1.5,           // everyone falls for this long before the winner is shown
  },

  // ---- World ------------------------------------------------------------
  DAY_LENGTH_S: 600,           // one full day and night = 10 minutes
  PLAYER_ISLAND_WIDTH: 30,     // player island (~30 blocks), in Duels and Normal
  MIDDLE_ISLAND_WIDTH: 24,     // middle island (~24 blocks), in Duels and Normal
  ISLAND_GAP: 12,              // empty void between a player island and the middle island
  LOBBY_ISLAND_WIDTH: 52,      // the walkable lobby hub
  VOID_Y: -45,                 // falling below this height counts as falling into the void
  MINE_TIME: 0.6,              // all blocks: 1 = the times in blocks.js, 0.6 = 40% less time, lower = faster
  TERRAIN_BREAKABLE: true,     // open decision: grass/dirt/stone/sand can be broken (they never respawn)

  // ---- Resources ----------------------------------------------------------
  WOOD_RESPAWN_S: 60,          // open decision (5 s or 60 s) — 60 s picked for now
  ORE_RESPAWN_S: 60,           // Copper, Silver, Gold, Crystal
  LUMITE_RESPAWN_S: 180,       // Lumite (middle island only)
  // Ores and Lumite grow back faster later in the match: from second "at" on, "speed" times as fast.
  ORE_SPEEDUP: [{ at: 180, speed: 1.5 }, { at: 360, speed: 2 }, { at: 480, speed: 3 }],

  // Per player island. Every player island gets exactly these amounts (fairness rule).
  ISLAND_RESOURCES: {
    trees: 7,
    undersideOres: { cu: 12, ag: 9, au: 6, cr: 4 },   // ores you can see on the rock underneath
    surfaceOres:   { cu: 3,  ag: 2, au: 2, cr: 1 },   // ore boulders on the grass
  },
  MIDDLE_RESOURCES: { lumiteSurface: 10, lumiteUnderside: 10, goldUnderside: 8 },   // gold: 2 per side

  // ---- Player -------------------------------------------------------------
  WALK_SPEED: 4.6,             // blocks per second
  GRAVITY: 30,                 // blocks per second squared
  JUMP_HEIGHT: 1.25,           // in blocks
  STEP_HEIGHT: 0.55,           // you walk up half blocks and ramps without jumping

  // ---- Physics: how movement feels ---------------------------------------
  // You need a short moment to speed up, and in the air you can only steer a
  // little. Let go of the keys and you stop at once: you never slide or drift on.
  GROUND_ACCEL: 36,            // speeding up on the ground (blocks per second²)
  GROUND_FRICTION: 220,        // stopping when you let go (bigger = sooner)
  AIR_ACCEL: 7,                // steering in the air
  AIR_STOP: 60,                // stopping in the air when you let go
  AIR_DRAG: 0.2,               // air slows you a tiny bit
  MAX_FALL: 38,                // the fastest you can fall (air resistance)
  STAND_HEIGHT: 1.75,
  CROUCH_HEIGHT: 1.4,
  CROUCH_SPEED: 0.35,          // crouch-walking is this much of your normal speed
  SPRINT_SPEED: 1.4,           // sprinting is this much of your normal speed
  FOV: 62,                     // how wide the camera sees (degrees)
  SPRINT_FOV: 8,               // the view widens by this many degrees while sprinting
  // Water: you float, sink slowly, and everything is slower and heavier.
  WATER: {
    speed: 0.5,                // swimming speed compared to walking
    accel: 10,
    drag: 2.4,                 // water slows you down (bigger = thicker)
    dragUp: 5,                 // the same for moving up and down (calms bobbing)
    buoyancy: 1.15,            // how strongly water pushes you up (1 = you neither sink nor float)
    swimUp: 3.2,               // speed going up while holding jump
    diveDown: 2.6,             // speed going down while holding crouch
  },
  REACH: 5,                    // how far away you can place blocks and hit players (blocks)
  MINE_REACH: 3.5,             // how far away you can MINE (and hit Beacons), from your head to the block's middle
  MINE_FRONT_COS: 0.55,        // how wide "in front of you" is for mining (0.55 = about 57 degrees to each side)
  MAX_HP: 20,
  REGEN_DELAY_S: 5,            // health starts coming back this long after your last hit
  REGEN_EVERY_S: 1.5,          // +1 health this often

  // ---- Combat ---------------------------------------------------------------
  HIT_COOLDOWN_S: 0.4,
  DAMAGE: { hand: 2, sword: 5, pickaxe: 3, push: 1 },
  KNOCKBACK: { normal: 5, push: 13, goldMultiplier: 2 },
  BEACON_HP: 60,
  BEACON_DAMAGE: { hand: 1, sword: 2, pickaxe: 4, push: 1 },
  BEACON_SHIELD_HP: 40,
  BEACON_SHIELD_S: 120,
  // Beacon upgrades (bought with Lumite). They work until your Beacon breaks.
  UPGRADES: {
    heal:  { color: '#5adf7a', range: 9, delayS: 2, everyS: 0.6 },   // near your Beacon you heal faster and sooner
    alarm: { color: '#ff8a5a', range: 16, againS: 10 },              // warns you when somebody comes this close
    grow:  { color: '#ffd24a', speed: 2 },                           // trees and ores on your island grow back this much faster
  },

  // Ember tea: the healing item. A hit stops you from drinking, but you keep the tea.
  TEA: { HEAL: 8, DRINK_S: 1.5, MAX: 3, WALK: 0.5 },   // health, seconds, most you can carry, walk speed while drinking
  // Gust orb: you throw it, and where it lands a gust of wind pushes everyone near it away.
  // Walls protect you from it, and it does not harm blocks or Beacons.
  GUST: { DAMAGE: 2, RADIUS: 3, PUSH: 12, LIFT: 6, SPEED: 24, GRAVITY: 14, LIFE_S: 3, COOLDOWN_S: 0.8, MAX: 4 },
  KO_REWARD: { cu: 2 },        // what you get for knocking somebody out

  // ---- Armor (index = tier). protect = share of damage blocked ------------
  ARMOR: [
    { id: 'basic',   name: 'Basic armor',   protect: 0.00, color: '#9a98ac' },
    { id: 'copper',  name: 'Copper armor',  protect: 0.15, color: '#ff8a3a' },
    { id: 'silver',  name: 'Silver armor',  protect: 0.30, color: '#e6ecf4' },
    { id: 'gold',    name: 'Gold armor',    protect: 0.45, color: '#ffd23a' },
    { id: 'crystal', name: 'Crystal armor', protect: 0.58, color: '#c08aff' },
    { id: 'lumite',  name: 'Lumite armor',  protect: 0.70, color: '#4ff0dc' },
  ],

  // ---- Shop -----------------------------------------------------------------
  // cost uses resource names: wood, cu (Copper), ag (Silver), au (Gold), cr (Crystal), lum (Lumite).
  // give says what you get. Change these freely — the shop screen is built from this list.
  SHOP: [
    { id: 'cube',    group: 'Blocks', name: 'Cube blocks',    desc: '8 solid cubes',             cost: { wood: 4 }, give: { block: 'cube', n: 8 } },
    { id: 'round',   group: 'Blocks', name: 'Rounded blocks', desc: '8 rounded cubes',           cost: { wood: 5 }, give: { block: 'round', n: 8 } },
    { id: 'capsule', group: 'Blocks', name: 'Capsule blocks', desc: '4 oval blocks',             cost: { wood: 4 }, give: { block: 'capsule', n: 4 } },
    { id: 'ramp',    group: 'Blocks', name: 'Ramps',          desc: '4 ramps, walk straight up', cost: { wood: 4 }, give: { block: 'ramp', n: 4 } },
    { id: 'half',    group: 'Blocks', name: 'Half blocks',    desc: '8 half-height blocks',      cost: { wood: 3 }, give: { block: 'half', n: 8 } },
    { id: 'copperB', group: 'Strong blocks', name: 'Copper blocks',  desc: '4 blocks, 2x as tough as cubes',  cost: { cu: 3 }, give: { block: 'copper', n: 4 } },
    { id: 'silverB', group: 'Strong blocks', name: 'Silver blocks',  desc: '4 blocks, 5x as tough as cubes',  cost: { ag: 4 }, give: { block: 'silver', n: 4 } },
    { id: 'crystalB', group: 'Strong blocks', name: 'Crystal blocks', desc: '2 blocks, 10x as tough as cubes', cost: { cr: 2 }, give: { block: 'crystal', n: 2 } },
    { id: 'sword',   group: 'Tools',  name: 'Sword',          desc: 'Hits players much harder',  cost: { cu: 6 },   give: { tool: 'sword' } },
    { id: 'pickaxe', group: 'Tools',  name: 'Pickaxe',        desc: 'Mines faster, hurts Beacons', cost: { wood: 10 }, give: { tool: 'pickaxe' } },
    { id: 'push',    group: 'Tools',  name: 'Push tool',      desc: 'Shoves players off the edge', cost: { ag: 4 }, give: { tool: 'push' } },
    { id: 'gust',    group: 'Items', name: 'Gust orb',     desc: 'Throw it: pushes everyone near it away. Carry up to 4', cost: { ag: 2 }, give: { gust: 1 } },
    { id: 'tea',     group: 'Items',  name: 'Ember tea',     desc: '+8 health in 1.5 seconds. Carry up to 3', cost: { cu: 2 }, give: { tea: 1 } },
    { id: 'armor1',  group: 'Armor',  name: 'Copper armor',   desc: 'Blocks 15% of damage',      cost: { cu: 10 },  give: { armor: 1 } },
    { id: 'armor2',  group: 'Armor',  name: 'Silver armor',   desc: 'Blocks 30% of damage',      cost: { ag: 8 },   give: { armor: 2 } },
    { id: 'armor3',  group: 'Armor',  name: 'Gold armor',     desc: 'Blocks 45% of damage',      cost: { au: 6 },   give: { armor: 3 } },
    { id: 'armor4',  group: 'Armor',  name: 'Crystal armor',  desc: 'Blocks 58% of damage',      cost: { cr: 4 },   give: { armor: 4 } },
    { id: 'armor5',  group: 'Armor',  name: 'Lumite armor',   desc: 'Blocks 70% of damage',      cost: { lum: 3 },  give: { armor: 5 } },
    { id: 'shield',  group: 'Beacon', name: 'Beacon shield',  desc: '+40 Beacon protection for 2 minutes', cost: { au: 4 }, give: { shield: true } },
    { id: 'repair',  group: 'Beacon', name: 'Beacon repair',  desc: '+20 Beacon health, before the Beacons fade', cost: { lum: 1 }, give: { repair: 20 } },
    { id: 'heal',    group: 'Beacon', name: 'Healing light',  desc: 'You heal much faster near your Beacon', cost: { lum: 2 }, give: { up: 'heal' } },
    { id: 'alarm',   group: 'Beacon', name: 'Alarm light',    desc: 'Warns you when someone comes near your Beacon', cost: { lum: 2 }, give: { up: 'alarm' } },
    { id: 'grow',    group: 'Beacon', name: 'Growth light',   desc: 'Trees and ores on your island grow back 2x faster', cost: { lum: 3 }, give: { up: 'grow' } },
  ],
  SHOP_RANGE: 4,               // how close to your counter you must stand to shop

  // ---- Signature mechanics -----------------------------------------------
  LIGHT_BRIDGE_LIFE_S: 20,     // light bridges fade after this long
  LIGHT_BRIDGE_LENGTH: 14,     // blocks long (enough to reach the middle island)
  POWERS: {
    copperBurstSpeed: 1.8,     // walk speed multiplier
    copperBurstS: 3,
    copperCooldownS: 12,
    crystalGlideS: 2.5,        // seconds of glide per jump
    crystalGlideFall: 2.2,     // max falling speed while gliding
  },

  // ---- Network ---------------------------------------------------------------
  NET: {
    POSITION_HZ: 15,           // how often you share your position
    HOST_TICK_MS: 100,         // how often the host checks timers
  },

};

// Team colors and names, one per player island (slot 0..3).
BB.TEAMS = [
  { name: 'Blue',   color: 0x5ab4ff, css: '#5ab4ff' },
  { name: 'Green',  color: 0x5adf7a, css: '#5adf7a' },
  { name: 'Yellow', color: 0xffd24a, css: '#ffd24a' },
  { name: 'Red',    color: 0xff5a5a, css: '#ff5a5a' },
];

// Resource display info (used by the HUD and shop).
BB.RESOURCES = [
  { id: 'wood', name: 'Wood',    css: '#b8864e' },
  { id: 'cu',   name: 'Copper',  css: '#ff8a3a' },
  { id: 'ag',   name: 'Silver',  css: '#e6ecf4' },
  { id: 'au',   name: 'Gold',    css: '#ffd23a' },
  { id: 'cr',   name: 'Crystal', css: '#c08aff' },
  { id: 'lum',  name: 'Lumite',  css: '#4ff0dc' },
];

// =============================================================================
// util.js — small helpers used everywhere.
// =============================================================================
BB.util = {
  // A "seeded" random number generator. Give it the same seed and it returns
  // the same sequence of numbers on every computer. That is how every player
  // builds the exact same islands without sending the whole map over the network.
  rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  // Is the point (x, z) in front of someone standing at (px, pz) and facing
  // `yaw`? minCos says how wide "in front" is (1 = dead ahead only,
  // 0 = anything in the front half). A spot right under or over them
  // (closer than `minDist` sideways) does not count as in front.
  inFront(px, pz, yaw, x, z, minCos, minDist) {
    const dx = x - px, dz = z - pz, len = Math.hypot(dx, dz);
    if (len < minDist) return false;
    return (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / len >= minCos;
  },

  // Shuffle an array in place using a seeded random function.
  shuffle(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; },
  lerp(a, b, t) { return a + (b - a) * t; },

  // A short random id like "k3v6q2rt".
  id(len = 8) {
    const s = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let out = '';
    for (let i = 0; i < len; i++) out += s[Math.floor(Math.random() * s.length)];
    return out;
  },

  // Turn a block position into one text key, e.g. "3,-2,10".
  key(x, y, z) { return x + ',' + y + ',' + z; },

  // Usernames: 3 to 16 letters, numbers or underscores, with a tiny word filter.
  cleanName(raw) {
    let n = String(raw || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
    if ((BB.BAD_WORDS || []).some(w => n.toLowerCase().includes(w))) n = '';
    return n.length >= 3 ? n : '';
  },

  // Safe text for HTML: values from other players are never treated as markup.
  esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  // Which key was pressed, as a simple name ('w', '3', ' ', 'shift').
  // Letters work on every keyboard: on a Russian one, for example, the W key
  // types another letter, so we go by its place on the keyboard. Number keys
  // always count as numbers, also while Shift is held.
  keyName(e) {
    const k = String(e.key || '').toLowerCase(), code = e.code || '';
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Key[A-Z]$/.test(code) && !/^[a-z]$/.test(k)) return code.slice(3).toLowerCase();
    return k;
  },

  // Seconds as "0:15".
  mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
};

// The clock and chance, for everything that moves on the screen and for the host.
// (The Arena demo recording swaps these three, so it looks the same every time.)
BB.now = () => performance.now();       // milliseconds since the page opened
BB.today = () => Date.now();            // the real date and time
BB.random = () => Math.random();        // 0 to 1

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
  // A small picture (a canvas) of one tile, used for hotbar icons.
  BB.tilePicture = function (name, size = 32) {
    const t = TILE[name]; const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(color, t.col * SLOT + GUT, t.row * SLOT + GUT, S, S, 0, 0, size, size);
    return c;
  };
})();

// =============================================================================
// world.js — the BLOCK WORLD as data (no graphics here).
//
// The world is a big 3D grid. Every cell holds one block id (0 = air).
// To save memory the grid is cut into CHUNKS of 16x16x16 cells; a chunk only
// exists where there are blocks. Every block of an island really exists in
// this data, even deep inside (islands are solid, never hollow).
//
// The same World class is used by the host (the "server", which decides what
// really happens) and by every player's screen.
// =============================================================================
BB.World = class {
  constructor() {
    this.chunks = new Map();     // "cx,cy,cz" -> Uint8Array(4096)
    this.onChange = null;        // function(x, y, z) called when a block changes
  }

  static chunkKey(cx, cy, cz) { return cx + ',' + cy + ',' + cz; }

  // Read the block at a cell. `>> 4` divides by 16 (rounding down, also for
  // negative numbers) and `& 15` gives the position inside the chunk.
  get(x, y, z) {
    const c = this.chunks.get(BB.World.chunkKey(x >> 4, y >> 4, z >> 4));
    return c ? c[((y & 15) * 16 + (z & 15)) * 16 + (x & 15)] : 0;
  }

  set(x, y, z, id) {
    const k = BB.World.chunkKey(x >> 4, y >> 4, z >> 4);
    let c = this.chunks.get(k);
    if (!c) {
      if (id === 0) return;
      c = new Uint8Array(4096);
      this.chunks.set(k, c);
    }
    const i = ((y & 15) * 16 + (z & 15)) * 16 + (x & 15);
    if (c[i] === id) return;
    c[i] = id;
    if (this.onChange) this.onChange(x, y, z);
  }

  // Visit every non-air block: fn(x, y, z, id).
  forEach(fn) {
    for (const [k, c] of this.chunks) {
      const [cx, cy, cz] = k.split(',').map(Number);
      for (let i = 0; i < 4096; i++) if (c[i]) fn(cx * 16 + (i & 15), cy * 16 + (i >> 8), cz * 16 + ((i >> 4) & 15), c[i]);
    }
  }

  // A full copy of the block data (used when a new host takes over).
  clone() {
    const w = new BB.World();
    for (const [k, c] of this.chunks) w.chunks.set(k, c.slice());
    return w;
  }

  // Is there something solid (that you bump into) in this cell?
  solid(x, y, z) { const d = BB.BLOCKS[this.get(x, y, z)]; return !!(d && d.solid); }

  // -------------------------------------------------------------------------
  // RAYCAST: walk along a line, cell by cell, and return the first block hit.
  // This is how we know which block the crosshair points at.
  // (Algorithm: "voxel traversal" by Amanatides & Woo.)
  // -------------------------------------------------------------------------
  raycast(ox, oy, oz, dx, dy, dz, maxDist) {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
    const tdx = sx ? Math.abs(1 / dx) : Infinity, tdy = sy ? Math.abs(1 / dy) : Infinity, tdz = sz ? Math.abs(1 / dz) : Infinity;
    let tx = sx > 0 ? (x + 1 - ox) * tdx : sx < 0 ? (ox - x) * tdx : Infinity;
    let ty = sy > 0 ? (y + 1 - oy) * tdy : sy < 0 ? (oy - y) * tdy : Infinity;
    let tz = sz > 0 ? (z + 1 - oz) * tdz : sz < 0 ? (oz - z) * tdz : Infinity;
    let nx = 0, ny = 0, nz = 0, t = 0;
    for (let i = 0; i < 400 && t <= maxDist; i++) {
      const id = this.get(x, y, z);
      if (id !== 0 && id !== BB.B.WATER && BB.BLOCKS[id].ray !== false) return { x, y, z, id, nx, ny, nz, dist: t };
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; nx = -sx; ny = 0; nz = 0; }
      else if (ty < tz) { y += sy; t = ty; ty += tdy; nx = 0; ny = -sy; nz = 0; }
      else { z += sz; t = tz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // COLLISION: move a box (the player) by (mx, my, mz) without passing
  // through solid blocks. We move one axis at a time and stop at walls.
  // box = { x, y, z (feet center), hw (half width), h (height) }
  // Returns which axes were blocked.
  // -------------------------------------------------------------------------
  moveBox(box, mx, my, mz) {
    const hit = { x: false, y: false, z: false };
    const along = (axis, delta) => {
      if (delta === 0) return 0;
      const min = [box.x - box.hw, box.y, box.z - box.hw];
      const max = [box.x + box.hw, box.y + box.h, box.z + box.hw];
      const a = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
      // Cells the box could touch during this move.
      const lo = min.slice(), hi = max.slice();
      if (delta > 0) hi[a] += delta; else lo[a] += delta;
      const EPS = 1e-4;
      for (let cx = Math.floor(lo[0]); cx <= Math.floor(hi[0] - EPS); cx++)
        for (let cy = Math.floor(lo[1]); cy <= Math.floor(hi[1] - EPS); cy++)
          for (let cz = Math.floor(lo[2]); cz <= Math.floor(hi[2] - EPS); cz++) {
            const boxes = BB.blockBoxes(this.get(cx, cy, cz));
            if (!boxes) continue;
            for (const b of boxes) {
              const bmin = [cx + b[0], cy + b[1], cz + b[2]], bmax = [cx + b[3], cy + b[4], cz + b[5]];
              // Only boxes that overlap us on the other two axes can stop us.
              let overlap = true;
              for (let o = 0; o < 3; o++) if (o !== a && (max[o] <= bmin[o] + EPS || min[o] >= bmax[o] - EPS)) overlap = false;
              if (!overlap) continue;
              if (delta > 0 && max[a] <= bmin[a] + EPS) delta = Math.min(delta, bmin[a] - max[a]);
              else if (delta < 0 && min[a] >= bmax[a] - EPS) delta = Math.max(delta, bmax[a] - min[a]);
            }
          }
      return delta;
    };
    const ry = along('y', my); if (ry !== my) hit.y = true; box.y += ry;
    const rx = along('x', mx); if (rx !== mx) hit.x = true; box.x += rx;
    const rz = along('z', mz); if (rz !== mz) hit.z = true; box.z += rz;
    return hit;
  }

  // Does a player-sized box at this spot overlap any solid block?
  boxBlocked(x, y, z, hw, h) {
    for (let cx = Math.floor(x - hw); cx <= Math.floor(x + hw - 1e-4); cx++)
      for (let cy = Math.floor(y); cy <= Math.floor(y + h - 1e-4); cy++)
        for (let cz = Math.floor(z - hw); cz <= Math.floor(z + hw - 1e-4); cz++) {
          const boxes = BB.blockBoxes(this.get(cx, cy, cz));
          if (!boxes) continue;
          for (const b of boxes)
            if (x + hw > cx + b[0] && x - hw < cx + b[3] && y + h > cy + b[1] && y < cy + b[4] && z + hw > cz + b[2] && z - hw < cz + b[5]) return true;
        }
    return false;
  }
};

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
      const t = BB.now() / 1000;
      BB._water.time.value = t;
      BB._water.tex.offset.set((t * 0.05) % 1, (t * 0.03) % 1);
      // Stop after a few milliseconds too, so lighting work never makes a frame stutter.
      let n = 0;
      const start = BB.now();
      for (const k of this.dirty) {
        this.dirty.delete(k);
        this.buildChunk(k);
        if (++n >= budget || (budget !== Infinity && BB.now() - start > 6)) break;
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

// =============================================================================
// sky.js — the 10-minute DAY AND NIGHT cycle, used in the lobby and in matches.
//
// Everyone's clock is based on real time, so all players see the same time of
// day without sending anything over the network.
// The void has stars above AND below, because the islands float in space.
// =============================================================================
BB.Sky = class {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.extent = opts.extent || 40;
    this.NIGHT = new THREE.Color(0x181540);
    this.DAY = new THREE.Color(0x9cc6f0);
    this.DUSK = new THREE.Color(0xc98a86);   // sunrise and sunset
    this.SUN_LOW = new THREE.Color(0xffa45c); this.SUN_HIGH = new THREE.Color(0xfff1dd);
    this.col = this.DAY.clone();
    scene.background = this.col;
    scene.fog = new THREE.Fog(this.col, opts.fogNear || 120, opts.fogFar || 320);

    this.hemi = new THREE.HemisphereLight(0xdce4ff, 0x4a3c34, 0.6);   // soft daylight from above, warm bounce from the ground
    scene.add(this.hemi);
    // The sun casts shadows. Its shadow box follows the camera's target.
    const sun = this.sun = new THREE.DirectionalLight(0xfff1dd, 1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera, e = this.extent;
    sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 400;
    sun.shadow.bias = -0.0012;
    scene.add(sun); scene.add(sun.target);
    this.moon = new THREE.DirectionalLight(0x8fa8ff, 0.25);
    scene.add(this.moon);

    // The sky itself: a huge ball around you. It is deep blue above, lighter at the horizon,
    // and warm around the sun when the sun is low. The graphics card works out the colors.
    this.skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, edge: { value: this.col }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, dusk: { value: 0 }, day: { value: 1 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top, low, edge, glow, sunDir; uniform float dusk, day; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir); float s = max(dot(d, sunDir), 0.0);
          vec3 c = d.y > 0.0 ? mix(edge, top, pow(min(d.y * 1.3, 1.0), 0.6)) : mix(edge, low, smoothstep(0.0, 0.7, -d.y));
          c = mix(c, glow, dusk * pow(s, 3.0) * pow(1.0 - abs(d.y), 3.0) * 0.85);   // the colored band at sunrise and sunset
          c += glow * day * (pow(s, 24.0) * 0.16 + pow(s, 220.0) * 0.3);              // a soft shine around the sun
          c += fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.0 - 0.002;   // hides stripes
          gl_FragColor = vec4(c, 1.0);
        }` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    scene.add(this.dome);

    // Stars: dots on a huge sphere all around (above and below).
    const pts = [];
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 1600; i++) {
      const t = r() * Math.PI * 2, p = Math.acos(2 * r() - 1), R = 900 + r() * 100;
      pts.push(R * Math.sin(p) * Math.cos(t), R * Math.cos(p), R * Math.sin(p) * Math.sin(t));
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true });
    this.stars = new THREE.Points(sg, this.starMat);
    scene.add(this.stars);

    // Sun and moon discs.
    const disc = (r, c, o) => new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: o < 1, opacity: o, depthWrite: false }));
    this.sunG = new THREE.Group();
    this.sunG.add(disc(38, 0xfff2a8, 1));
    const ring = disc(60, 0xffd86a, 0.3); ring.position.z = -1; this.sunG.add(ring);
    this.moonG = new THREE.Group();
    this.moonG.add(disc(28, 0xe8ecff, 1));
    [[-8, 6, 7], [9, -4, 5], [3, 10, 4]].forEach(v => { const c = disc(v[2], 0xc4cae6, 1); c.position.set(v[0], v[1], 0.5); this.moonG.add(c); });
    scene.add(this.sunG); scene.add(this.moonG);

    this.c2 = new THREE.Color();   // only for calculating
    this.night = 0;        // 0 = full day, 1 = full night (others read this)
    this.beams = [];       // Beacon beam materials, brighter at night
    this.lamps = [];       // point lights that switch on at night
  }

  // FIREFLIES: little glowing dots that drift over the grass at night.
  // areas = [{ x, z, r }] (circles to fill), n = how many per area.
  addFireflies(areas, n) {
    const base = [];
    let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (const A of areas) for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * A.r;
      base.push({ x: A.x + Math.cos(a) * d, y: 1.2 + r() * 2.8, z: A.z + Math.sin(a) * d, ph: r() * 100, sp: 0.4 + r() * 0.6 });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(base.length * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(base.length * 3), 3));
    const mat = new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
    this.flies = { pts: new THREE.Points(g, mat), base };
    this.flies.pts.frustumCulled = false;
    this.scene.add(this.flies.pts);
  }
  updateFlies(night) {
    const F = this.flies, t = BB.now() / 1000;
    F.pts.visible = night > 0.2;
    if (!F.pts.visible) return;
    const pos = F.pts.geometry.attributes.position, col = F.pts.geometry.attributes.color;
    F.base.forEach((b, i) => {
      // Each one wanders in slow loops and blinks on and off.
      const u = t * b.sp + b.ph;
      pos.setXYZ(i, b.x + Math.sin(u * 0.7) * 1.6 + Math.sin(u * 1.9) * 0.4, b.y + Math.sin(u * 1.3) * 0.5, b.z + Math.cos(u * 0.6) * 1.6);
      const glow = night * Math.max(0, Math.sin(u * 2.3)) ** 2;
      col.setXYZ(i, 0.85 * glow, 1.0 * glow, 0.35 * glow);
    });
    pos.needsUpdate = true; col.needsUpdate = true;
  }

  // Time of day from 0 to 1 (0 = 6:00 sunrise, 0.25 = noon, 0.5 = 18:00, 0.75 = midnight).
  static timeOfDay() {
    const L = BB.CONFIG.DAY_LENGTH_S * 1000;
    return ((BB.today() % L) / L + (BB.timeOffset || 0)) % 1;
  }
  static clockText() {
    const tod = BB.Sky.timeOfDay(), hr = (6 + tod * 24) % 24, hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60);
    const day = Math.sin(tod * Math.PI * 2) > 0;
    return (day ? 'Day' : 'Night') + ' · ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  update(camera, focus) {
    const tod = BB.Sky.timeOfDay();
    const a = tod * Math.PI * 2, sx = Math.cos(a), sy = Math.sin(a);
    const f = Math.max(0, Math.min(1, sy * 2.2 + 0.25));   // how "day" it is
    this.night = 1 - f;
    const dusk = Math.max(0, 1 - Math.abs(sy - 0.05) / 0.35);   // 1 = the sun is right at the horizon
    this.col.copy(this.NIGHT).lerp(this.DAY, f).lerp(this.DUSK, dusk * 0.45);
    const U = this.skyU;
    U.top.value.setHex(0x070614).lerp(this.c2.setHex(0x3f7fd6), f);
    U.low.value.setHex(0x05040f).lerp(this.c2.setHex(0x5f95d8), f);
    U.glow.value.copy(this.SUN_HIGH).lerp(this.SUN_LOW, Math.min(1, dusk * 1.3));
    U.dusk.value = dusk; U.day.value = Math.min(1, Math.max(0, sy * 4 + 0.6)); U.sunDir.value.set(sx, sy, 0.27).normalize();
    this.scene.fog.color.copy(this.col);
    const dist = 150;
    this.sun.position.set(focus.x + sx * dist, focus.y + sy * dist, focus.z + dist * 0.3);
    this.sun.target.position.copy(focus);
    this.sun.intensity = Math.min(1, Math.max(0, sy) * 1.7) * 0.62;
    this.sun.color.copy(this.SUN_HIGH).lerp(this.SUN_LOW, dusk);   // warm light when the sun is low
    this.sun.castShadow = sy > 0.05;
    this.moon.position.set(focus.x - sx * dist, focus.y - sy * dist, focus.z - dist * 0.3);
    this.moon.intensity = Math.max(0, -sy) * 0.4;
    this.hemi.intensity = 0.38 + 0.16 * f;
    this.starMat.opacity = 1 - f;
    for (const m of this.beams) m.opacity = (m.userData.base || 1) * (0.25 + 0.3 * (1 - f));
    for (const l of this.lamps) l.intensity = (l.userData.base || 1) * (0.15 + 0.85 * (1 - f));
    // Lantern light on blocks: faint by day, strong at night.
    if (BB._blockLight) BB._blockLight.value = 0.1 + 0.7 * (1 - f);
    if (this.flies) this.updateFlies(1 - f);
    const cp = camera.position;
    this.sunG.position.set(cp.x + sx * 800, cp.y + sy * 800, cp.z + 220); this.sunG.lookAt(cp); this.sunG.visible = sy > -0.15;
    this.moonG.position.set(cp.x - sx * 800, cp.y - sy * 800, cp.z - 220); this.moonG.lookAt(cp); this.moonG.visible = sy < 0.15;
    this.stars.position.copy(cp); this.dome.position.copy(cp);
  }
};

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
      this.hp = 1; this.broken = false; this.t = BB.random() * 10;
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
      const r = () => BB.random() - 0.5;
      for (let i = 0; i < n; i++) this.list.push({ x: x + 0.5 + r() * 0.8, y: y + 0.5 + r() * 0.8, z: z + 0.5 + r() * 0.8, vx: r() * 4, vy: 1.5 + BB.random() * 2.5, vz: r() * 4, t: 0, end: 0.5 + BB.random() * 0.4, c: colors[Math.floor(BB.random() * colors.length)] });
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
      for (let i = 0; i < n; i++) { const g = top[Math.floor(i * top.length / n)]; this.list.push({ x: g[0] + 0.5, y: g[1] + 0.5, z: g[2] + 0.5, v: -BB.random() * 3, t: 0 }); }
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

// =============================================================================
// endgame.js — makes sure every match comes to an end.
//
//  1. After 10 minutes all Beacons fade, equally fast.
//  2. Then the map crumbles: everything further from the center than "the edge"
//     falls away, and the edge moves toward the middle island.
//  3. The edge waits around the center of the middle island (the last stand),
//     and then the rest crumbles too. Is more than one player still
//     standing on the very last ground? Then the most health wins.
//
// It is only a timetable: the same time always gives the same answer. The host
// uses it to decide what happens, every screen uses it to show the timer.
// =============================================================================
(function () {
  const E = BB.CONFIG.ENDGAME;

  // s = seconds since the match started, map = the match map.
  // Returns { stage, left, edge }: left = seconds until the next stage,
  // edge = how far from the center blocks still exist (-1 = nothing is left).
  BB.endgame = function (s, map) {
    const crumble = E.FADE_START_S + E.FADE_S;
    if (s < E.FADE_START_S) return { stage: s < E.FADE_START_S - E.WARN_S ? 'calm' : 'soon', left: E.FADE_START_S - s, edge: Infinity };
    if (s < crumble) return { stage: 'fade', left: crumble - s, edge: Infinity };
    const first = map.D + map.islands[0].R + 2;               // just outside the player islands
    const last = crumble + (first - E.LAST_RADIUS) * E.CRUMBLE_EVERY_S;
    if (s < last) return { stage: 'crumble', left: last - s, edge: first - Math.floor((s - crumble) / E.CRUMBLE_EVERY_S) };
    if (s < last + E.LAST_STAND_S) return { stage: 'last', left: last + E.LAST_STAND_S - s, edge: E.LAST_RADIUS };
    return { stage: 'end', left: 0, edge: Math.max(-1, E.LAST_RADIUS - 1 - Math.floor((s - last - E.LAST_STAND_S) / E.LAST_EVERY_S)) };
  };

  // How many times faster ores grow back, s seconds into the match.
  BB.oreSpeed = function (s) {
    let speed = 1;
    for (const step of BB.CONFIG.ORE_SPEEDUP) if (s >= step.at) speed = step.speed;
    return speed;
  };

  // Has this block (x, z) crumbled away?
  BB.beyondEdge = (x, z, edge) => Math.hypot(x, z) > edge;

  // Remove everything beyond the edge. Returns the removed blocks as [x, y, z, id].
  BB.crumble = function (world, edge) {
    const gone = [];
    world.forEach((x, y, z, id) => { if (BB.beyondEdge(x, z, edge)) gone.push([x, y, z, id]); });
    for (const [x, y, z] of gone) world.set(x, y, z, 0);
    return gone;
  };
})();

// =============================================================================
// input.js — keyboard, mouse and touch controls, turned into one simple
// "what does the player want right now" object that the game reads each frame.
//
// Desktop: WASD / arrows walk, double-tap W or hold R to sprint, Space jumps, mouse looks (click the game to
// capture the mouse, Esc to free it), left button mines/attacks, right button
// places. If the mouse cannot be captured, moving it over the game looks around
// and the left and right arrow keys turn. The view never turns by itself.
// Mobile: left thumb stick to walk, drag on the right side to look, buttons.
// =============================================================================
BB.Input = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.codes = {};                      // which key name each physical key was pressed as
    this.lookDX = 0; this.lookDY = 0;     // mouse/touch look since last frame
    this.mining = false;                  // left button / Mine button held
    this.pressed = new Set();             // one-shot actions this frame ('place', 'jump', 'power', ...)
    this.wheel = 0;
    this.locked = document.pointerLockElement === canvas;   // captured already by the "Enter the lobby" click?
    this.mouse = { x: 0, y: 0, inside: false };   // cursor position, and whether it is over the game
    this.lockFailed = !!BB._lockFailed;   // the browser refused to capture the mouse (see bind)
    this.lastLockFail = 0;
    this.lastEnd = performance.now();
    this.stick = { x: 0, y: 0 };          // touch thumb stick
    this.touch = matchMedia('(pointer: coarse)').matches;
    this.enabled = true;
    this.crouchToggle = false;            // touch screens: crouch stays on until tapped again
    this.sprintToggle = false;            // touch screens: sprint stays on until tapped again
    this.sprintTap = false;               // true after a double-tap of W, until W is let go
    this.lastForwardTap = 0;
    if (this.touch) document.body.classList.add('touch');   // show the on-screen buttons
    this.bind();
  }

  bind() {
    const c = this.canvas;
    const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };
    addEventListener('keydown', e => {
      if (typing()) return;
      const k = BB.util.keyName(e);
      // Cmd or Ctrl with another key is a browser shortcut, not a game key.
      if ((e.metaKey || e.ctrlKey) && k !== 'meta' && k !== 'control') return;
      if (e.code) this.codes[e.code] = k;
      if (!this.keys[k]) {
        this.pressed.add('key:' + k);
        // Double-tap W (or the up arrow) quickly to start sprinting.
        if (k === 'w' || k === 'arrowup') {
          const now = performance.now();
          if (now - this.lastForwardTap < 300) this.sprintTap = true;
          this.lastForwardTap = now;
        }
      }
      this.keys[k] = true;
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
    });
    addEventListener('keyup', e => {
      const k = this.codes[e.code] || BB.util.keyName(e);
      this.keys[k] = false;
      // A Mac does not tell us when a key is let go while Cmd is held, so let go of all of them.
      if (k === 'meta') { this.keys = {}; this.sprintTap = false; }
      if (k === 'w' || k === 'arrowup') this.sprintTap = false;   // letting go of W ends a double-tap sprint
    });
    // The game is not in front anymore: let go of everything, so you never walk on by yourself.
    addEventListener('blur', () => { this.letGo(); endTouch(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.letGo(); endTouch(); } });

    // Mouse look with "pointer lock" (the cursor disappears and the mouse turns the camera).
    // Some browsers and embedded pages refuse to capture the mouse, and every
    // browser refuses for about a second after you press Esc. Then we use the
    // FALLBACK: just move the mouse to turn the camera, and use the left and
    // right arrow keys to turn further than the screen is wide. Every click
    // tries to capture the mouse again, so it switches back when it can.
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === c;
      if (this.locked) this.lockFailed = false;
    });
    const failed = () => {
      if (!this.touch && !this.lockFailed && !this.lockHintShown && BB.hud) {
        this.lockHintShown = true;
        BB.hud.toast('Move the mouse to look around. The left and right arrow keys turn you too.');
      }
      this.lockFailed = true; this.lastLockFail = performance.now();
    };
    document.addEventListener('pointerlockerror', failed);
    let rDrag = null;
    // A real mouse on a computer that also has a touch screen: back to mouse controls.
    c.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && this.touch && !matchMedia('(pointer: coarse)').matches) { this.touch = false; document.body.classList.remove('touch'); }
    });
    c.addEventListener('mousedown', e => {
      if (!this.enabled || this.touch) return;
      if (!this.locked && e.button === 0 && performance.now() - this.lastLockFail > 1200) {
        const first = !this.lockFailed;
        try {
          const p = c.requestPointerLock();
          if (p && p.catch) p.catch(failed);
        } catch (_) { failed(); }
        if (first && !this.lockFailed) return;   // the very first click only captures the mouse
      }
      if (e.button === 0) this.mining = true;
      if (e.button === 2) rDrag = { x: e.clientX, y: e.clientY, moved: 0 };
    });
    addEventListener('mouseup', e => {
      if (e.button === 0) this.mining = false;
      if (e.button === 2) {
        if (rDrag && rDrag.moved < 6) this.pressed.add('place');
        rDrag = null;
      }
    });
    addEventListener('mousemove', e => {
      // The first move after the cursor comes back over the game is one big
      // jump from where it left. That must not swing the view around.
      const back = !this.mouse.inside;
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.inside = true;
      if (this.locked) {
        // Browsers sometimes report one huge false jump; nobody moves that far in one step.
        if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { this.lookDX += e.movementX; this.lookDY += e.movementY; }
      }
      else if (this.lockFailed && this.enabled && !rDrag && !this.menuOpen()) {
        if (back || !document.hasFocus()) return;   // only while you are really playing
        this.lookDX += e.movementX || 0; this.lookDY += e.movementY || 0;
      }
      else if (rDrag) { const dx = e.clientX - rDrag.x, dy = e.clientY - rDrag.y; rDrag.moved += Math.abs(dx) + Math.abs(dy); rDrag.x = e.clientX; rDrag.y = e.clientY; this.lookDX += dx * 1.4; this.lookDY += dy * 1.4; }
    });
    document.addEventListener('mouseleave', () => { this.mouse.inside = false; });
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); this.wheel += Math.sign(e.deltaY); }, { passive: false });

    // ---- Touch: thumb stick on the left, look by dragging on the right ----
    const stickEl = document.getElementById('stick'), knob = document.getElementById('knob');
    let stickId = null, lookId = null, sx = 0, sy = 0, lx = 0, ly = 0;
    c.addEventListener('touchstart', e => {
      this.touch = true; document.body.classList.add('touch');
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth * 0.4 && stickId === null) { stickId = t.identifier; sx = t.clientX; sy = t.clientY; stickEl.style.left = (sx - 60) + 'px'; stickEl.style.top = (sy - 60) + 'px'; stickEl.hidden = false; }
        else if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
      }
      e.preventDefault();
    }, { passive: false });
    c.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === stickId) {
          let dx = (t.clientX - sx) / 50, dy = (t.clientY - sy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
          this.stick.x = dx; this.stick.y = dy; knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
        } else if (t.identifier === lookId) { this.lookDX += (t.clientX - lx) * 1.6; this.lookDY += (t.clientY - ly) * 1.6; lx = t.clientX; ly = t.clientY; }
      }
      e.preventDefault();
    }, { passive: false });
    const endTouch = () => { stickId = lookId = null; this.stick.x = this.stick.y = 0; knob.style.transform = ''; stickEl.hidden = true; };
    const end = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === stickId) { stickId = null; this.stick.x = this.stick.y = 0; knob.style.transform = ''; stickEl.hidden = true; }
        if (t.identifier === lookId) lookId = null;
      }
    };
    c.addEventListener('touchend', end); c.addEventListener('touchcancel', end);

    // On-screen buttons (data-act="jump" etc.).
    document.querySelectorAll('[data-act]').forEach(b => {
      const act = b.dataset.act;
      // The button already works when the finger goes down. Without this line the
      // phone sends a second "click" when the finger lifts, and that one would
      // land in the shop that just opened and buy whatever is under the finger.
      b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        if (act === 'mine') this.mining = true; else if (act === 'jump') { this.keys[' '] = true; this.pressed.add('jump'); } else if (act === 'crouch') { this.crouchToggle = !this.crouchToggle; b.classList.toggle('on', this.crouchToggle); } else if (act === 'sprint') { this.sprintToggle = !this.sprintToggle; b.classList.toggle('on', this.sprintToggle); } else this.pressed.add(act);
      });
      const up = () => { if (act === 'mine') this.mining = false; if (act === 'jump') this.keys[' '] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    });
  }

  // Movement wanted this frame: forward (-1..1) and sideways (-1..1).
  move() {
    if (!this.active()) return { f: 0, s: 0 };
    const k = this.keys, turning = this.lockFailed && !this.locked;   // then the side arrows turn you
    let f = ((k.w || k.arrowup) ? 1 : 0) - ((k.s || k.arrowdown) ? 1 : 0);
    let s = ((k.d || (k.arrowright && !turning)) ? 1 : 0) - ((k.a || (k.arrowleft && !turning)) ? 1 : 0);
    if (this.stick.x || this.stick.y) { f = -this.stick.y; s = this.stick.x; }
    return { f, s };
  }
  // Can you move? Not while the shop or the help is open.
  active() { return this.enabled && !this.menuOpen(); }
  letGo() { this.keys = {}; this.mining = false; this.sprintTap = false; }
  jumpHeld() { return this.active() && !!this.keys[' ']; }
  // Sprint: hold R, double-tap W and keep holding it, or tap the Sprint button on a touch screen.
  sprintHeld() { return this.active() && (!!this.keys.r || this.sprintTap || this.sprintToggle); }
  // Crouch: hold Shift or C (or tap the Crouch button on a touch screen to switch it on/off).
  crouchHeld() { return this.active() && (!!this.keys.shift || !!this.keys.c || this.crouchToggle); }
  // Was this one-shot action triggered this frame? (keys come in as 'key:e' etc.)
  took(name) { if (this.pressed.has(name)) { this.pressed.delete(name); return true; } return false; }
  endFrame() {
    this.pressed.clear(); this.lookDX = 0; this.lookDY = 0; this.wheel = 0;
    const now = performance.now(), dt = Math.min(0.1, (now - this.lastEnd) / 1000); this.lastEnd = now;
    // The window lost the keyboard without telling us: let go of everything.
    if (!this.touch && !document.hasFocus()) this.letGo();
    // Mouse not captured: the left and right arrow keys turn you, only while you hold them.
    if (this.lockFailed && !this.locked && this.active()) this.lookDX = ((this.keys.arrowright ? 1 : 0) - (this.keys.arrowleft ? 1 : 0)) * 600 * dt;
  }
  // While the help or shop is open, moving the mouse must not turn the camera.
  menuOpen() { return document.body.classList.contains('menu'); }
  release() { if (document.pointerLockElement) document.exitPointerLock(); this.mining = false; }
  // Capture the mouse again (after closing the shop or the help screen).
  // Browsers only allow this right after a key press or click, so it may be
  // refused; then the next click on the game captures it.
  capture() {
    if (this.locked || this.touch || performance.now() - this.lastLockFail < 1200) return;
    try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  }
};

// =============================================================================
// player.js — YOUR character: walking, jumping, falling, swimming,
// crouching, bumping into blocks, the ore powers that change movement, and
// the third-person camera.
//
// Movement is calculated on your own computer so it feels instant. Everything
// that matters for winning (hits, mining, Beacon damage, purchases, respawns)
// is decided by the host instead.
// =============================================================================
BB.LocalPlayer = class {
  constructor(world, camera) {
    const C = BB.CONFIG;
    this.world = world;
    this.camera = camera;
    this.box = { x: 0, y: 0, z: 0, hw: 0.3, h: 1.75 };   // feet position + size
    this.vel = new THREE.Vector3();
    this.yaw = 0;            // which way the body faces
    this.camYaw = 0;         // which way the camera looks (left/right)
    this.camPitch = 0.35;    // camera tilt (up/down)
    this.camDist = 5.5;
    // First person (see through your own eyes) or third person (camera behind
    // you). Press V to switch. Your choice is remembered on this computer.
    this.firstPerson = BB.store.get('bb-view') === 'first';
    this.onGround = false;
    this.jumpV = Math.sqrt(2 * C.GRAVITY * C.JUMP_HEIGHT);   // speed needed to reach the jump height
    this.extraJumps = 0;     // Silver: one extra jump in the air
    this.glideLeft = 0;      // Crystal: glide time left this jump
    this.gliding = false;
    this.burstUntil = 0;     // Copper: speed burst ends at this time
    this.burstReadyAt = 0;
    this.slowed = 1;         // walk speed multiplier (drinking tea makes you slower)
    this.frozen = false;     // true while dead or waiting for the match to start
    this.moving = false;
    this.kb = new THREE.Vector3();   // knockback from hits (fades out)
    this.crouching = false;
    this.sprinting = false;  // running faster (only while moving forward)
    this.inWater = false;    // any part of the body in water
    this.swimming = false;   // deep enough to swim
    this.landDip = 0;        // the camera dips a little when you land hard
    this.stepT = 0;          // counts toward the next footstep sound
    this.strokeT = 0;        // counts toward the next swim stroke sound
  }

  get pos() { return this.box; }
  teleport(x, y, z, yaw) {
    this.box.x = x; this.box.y = y; this.box.z = z; this.vel.set(0, 0, 0); this.kb.set(0, 0, 0);
    if (yaw !== undefined) { this.yaw = yaw; this.camYaw = yaw + Math.PI; }
  }

  // Copper power: run faster for a few seconds.
  tryBurst(now) {
    const P = BB.CONFIG.POWERS;
    if (now < this.burstReadyAt) return false;
    this.burstUntil = now + P.copperBurstS * 1000;
    this.burstReadyAt = now + P.copperCooldownS * 1000;
    return true;
  }

  // Is there water at this spot?
  water(x, y, z) { return this.world.get(Math.floor(x), Math.floor(y), Math.floor(z)) === BB.B.WATER; }

  // held = the item in your hand ('cu', 'ag', 'cr' ... decide your powers), has(res) = do you own that ore.
  update(dt, input, held, has) {
    const C = BB.CONFIG, now = BB.now(), W = this.world, b = this.box, A = BB.audio;
    // ---- camera turning ----
    if (input.took('key:v') || input.took('view')) {
      this.firstPerson = !this.firstPerson;
      BB.audio.play('click');
      BB.store.set('bb-view', this.firstPerson ? 'first' : 'third');
    }
    this.camYaw -= input.lookDX * 0.0032;
    // In first person you can look further up and down.
    this.camPitch = BB.util.clamp(this.camPitch + input.lookDY * 0.0028, this.firstPerson ? -1.5 : -0.9, this.firstPerson ? 1.5 : 1.35);
    if (input.wheel) this.camDist = BB.util.clamp(this.camDist + input.wheel * 0.6, 2.5, 10);

    // ---- water: how much of the body is under water (0..1) ----
    // Find the water surface around your body, then how far up your body it reaches.
    let top = -Infinity;
    for (let y = Math.floor(b.y); y <= Math.floor(b.y + b.h); y++) if (this.water(b.x, y + 0.5, b.z)) top = y + 1;
    if (top > -Infinity) while (this.water(b.x, top + 0.5, b.z)) top++;
    const sub = top === -Infinity ? 0 : BB.util.clamp((top - 0.1 - b.y) / b.h, 0, 1);
    const wasIn = this.inWater;
    this.inWater = sub > 0;
    this.swimming = sub >= 0.5;
    if (this.inWater && !wasIn) A.play('splash', Math.min(1, 0.35 + Math.abs(this.vel.y) / 14));
    if (!this.inWater && wasIn) A.play('drip');

    // ---- crouching (hold Shift or C). You stand up only if there is room. ----
    const wantCrouch = !this.frozen && input.crouchHeld() && !this.swimming;
    if (wantCrouch && !this.crouching) A.play('crouch');
    if (wantCrouch) this.crouching = true;
    else if (this.crouching && !W.boxBlocked(b.x, b.y, b.z, b.hw, C.STAND_HEIGHT)) { this.crouching = false; A.play('uncrouch'); }
    b.h = this.crouching ? C.CROUCH_HEIGHT : C.STAND_HEIGHT;

    // ---- sprinting (hold R or double-tap W) ----
    // Only while moving forward, standing up and not swimming. You can start
    // a sprint only on the ground, but you keep it while you are in the air.
    const mv = this.frozen ? { f: 0, s: 0 } : input.move();
    const canSprint = !this.frozen && input.sprintHeld() && mv.f > 0 && !this.crouching && !this.swimming;
    const wasSprinting = this.sprinting;
    this.sprinting = canSprint && (this.sprinting || this.onGround);
    if (this.sprinting && !wasSprinting) A.play('sprint');

    // ---- which way you want to go ----
    const m = mv;
    // Forward = the way the camera looks, flattened onto the ground.
    const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
    const rx = -fz, rz = fx;
    let dx = fx * m.f + rx * m.s, dz = fz * m.f + rz * m.s;
    const len = Math.hypot(dx, dz);
    // Sprinting and the Copper burst do not add up: the faster one wins.
    let speed = C.WALK_SPEED * Math.max(now < this.burstUntil ? C.POWERS.copperBurstSpeed : 1, this.sprinting ? C.SPRINT_SPEED : 1);
    if (this.crouching) speed *= C.CROUCH_SPEED;
    speed *= this.slowed;
    if (this.swimming) speed *= C.WATER.speed;
    if (len > 0) { dx /= Math.max(1, len); dz /= Math.max(1, len); this.yaw = Math.atan2(dx, dz); }
    // In first person your body always faces where you look (also when you walk sideways or back).
    if (this.firstPerson && !this.frozen) this.yaw = Math.atan2(-Math.sin(this.camYaw), -Math.cos(this.camYaw));
    const wantX = dx * speed, wantZ = dz * speed;

    // ---- speeding up and slowing down (momentum) ----
    // Change the speed toward the wanted speed, but only by a limited amount
    // each moment, like a real body that needs time to start and stop.
    const push = (rate) => {
      const ex = wantX - this.vel.x, ez = wantZ - this.vel.z, e = Math.hypot(ex, ez), step = rate * dt;
      // !e = already at that speed (this also makes sure we never divide by zero).
      if (!e || e <= step) { this.vel.x = wantX; this.vel.z = wantZ; } else { this.vel.x += ex / e * step; this.vel.z += ez / e * step; }
    };
    if (this.inWater) {
      push(C.WATER.accel);
    } else if (this.onGround) {
      push(len > 0 ? C.GROUND_ACCEL : C.GROUND_FRICTION);
    } else {
      // In the air you can only steer a little. Let go and you stop moving forward.
      push(len > 0 ? C.AIR_ACCEL : C.AIR_STOP);
      const k = Math.max(0, 1 - C.AIR_DRAG * dt); this.vel.x *= k; this.vel.z *= k;
    }

    // ---- jumping (Silver = double jump) ----
    // Holding jump makes you jump again each time you land. The double jump in
    // the air still needs a new press, so holding never uses it up.
    const pressed = (input.took('key: ') || input.took('jump')) && input.enabled !== false;   // not while the shop is open
    const jump = !this.frozen && (pressed || (this.onGround && !this.inWater && input.jumpHeld()));
    if (jump && !this.swimming) {
      if (this.onGround) { this.vel.y = this.jumpV; this.onGround = false; this.extraJumps = (held === 'ag' && has('ag')) ? 1 : 0; this.glideLeft = C.POWERS.crystalGlideS; A.play('jump'); }
      else if (this.extraJumps > 0 && held === 'ag' && has('ag')) { this.vel.y = this.jumpV; this.extraJumps--; A.play('power'); }
    }

    // ---- gravity, or floating and swimming in water ----
    this.gliding = false;
    if (this.inWater) {
      // Water pushes you up more the deeper you are, so you bob near the
      // surface. It also slows every movement down (drag).
      this.vel.y += C.GRAVITY * (C.WATER.buoyancy * Math.min(1, sub * 1.4) - 1) * dt;
      const drag = Math.exp(-C.WATER.drag * dt);
      this.vel.x *= drag; this.vel.z *= drag;
      this.vel.y *= Math.exp(-C.WATER.dragUp * dt);   // water calms bobbing quickly
      if (!this.frozen && input.jumpHeld()) this.vel.y = Math.min(C.WATER.swimUp, this.vel.y + 16 * dt);
      if (!this.frozen && input.crouchHeld()) this.vel.y = Math.max(-C.WATER.diveDown, this.vel.y - 14 * dt);
      // Swim strokes make a sound now and then.
      if (this.swimming && (len > 0 || input.jumpHeld()) && (this.strokeT += dt) > 0.65) { this.strokeT = 0; A.play('swim'); }
    } else {
      this.vel.y -= C.GRAVITY * dt;
      if (!this.onGround && this.vel.y < 0 && input.jumpHeld() && held === 'cr' && has('cr') && this.glideLeft > 0) {
        this.vel.y = Math.max(this.vel.y, -C.POWERS.crystalGlideFall);
        if (!this.wasGliding) A.play('glide');
        this.glideLeft -= dt; this.gliding = true;
      }
      if (this.vel.y < -C.MAX_FALL) this.vel.y = -C.MAX_FALL;
    }
    this.wasGliding = this.gliding;
    this.moving = len > 0.1 && !this.frozen;

    // ---- knockback from hits ----
    const kbx = this.kb.x, kbz = this.kb.z;
    this.kb.multiplyScalar(Math.max(0, 1 - dt * 3));

    // ---- move and collide ----
    let mx = (this.vel.x + kbx) * dt, my = this.vel.y * dt, mz = (this.vel.z + kbz) * dt;
    // Crouching on the ground: do not walk off an edge (only into air with nothing under it).
    if (this.crouching && this.onGround && !this.inWater) {
      const ground = (x, z) => W.boxBlocked(x, b.y - 0.6, z, b.hw, 0.6);
      if (mx && !ground(b.x + mx, b.z)) { mx = 0; this.vel.x = 0; }
      if (mz && !ground(b.x, b.z + mz)) { mz = 0; this.vel.z = 0; }
      if (mx && mz && !ground(b.x + mx, b.z + mz)) { mx = 0; mz = 0; this.vel.x = this.vel.z = 0; }
    }
    const fallSpeed = -this.vel.y;
    const before = { x: b.x, y: b.y, z: b.z };
    const hit = W.moveBox(b, mx, my, mz);
    // Step up onto half blocks and ramps without jumping.
    if ((hit.x || hit.z) && (this.onGround || this.vel.y <= 0)) {
      const tryBox = { x: before.x, y: before.y, z: before.z, hw: b.hw, h: b.h };
      const up = W.moveBox(tryBox, 0, C.STEP_HEIGHT, 0);
      if (!up.y) {
        W.moveBox(tryBox, mx, 0, mz);
        W.moveBox(tryBox, 0, -C.STEP_HEIGHT, 0);
        const gained = Math.hypot(tryBox.x - before.x, tryBox.z - before.z), had = Math.hypot(b.x - before.x, b.z - before.z);
        if (gained > had + 1e-3 && tryBox.y >= before.y) { b.x = tryBox.x; b.y = tryBox.y; b.z = tryBox.z; hit.x = hit.z = false; }
      }
    }
    // Swimming against a wall with jump held: climb out of the water.
    if ((hit.x || hit.z) && this.inWater && sub < 0.8 && !this.frozen && input.jumpHeld()) this.vel.y = Math.max(this.vel.y, this.jumpV * 0.95);
    if (hit.x) this.vel.x = 0;
    if (hit.z) this.vel.z = 0;
    const wasGround = this.onGround;
    if (hit.y) { if (this.vel.y < 0) this.onGround = true; else if (this.vel.y > 2) A.play('bump'); this.vel.y = 0; }
    else this.onGround = false;
    if (this.onGround) { this.glideLeft = C.POWERS.crystalGlideS; if (this.kb.y) this.kb.y = 0; }

    // ---- landing and footsteps ----
    if (this.onGround && !wasGround && !this.inWater && fallSpeed > 4) {
      A.play('land', Math.min(1, fallSpeed / 22), this.groundBlock());
      this.landDip = Math.min(0.35, fallSpeed * 0.018);
    }
    this.landDip = Math.max(0, this.landDip - dt * 1.2);
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && !this.inWater && hs > 0.8) {
      this.stepT += hs * dt;
      if (this.stepT > 1.7) { this.stepT = 0; A.play('step', this.crouching ? 0.35 : 1, this.groundBlock()); }
    } else this.stepT = 1.2;   // the first step after stopping comes quickly
  }

  // The block under your feet (for footstep sounds).
  groundBlock() { const b = this.box; return this.world.get(Math.floor(b.x), Math.floor(b.y - 0.05), Math.floor(b.z)); }

  // Throw the player (hit by someone). The host decides the strength.
  knock(kx, ky, kz) {
    this.kb.x += kx; this.kb.z += kz;
    this.vel.y = Math.max(this.vel.y, ky);
    this.onGround = false;
  }

  // Place the camera behind the player. There is no first-person view: the
  // camera always stays a little behind you so you can see your character.
  // The camera must never end up inside a block (that would let you see
  // through walls like an X-ray), so we check carefully:
  //  1. the over-the-shoulder shift must not push it into a wall beside you,
  //  2. five rays (the middle and four corners around the lens) look for walls
  //     between your head and the camera; we stop just before the nearest one,
  //  3. a last check makes sure the space around the lens itself is empty.
  // If a wall behind you would push the camera into your head, the camera
  // rises up over you (like a crane). It never swings around you: only your
  // mouse turns the view.
  updateCamera() {
    const b = this.box, W = this.world;
    const head = new THREE.Vector3(b.x, b.y + b.h - 0.2 - this.landDip, b.z);
    const cp = Math.cos(this.camPitch);
    const dir = new THREE.Vector3(Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), Math.cos(this.camYaw) * cp);
    // Sprinting widens the view a little, which makes speed feel faster.
    const fov = BB.CONFIG.FOV + (this.sprinting && this.moving ? BB.CONFIG.SPRINT_FOV : 0);
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * 0.12; this.camera.updateProjectionMatrix(); }
    // ---- FIRST PERSON: the camera sits at your eyes and looks where you aim. ----
    if (this.firstPerson) {
      this.camClose = true;   // your own body is hidden so it does not block the view
      const eye = head.clone().setY(head.y + 0.05);
      this.camera.position.copy(eye);
      this.camera.lookAt(eye.x - dir.x * 10, eye.y - dir.y * 10, eye.z - dir.z * 10);
      this.checkUnderwater();
      return;
    }
    // ---- THIRD PERSON: the camera floats behind you, never inside a block. ----
    const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();
    // 1. Over-the-shoulder: shift right so the crosshair is not hidden by you.
    let side = 0.55;
    const sideHit = W.raycast(head.x, head.y, head.z, right.x, 0, right.z, side + 0.4);
    if (sideHit) side = Math.max(0, sideHit.dist - 0.4);
    const base = head.clone().addScaledVector(right, side);
    // Is any block touching the space around the lens?
    const R = 0.2;
    const inBlock = (p) => {
      for (let i = 0; i < 8; i++) {
        const id = W.get(Math.floor(p.x + (i & 1 ? R : -R)), Math.floor(p.y + (i & 2 ? R : -R)), Math.floor(p.z + (i & 4 ? R : -R)));
        const d = BB.BLOCKS[id];
        if (id && d && d.see && d.ray !== false && id !== BB.B.WATER) return true;
      }
      return false;
    };
    const spot = new THREE.Vector3();
    // How far back can the camera go from this starting point?
    const LENS = 0.25, GAP = 0.3;
    const freeDist = (start, dir) => {
      let dist = this.camDist;
      // 2. Rays from around the lens toward the camera spot.
      for (const [a, c] of [[0, 0], [LENS, LENS], [LENS, -LENS], [-LENS, LENS], [-LENS, -LENS]]) {
        const o = start.clone().addScaledVector(right, a).addScaledVector(up, c);
        const hit = W.raycast(o.x, o.y, o.z, dir.x, dir.y, dir.z, dist + GAP);
        if (hit) dist = Math.min(dist, Math.max(0, hit.dist - GAP));
      }
      // 3. Step closer until the lens is in open space.
      while (dist > 0 && inBlock(spot.copy(start).addScaledVector(dir, dist))) dist = Math.max(0, dist - 0.1);
      return dist;
    };
    // Try the normal spot first, then higher above your head, until the
    // camera fits at least MIN blocks away.
    const MIN = Math.min(2.2, this.camDist);
    let lift = 0, dist = -1;
    const roof = W.raycast(base.x, base.y, base.z, 0, 1, 0, 4.5);
    const maxLift = roof ? Math.max(0, roof.dist - 0.5) : 4;
    for (let l = 0; l <= maxLift + 0.001 && dist < MIN; l += 0.5) {
      const d = freeDist(base.clone().setY(base.y + l), dir);
      if (d > dist + 0.05) { dist = d; lift = l; }
    }
    // Move smoothly between spots, but jump at once if the smooth spot is blocked.
    const ease = (now, want, k) => now === undefined ? want : now + (want - now) * k;
    this.camLift = ease(this.camLift, lift, 0.15);
    this.camNow = this.camNow === undefined || dist < this.camNow ? dist : ease(this.camNow, dist, 0.15);
    const start = base.clone().setY(base.y + this.camLift);
    if (inBlock(spot.copy(start).addScaledVector(dir, this.camNow))) {
      this.camLift = lift; this.camNow = dist;
      start.setY(base.y + lift);
    }
    // Your own character is shown, unless there is no room and it would fill the screen.
    this.camClose = this.camNow < 0.9 && this.camLift < 0.9;
    this.camera.position.copy(start).addScaledVector(dir, this.camNow);
    // Always look at the same aim point, so the crosshair stays steady
    // even when the camera rises over you.
    this.camera.lookAt(base.x - dir.x * 10, base.y - dir.y * 10, base.z - dir.z * 10);
    this.checkUnderwater();
  }

  // Camera under the water surface? Tint the screen blue.
  checkUnderwater() {
    const cam = this.camera.position, cy = Math.floor(cam.y);
    const under = this.water(cam.x, cam.y, cam.z) && (cam.y - cy < 0.85 || this.water(cam.x, cam.y + 1, cam.z));
    if (under !== this.underwater) { this.underwater = under; document.body.classList.toggle('underwater', under); }
  }
};

// =============================================================================
// audio.js — every sound in the game, made with code (no sound files needed),
// plus the background music.
//
// Browsers only allow sound after the player clicks something, so `unlock()`
// is called from the "Enter the lobby" button.
//
// How to use it from the rest of the game:
//   BB.audio.play('jump')                 a sound right here (full volume)
//   BB.audio.play('step', 0.5, block)     quieter, and for a block type
//   BB.audio.at('break', x, y, z, block)  a sound somewhere in the world: the
//                                         further from you, the quieter
// =============================================================================
BB.audio = {
  ctx: null,
  on: true,
  listener: [0, 0, 0],   // where your ears are (set every frame by the lobby / match)

  unlock() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      this.ctx.resume();
      if (!this.bus) {
        // All sound effects go through one volume knob and a "compressor",
        // which stops many sounds at once from getting too loud.
        const c = this.ctx;
        this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -18; this.comp.ratio.value = 4;
        this.comp.connect(c.destination);
        this.bus = c.createGain(); this.bus.gain.value = 1; this.bus.connect(this.comp);
      }
    } catch (_) { this.ctx = null; }
    BB.music.start();
  },

  // ---- the two building blocks of every sound ----------------------------------
  // A beep: frequency f (Hz), length (s), wave shape, volume, slide to f2,
  // and how long to wait before it starts.
  tone(f, len, type = 'square', vol = 0.06, f2, delay = 0) {
    const c = this.ctx; if (!c || !this.on || vol <= 0) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, len / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.bus || c.destination); o.start(t); o.stop(t + len + 0.02);
  },
  // A burst of "noise" (a hiss, like water, wind or footsteps) shaped by a
  // filter that sweeps from frequency f to f2. kind = 'lowpass' (muffled,
  // deep), 'bandpass' (narrow, clicky) or 'highpass' (thin, airy).
  noise(len, vol, f, f2, kind = 'lowpass', q = 0.8, delay = 0) {
    const c = this.ctx; if (!c || !this.on || vol <= 0) return;
    if (!this.noiseBuf) {
      this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + delay;
    const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf;
    flt.type = kind; flt.Q.value = q;
    flt.frequency.setValueAtTime(f, t); flt.frequency.exponentialRampToValueAtTime(f2 || f, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(flt); flt.connect(g); g.connect(this.bus || c.destination);
    src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
  },

  // ---- what blocks are made of --------------------------------------------------
  // Groups blocks by material, so breaking wood sounds different from stone.
  material(block) {
    const B = BB.B;
    if (block === B.GRASS || block === B.LEAVES || block === B.DUSKLEAF) return 'soft';
    if (block === B.SAND || block === B.DIRT) return 'sand';
    if (block === B.PLANKS || block === B.LOG || block === B.COUNTER || block === B.TENT) return 'wood';
    if (block === B.GLASS || block === B.LIGHT || block === B.GEODE || block === B.LUM || block === B.CR || block === B.CRBLOCK) return 'glass';
    if (block === B.CU || block === B.AG || block === B.AU || block === B.CUBLOCK || block === B.AGBLOCK) return 'ore';
    if (block >= B.CUBE && block <= B.HALF) return 'built';
    return 'stone';
  },
  // What a surface sounds like underfoot: [filter frequency, filter type, extra "knock" pitch].
  surface(block) {
    const m = this.material(block);
    if (m === 'soft') return [900, 'lowpass', 0];
    if (m === 'sand') return [1400, 'lowpass', 0];
    if (m === 'wood') return [700, 'bandpass', 170];
    return [2600, 'bandpass', 0];   // stone, bricks and everything hard
  },

  // A sound somewhere in the world: quieter the further away it is, silent
  // past `range` blocks.
  at(name, x, y, z, block, range = 18) {
    const l = this.listener, d = Math.hypot(x - l[0], y - l[1], z - l[2]);
    if (d > range) return;
    this.play(name, Math.pow(1 - d / range, 1.4), block);
  },

  // ---- every sound in the game ----------------------------------------------------
  // k = loudness from 0 to 1. block = which block it is about (if any).
  play(name, k = 1, block) {
    if (!this.ctx || !this.on) return;
    // The same sound many times in a split second (like a whole light bridge
    // appearing at once) plays only once.
    const now = this.ctx.currentTime; this.lastAt = this.lastAt || {};
    if (name !== 'step' && now - (this.lastAt[name] || -1) < 0.045) return;
    this.lastAt[name] = now;
    const T = (f, len, type, vol, f2, d) => this.tone(f, len, type, vol * k, f2, d);
    const N = (len, vol, f, f2, kind, q, d) => this.noise(len, vol * k, f, f2, kind, q, d);
    switch (name) {
      // -- moving around --
      case 'jump': N(0.14, 0.05, 700, 1500, 'bandpass', 1); return T(260, 0.1, 'triangle', 0.025, 360);
      case 'land': {
        const [f, kind] = this.surface(block); k = 0.2 + 0.8 * k;
        this.noise(0.16, 0.14 * k, f * 0.6, f * 0.3, kind, 0.9);
        return this.tone(120, 0.14, 'sine', 0.12 * k, 50);
      }
      case 'step': {
        const [f, kind, knock] = this.surface(block);
        N(0.07, 0.05, f * (0.85 + Math.random() * 0.3), f * 0.6, kind, 1.2);
        if (knock) T(knock * (0.9 + Math.random() * 0.2), 0.05, 'triangle', 0.02);
        return;
      }
      case 'bump': N(0.08, 0.06, 500, 250, 'lowpass', 1); return T(150, 0.08, 'sine', 0.06, 90);     // head hits a ceiling
      case 'sprint': return N(0.3, 0.035, 500, 1700, 'bandpass', 0.7);                               // whoosh as you speed up
      case 'glide': N(0.6, 0.03, 600, 300, 'lowpass', 0.6); return T(700, 0.4, 'sine', 0.012, 900);  // Crystal glide
      case 'crouch': return N(0.1, 0.03, 1800, 900, 'bandpass', 1);
      case 'uncrouch': return N(0.1, 0.025, 900, 1800, 'bandpass', 1);
      case 'fall': N(1.3, 0.09, 500, 120, 'lowpass', 0.7); return T(320, 1.2, 'sine', 0.05, 60);     // falling into the void
      // -- water --
      case 'splash':
        N(0.55, 0.22, 2600, 380, 'lowpass', 0.7);
        N(0.3, 0.08, 900, 500, 'bandpass', 2, 0.05);
        for (let i = 0; i < 3; i++) T(900 + Math.random() * 900, 0.06, 'sine', 0.03, 1600 + Math.random() * 600, 0.08 + i * 0.07 + Math.random() * 0.06);
        return;
      case 'swim': return N(0.32, 0.07, 1200, 350, 'lowpass', 0.8);
      case 'drip': for (let i = 0; i < 4; i++) T(1100 + Math.random() * 800, 0.05, 'sine', 0.025, 1900 + Math.random() * 500, 0.12 + i * 0.19 + Math.random() * 0.12); return;
      // -- mining and building --
      case 'swing': return T(500, 0.06, 'triangle', 0.025, 300);
      case 'tick': {                                         // a crack grows while you mine
        const m = this.material(block);
        if (m === 'wood') return T(180 + Math.random() * 40, 0.05, 'triangle', 0.04);
        if (m === 'soft' || m === 'sand') return N(0.06, 0.04, 1800, 900, 'bandpass', 1);
        if (m === 'glass') return T(1400 + Math.random() * 300, 0.04, 'sine', 0.02);
        return T(220 + Math.random() * 60, 0.05, 'square', 0.022);
      }
      case 'clunk': N(0.06, 0.05, 420, 300, 'bandpass', 2); return T(95, 0.09, 'square', 0.03, 70);   // hitting a block that cannot break
      case 'break': {
        const m = this.material(block);
        if (m === 'wood') { N(0.22, 0.12, 900, 300, 'bandpass', 1.2); return T(170, 0.16, 'triangle', 0.06, 90); }
        if (m === 'soft') return N(0.25, 0.12, 3000, 700, 'lowpass', 0.8);
        if (m === 'sand') return N(0.22, 0.12, 1500, 400, 'lowpass', 0.8);
        if (m === 'glass') { N(0.2, 0.08, 4000, 2000, 'highpass', 0.8); [1568, 2093, 2637].forEach((f, i) => T(f, 0.25, 'sine', 0.025, f * 0.9, i * 0.04)); return; }
        if (m === 'ore') { N(0.2, 0.12, 2400, 800, 'bandpass', 1); T(120, 0.12, 'square', 0.04, 70); return T(1320, 0.2, 'sine', 0.02, 990, 0.03); }
        if (m === 'built') { N(0.12, 0.08, 1600, 600, 'bandpass', 1); return T(320, 0.1, 'triangle', 0.05, 160); }
        N(0.2, 0.13, 2400, 800, 'bandpass', 1); return T(110, 0.14, 'square', 0.04, 60);              // stone
      }
      case 'place': {
        const m = this.material(block);
        N(0.06, 0.06, m === 'wood' ? 700 : 1400, 500, 'bandpass', 1.5);
        return T(m === 'built' ? 180 : 140, 0.08, 'square', 0.04, 100);
      }
      case 'grow': return [523, 659, 784].forEach((f, i) => T(f, 0.3, 'sine', 0.025, f * 1.02, i * 0.06));   // a tree or ore grows back
      case 'bridge': return [660, 880, 1320, 1760].forEach((f, i) => T(f, 0.35, 'sine', 0.03, f * 1.01, i * 0.05));
      case 'fade': return T(1200, 0.3, 'sine', 0.02, 500);   // a light bridge block fades away
      case 'deny': T(240, 0.09, 'triangle', 0.04); return T(170, 0.12, 'triangle', 0.04, undefined, 0.09);   // you cannot do that
      // -- items and the shop --
      case 'pickup': return T(660, 0.08, 'triangle', 0.06, 990);
      case 'pickupOre': T(880, 0.12, 'sine', 0.05); return T(1320, 0.18, 'sine', 0.04, undefined, 0.06);
      case 'buy': T(520, 0.08, 'triangle', 0.06); return T(780, 0.12, 'triangle', 0.06, undefined, 0.08);
      case 'armor': N(0.25, 0.05, 5000, 3000, 'bandpass', 4); T(300, 0.25, 'square', 0.03, 290); return T(600, 0.35, 'triangle', 0.04, undefined, 0.05);
      case 'open': N(0.08, 0.03, 3000, 2000, 'bandpass', 1); return T(440, 0.08, 'triangle', 0.04, 660);
      case 'close': N(0.08, 0.03, 2000, 3000, 'bandpass', 1); return T(660, 0.08, 'triangle', 0.035, 440);
      case 'select': return T(1200, 0.03, 'square', 0.012);
      case 'shape': return T(700, 0.06, 'triangle', 0.035, 950);
      case 'click': return T(1000, 0.03, 'triangle', 0.03);
      case 'page': return N(0.14, 0.04, 3200, 1800, 'bandpass', 0.8);
      case 'notify': return T(880, 0.12, 'sine', 0.018, 990);
      // -- powers --
      case 'power': return T(440, 0.2, 'triangle', 0.06, 1320);
      case 'recharge': return T(300, 0.12, 'triangle', 0.03, 260);
      // -- fighting --
      case 'hit': return T(120, 0.12, 'sawtooth', 0.08, 60);                                       // you got hit
      case 'thwack': N(0.08, 0.08, 1300, 600, 'bandpass', 1.5); return T(210, 0.1, 'triangle', 0.05, 100);   // someone else got hit
      case 'heal': return T(520, 0.3, 'sine', 0.03, 780);
      case 'sip': return [0, 0.45, 0.9].forEach(d => { N(0.16, 0.05, 900, 1700, 'bandpass', 3, d); T(260, 0.09, 'sine', 0.04, 180, d + 0.16); });   // drinking tea
      case 'warm': return [392, 494, 587, 784].forEach((f, i) => T(f, 0.4, 'sine', 0.035, f * 1.01, i * 0.07));                              // the tea works
      case 'reward': return [784, 1175].forEach((f, i) => T(f, 0.18, 'triangle', 0.05, undefined, 0.15 + i * 0.09));                       // a knockout pays
      case 'throw': return N(0.22, 0.09, 700, 2200, 'bandpass', 1.2);
      case 'gust': N(0.5, 0.22, 1800, 260, 'lowpass', 0.8); N(0.4, 0.08, 500, 2600, 'bandpass', 1.5); return T(330, 0.35, 'sine', 0.05, 110);   // a Gust orb bursts
      case 'heartbeat': T(62, 0.12, 'sine', 0.12, 45); return T(58, 0.12, 'sine', 0.09, 42, 0.22);
      case 'ko': return T(300, 0.5, 'sawtooth', 0.07, 60);                                         // you were knocked out
      case 'koOther': return T(420, 0.35, 'triangle', 0.04, 130);
      case 'eliminated': return [392, 330, 262].forEach((f, i) => T(f, 0.3, 'triangle', 0.05, undefined, i * 0.18));
      case 'respawn': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.25, 'sine', 0.035, undefined, i * 0.07)); return N(0.5, 0.03, 1500, 5000, 'bandpass', 1);
      // -- Beacons --
      case 'beacon': return T(880, 0.15, 'triangle', 0.05, 440);
      case 'shield': T(990, 0.6, 'sine', 0.03, 1050); return T(1480, 0.6, 'sine', 0.02, 1560, 0.05);
      case 'upgrade': return [440, 660, 880, 1320].forEach((f, i) => T(f, 0.45, 'sine', 0.035, f * 1.01, i * 0.09));
      case 'alarm': return [0, 0.22, 0.44].forEach(d => { T(988, 0.1, 'triangle', 0.07, 740, d); });   // someone is near your Beacon
      case 'broken': return T(200, 0.9, 'sawtooth', 0.08, 40);
      // -- the match --
      case 'teleport': N(0.6, 0.06, 300, 3000, 'bandpass', 2); return T(200, 0.6, 'sine', 0.04, 1200);
      case 'count': return T(600, 0.1, 'triangle', 0.06);
      case 'go': return T(900, 0.4, 'triangle', 0.08, 1400);
      case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.25, 'triangle', 0.07, undefined, i * 0.14)); return;
      case 'lose': return [523, 440, 349, 262].forEach((f, i) => T(f, 0.35, 'triangle', 0.05, undefined, i * 0.22));
      case 'cancel': T(330, 0.15, 'triangle', 0.05); return T(262, 0.25, 'triangle', 0.05, undefined, 0.15);
      // -- the lobby --
      case 'enter': return [523, 659, 784].forEach((f, i) => T(f, 0.3, 'sine', 0.04, undefined, i * 0.1));
      case 'queue': T(600, 0.1, 'sine', 0.05); return T(900, 0.15, 'sine', 0.05, undefined, 0.1);
      case 'unqueue': T(900, 0.1, 'sine', 0.05); return T(600, 0.15, 'sine', 0.05, undefined, 0.1);
      // -- nature (see ambient below) --
      case 'bird': {
        const f = 2200 + Math.random() * 1200, n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) T(f, 0.07, 'sine', 0.012, f * (1.2 + Math.random() * 0.3), i * 0.11);
        return;
      }
      case 'cricket': for (let i = 0; i < 4; i++) T(4300, 0.03, 'sine', 0.006, undefined, i * 0.06); return;
      case 'crackle': for (let i = 0; i < 3; i++) N(0.025, 0.05, 2500 + Math.random() * 2000, 1500, 'bandpass', 3, Math.random() * 0.3); return;
      case 'water': return N(0.5, 0.025, 700, 400, 'lowpass', 2);
      case 'wind': return N(2.5, 0.02, 300, 600, 'bandpass', 0.6);
    }
  },

  // Footsteps of OTHER players near you (o = anything to keep a timer on).
  remoteSteps(o, dt, x, y, z, moving, sprinting, world) {
    if (!moving) { o.stepT = 0; return; }
    o.stepT = (o.stepT || 0) + dt;
    if (o.stepT < (sprinting ? 0.27 : 0.38)) return;
    o.stepT = 0;
    const below = world.get(Math.floor(x), Math.floor(y - 0.1), Math.floor(z));
    if (below && below !== BB.B.WATER) this.at('step', x, y, z, below, 14);
  },

  // ---- background nature sounds -----------------------------------------------------
  // Called every frame by the lobby and the match: birds by day, crickets at
  // night, a crackle near a campfire, a burble near water, and soft wind.
  ambient(dt, world, night) {
    if (!this.ctx || !this.on) return;
    this.ambT = (this.ambT || 0) - dt;
    if (this.ambT > 0) return;
    this.ambT = 0.4;
    const [x, y, z] = this.listener, B = BB.B;
    if (Math.random() < 0.05 * (1 - night)) this.play('bird', 0.6 + Math.random() * 0.4);
    if (Math.random() < 0.12 * night) this.play('cricket', 0.5 + Math.random() * 0.5);
    if (Math.random() < 0.015) this.play('wind');
    // Look around you for a campfire or water (only a few cells per check).
    let fire = 99, water = 99;
    for (let i = 0; i < 40; i++) {
      const dx = Math.floor(Math.random() * 13) - 6, dy = Math.floor(Math.random() * 5) - 3, dz = Math.floor(Math.random() * 13) - 6;
      const id = world.get(Math.floor(x) + dx, Math.floor(y) + dy, Math.floor(z) + dz), d = Math.hypot(dx, dy, dz);
      if (id === B.FIREPIT) fire = Math.min(fire, d); else if (id === B.WATER) water = Math.min(water, d);
    }
    if (fire < 7 && Math.random() < 0.7) this.play('crackle', 1 - fire / 7);
    if (water < 7 && Math.random() < 0.3) this.play('water', 1 - water / 7);
  },
};

// =============================================================================
// MUSIC — background music composed by code while you play (original, no
// music files). There are several SONGS, each with its own key, chords,
// speed and rhythm. Every couple of minutes the music moves on to another
// song, so it never gets stale.
//
// Each song has layers that join in as things get more exciting:
//   level 0 (title and lobby): soft chords, a deep bass, gentle bells, a shaker
//   level 1 (a match):         + a soft kick drum and a rippling arpeggio
//   level 2 (the final fight): + a light snare and a brighter sound
// Everything goes through a soft filter so it never sounds harsh.
// Press M (or the note button) to turn the music off or on.
// =============================================================================
BB.music = {
  VOLUME: 0.3,         // how loud the music is next to the sound effects (0..1)
  SONG_CHORDS: 24,     // chords per song before switching (about 2 minutes)
  // Notes are MIDI numbers (60 = middle C). chords: the bass note first, then
  // the chord. scale: notes the bells and arpeggio may use. arp: which chord
  // notes the arpeggio plays, in order (one per step). bpm: speed.
  SONGS: [
    { name: 'Drift', bpm: 84, chords: [[36, 55, 64, 71], [33, 52, 60, 67], [29, 57, 64, 69], [31, 55, 59, 64]],
      scale: [72, 74, 76, 79, 81, 84, 86, 88], arp: [0, 1, 2, 1, 2, 0, 1, 2], wave: 'triangle' },
    { name: 'Ember', bpm: 92, chords: [[33, 57, 60, 64, 71], [29, 53, 57, 60, 64], [36, 55, 60, 64, 67], [31, 55, 59, 62, 67]],
      scale: [69, 72, 74, 76, 79, 81, 84, 86], arp: [0, 2, 1, 3, 0, 2, 1, 3], wave: 'triangle' },
    { name: 'Skyline', bpm: 96, chords: [[38, 57, 60, 65, 72], [40, 55, 59, 64, 67], [41, 57, 60, 64, 69], [40, 55, 59, 64, 71]],
      scale: [74, 76, 77, 79, 81, 84, 86, 88], arp: [0, 1, 2, 3, 2, 1, 0, 2], wave: 'sine' },
    { name: 'Glow', bpm: 88, chords: [[40, 55, 59, 62, 66], [36, 55, 59, 64, 67], [43, 55, 59, 62, 67], [38, 54, 57, 62, 64]],
      scale: [71, 74, 76, 78, 79, 83, 86, 88], arp: [0, 1, 3, 1, 2, 1, 3, 1], wave: 'triangle' },
    { name: 'Crystal', bpm: 100, chords: [[41, 57, 60, 64, 67], [43, 55, 59, 62, 69], [45, 57, 60, 64, 67], [40, 55, 59, 64, 71]],
      scale: [72, 76, 77, 79, 81, 84, 88, 89], arp: [2, 1, 0, 1, 3, 1, 0, 1], wave: 'sine' },
  ],
  started: false,
  on: true,
  level: 0,

  start() {
    const c = BB.audio.ctx;
    if (!c || this.started) return;
    this.started = true;
    this.on = BB.store.get('bb-music') !== 'off';
    // Sound path: notes -> soft filter -> (dry + echo) -> music volume -> speakers.
    this.out = c.createGain(); this.out.gain.value = 0.0001; this.out.connect(c.destination);
    this.soft = c.createBiquadFilter(); this.soft.type = 'lowpass'; this.soft.frequency.value = 2000; this.soft.Q.value = 0.5;
    this.soft.connect(this.out);
    // A gentle echo makes everything sound like it is in a big open space.
    this.echo = c.createDelay(2);
    const fb = c.createGain(); fb.gain.value = 0.3;
    const wet = c.createGain(); wet.gain.value = 0.25;
    this.soft.connect(this.echo); this.echo.connect(fb); fb.connect(this.echo); this.echo.connect(wet); wet.connect(this.out);
    this.song = Math.floor(Math.random() * this.SONGS.length);
    this.useSong(this.song);
    this.chord = 0; this.chordsPlayed = 0; this.step = 0;
    this.nextStep = c.currentTime + 0.3;
    // Plan the next notes a little ahead of time, so they play exactly on time.
    this.timer = setInterval(() => this.plan(), 150);
    document.addEventListener('visibilitychange', () => this.fade());
    this.fade();
  },
  useSong(i) {
    const s = this.SONGS[i];
    this.stepS = 60 / s.bpm / 2;   // one step = half a beat
    if (this.echo) this.echo.delayTime.value = this.stepS * 3;
  },
  // How exciting the music should be: 0 = calm, 1 = match, 2 = final fight.
  setLevel(n) {
    if (n === this.level) return;
    this.level = n;
    const c = BB.audio.ctx;
    if (c && this.soft) this.soft.frequency.setTargetAtTime(n >= 2 ? 2800 : n === 1 ? 2300 : 2000, c.currentTime, 2);
  },
  // Move on to another song (a different one from now).
  nextSong() {
    let n = this.song;
    while (n === this.song && this.SONGS.length > 1) n = Math.floor(Math.random() * this.SONGS.length);
    this.song = n; this.useSong(n); this.chord = 0; this.chordsPlayed = 0;
  },
  // Fade the music in or out (out while it is switched off or the game is hidden).
  fade() {
    const c = BB.audio.ctx; if (!c || !this.out) return;
    const want = this.on && !document.hidden ? this.VOLUME : 0.0001;
    this.out.gain.cancelScheduledValues(c.currentTime);
    this.out.gain.setTargetAtTime(want, c.currentTime, want > 0.01 ? 1.5 : 0.3);
  },
  toggle() {
    this.on = !this.on;
    BB.store.set('bb-music', this.on ? 'on' : 'off');
    this.fade();
    return this.on;
  },
  hz: (n) => 440 * Math.pow(2, (n - 69) / 12),
  // One note. Fades in over `rise` seconds; with `fall` it holds and then fades
  // out over the last `fall` seconds (smooth chords), without it it starts
  // fading right away (like a bell or a plucked string).
  note(n, t, len, vol, type, rise, fall) {
    const c = BB.audio.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = this.hz(n);
    o.detune.value = (Math.random() - 0.5) * 8;   // a tiny bit out of tune sounds warmer
    g.gain.setValueAtTime(0.0001, t);
    if (fall) {
      g.gain.linearRampToValueAtTime(vol, t + rise);
      g.gain.setValueAtTime(vol, t + Math.max(rise, len - fall));
      g.gain.linearRampToValueAtTime(0, t + len);
    } else {
      g.gain.exponentialRampToValueAtTime(vol, t + rise);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    }
    o.connect(g); g.connect(this.soft); o.start(t); o.stop(t + len + 0.1);
  },
  // Drums, made from short sounds too.
  kick(t, vol) {
    const c = BB.audio.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.35);   // skips the echo, so it stays tight
  },
  hiss(t, len, vol, f, kind) {
    const c = BB.audio.ctx, A = BB.audio;
    if (!A.noiseBuf) A.noise(0.01, 0.0001, 1000);   // makes the shared noise sample
    if (!A.noiseBuf) return;
    const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    src.buffer = A.noiseBuf; flt.type = kind; flt.frequency.value = f; flt.Q.value = 0.9;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(flt); flt.connect(g); g.connect(this.out); src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
  },
  plan() {
    const c = BB.audio.ctx;
    if (!c || document.hidden || !this.on) {   // paused: skip ahead quietly
      if (c) this.nextStep = Math.max(this.nextStep, c.currentTime + 0.3);
      return;
    }
    const ahead = c.currentTime + 0.8, L = this.level;
    while (this.nextStep < ahead) {
      const t = this.nextStep, song = this.SONGS[this.song], s = this.step % 16, ch = song.chords[this.chord];
      const chordLen = this.stepS * 16;
      // Start of a chord (every 16 steps = 2 bars): pad + bass.
      if (s === 0) {
        for (const n of ch.slice(1)) this.note(n, t, chordLen + 1.5, 0.022, 'triangle', 1.2, 1.5);
        this.note(ch[0] + 12, t, chordLen + 1, 0.05, 'sine', 0.6, 1);
      }
      // Bass: a little walking pattern (root, fifth, octave) on the beats.
      if (s % 4 === 0 && s > 0) this.note(ch[0] + 12 + [0, 7, 12, 7][s / 4], t, this.stepS * 3, 0.035, 'sine', 0.03);
      // Shaker: very quiet ticks, a little louder on the off-beats.
      if (s % 2 === 1 || L >= 2) this.hiss(t, 0.05, (s % 2 ? 0.018 : 0.01) * (L ? 1 : 0.6), 7000, 'highpass');
      if (L >= 1) {
        // Kick drum on the 1 and the 3 (soft, more a heartbeat than a thump).
        if (s % 8 === 0 || (L >= 2 && s % 8 === 6 && Math.random() < 0.5)) this.kick(t, s % 8 === 0 ? 0.16 : 0.09);
        // Arpeggio: the chord's notes one after another, an octave up.
        const notes = ch.slice(1), n = notes[song.arp[s % 8] % notes.length] + 12;
        if (Math.random() < (L >= 2 ? 0.95 : 0.8)) this.note(n, t, this.stepS * 2.5, 0.016, song.wave, 0.01);
      }
      // Light snare on 2 and 4 in the final fight.
      if (L >= 2 && s % 8 === 4) this.hiss(t, 0.12, 0.035, 1800, 'bandpass');
      // Bells: a little tune that wanders, more often in calm moments.
      if (s % 2 === 0 && Math.random() < (L ? 0.18 : 0.3)) {
        this.bell = Math.max(0, Math.min(song.scale.length - 1, (this.bell ?? 3) + Math.floor(Math.random() * 5) - 2));
        this.note(song.scale[this.bell], t, 2.2, 0.024, 'sine', 0.02);
        this.note(song.scale[this.bell] + 12, t, 1, 0.005, 'sine', 0.02);   // faint shimmer on top
      }
      this.nextStep += this.stepS;
      this.step++;
      if (this.step % 16 === 0) {
        this.chord = (this.chord + 1) % song.chords.length;
        if (++this.chordsPlayed >= this.SONG_CHORDS && this.chord === 0) this.nextSong();
      }
    }
  },
};

// =============================================================================
// room.js — the ROOM: how players' games talk to each other.
//
// A room knows who is here, shares everybody's state and passes messages on.
// It does not know HOW the messages travel: that is the "wire". The normal
// version connects windows on this computer (net.js), the IU Arena version uses
// Arena's room (tools/arena/arena.js).
//
// The commands (the "room" interface):
//   emit(topic, data)        send a message to everyone (you hear your own too)
//   on(topic, fn)            listen for messages on a topic
//   presence(patch)          share YOUR current state (name, position, requests)
//   peers()                  everyone here now, with their shared state
//   onPeers(fn)              be told when someone joins, leaves or changes
//   join(name)               enter a separate named room (one per match)
//   leave()                  leave a named room
// =============================================================================
(function () {
  const TAB_ID = BB.util.id(16);
  const silentWire = () => ({ send() {}, close() {} });

  class LocalRoom {
    // makeWire(name, receive) opens the "wire" that carries the messages between
    // players: { send(message), close() }. It calls receive(message) for every
    // message that arrives. Without a wire you are alone in the room.
    constructor(name, makeWire, id) {
      this.name = name;
      this.id = id || TAB_ID;            // who I am in this room
      this.mine = {};                    // my presence
      this.others = new Map();           // peer -> { presence, updatedAt, seen }
      this.topics = new Map();           // topic -> Set of handlers
      this.peerFns = new Set();
      this.snap = Object.freeze([]);
      this.pendingChange = { joined: [], left: [], updated: [] };
      this.makeWire = makeWire || silentWire;
      this.alive = false; this.paused = false;
      this.open();
      this.rebuild(true);
    }
    open() {
      this.ch = this.makeWire(this.name, m => this.recv(m));
      this.alive = true; this.paused = false;
      this.post({ t: 'hello' });
      this.sendPresence();
      this.hb = setInterval(() => { this.sendPresence(); this.expire(); }, 1000);
    }
    // The page is put away (for example with the browser's Back button), and shown again later.
    pause() {
      if (!this.alive) return;
      this.post({ t: 'bye' });
      this.alive = false; this.paused = true; clearInterval(this.hb); this.ch.close();
    }
    resume() { if (this.paused) this.open(); }
    post(m) { if (this.alive) { m.from = this.id; try { this.ch.send(m); } catch (_) {} } }
    sendPresence() { this.post({ t: 'pres', p: this.mine }); }
    recv(m) {
      if (!m || m.from === this.id) return;
      if (m.t === 'hello') { this.sendPresence(); return; }
      if (m.t === 'bye') { if (this.others.delete(m.from)) { this.pendingChange.left.push(m.from); this.rebuild(); } return; }
      if (m.t === 'pres') {
        const had = this.others.get(m.from);
        this.others.set(m.from, { presence: Object.freeze(m.p || {}), updatedAt: Date.now(), seen: Date.now() });
        (had ? this.pendingChange.updated : this.pendingChange.joined).push(m.from);
        this.rebuild();
        return;
      }
      if (m.t === 'ev') this.deliver(m.topic, m.data, m.from);
    }
    deliver(topic, data, from) {
      const fns = this.topics.get(topic); if (!fns) return;
      const me = from === this.id;
      const msg = { topic, data, peer: from, by: null, isMe: me, sameTab: me, kind: 'viewer', guest: false };
      for (const f of fns) { try { f(msg); } catch (e) { console.error(e); } }
    }
    expire() {
      const now = Date.now();
      // Browsers slow down timers in background tabs (to once a minute after a while),
      // so a quiet tab is only dropped after 90 s. Closing a tab says "bye" at once.
      for (const [p, o] of this.others) if (now - o.seen > 90000) { this.others.delete(p); this.pendingChange.left.push(p); this.rebuild(); }
    }
    rebuild(first) {
      const list = [{ peer: this.id, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: Object.freeze({ ...this.mine }), updatedAt: Date.now() }];
      for (const [p, o] of this.others) list.push({ peer: p, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: o.presence, updatedAt: o.updatedAt });
      this.snap = Object.freeze(list);
      if (first) this.pendingChange.joined.push(this.id);
      if (this.flushT) return;
      this.flushT = setTimeout(() => {
        this.flushT = null;
        const ch = this.pendingChange; this.pendingChange = { joined: [], left: [], updated: [] };
        const pick = ids => this.snap.filter(p => ids.includes(p.peer));
        const change = { peers: this.snap, joined: pick(ch.joined), left: ch.left.map(peer => ({ peer })), updated: pick(ch.updated) };
        for (const f of this.peerFns) { try { f(change); } catch (e) { console.error(e); } }
      }, 0);
    }
    // ---- the room interface ----
    emit(topic, data) {
      this.post({ t: 'ev', topic, data });
      setTimeout(() => this.deliver(topic, data, this.id), 0);   // you hear your own messages too
      return Promise.resolve();
    }
    on(topic, fn) {
      if (!this.topics.has(topic)) this.topics.set(topic, new Set());
      this.topics.get(topic).add(fn);
      return () => this.topics.get(topic).delete(fn);
    }
    presence(patch) {
      for (const k in patch) { if (patch[k] === null) delete this.mine[k]; else this.mine[k] = patch[k]; }
      if (!this.presT) this.presT = setTimeout(() => { this.presT = null; this.sendPresence(); }, 33);
      this.rebuild();
      return Promise.resolve();
    }
    peers() { return this.snap; }
    onPeers(fn) { this.peerFns.add(fn); setTimeout(() => fn({ peers: this.snap, joined: this.snap, left: [], updated: [] }), 0); return () => this.peerFns.delete(fn); }
    connected() { return true; }
    onConnection(fn) { setTimeout(() => fn(true), 0); return () => {}; }
    join(name) { return Promise.resolve(new LocalRoom(name, this.makeWire)); }
    leave() {
      this.pause(); this.paused = false;
      this.topics.clear(); this.peerFns.clear();
      BB.net._locals = BB.net._locals.filter(r => r !== this);
      return Promise.resolve();
    }
  }

  BB.net = {
    mode: 'offline',      // 'online' | 'local' | 'offline'
    offlineText: 'Matches can\'t start here: this browser can\'t connect to other players.',   // shown on the pads while offline
    titleText: () => '',  // the note on the title screen
    room: null,           // the lobby room (everyone)
    canHost: false,       // may this player run a match (send messages)?
    myPeer: TAB_ID,
    LocalRoom,
    droppedAt: 0,         // when my connection was last lost (0 = never)
    _locals: [],

    // Connect to the lobby room. net.js or the Arena version replaces this.
    async connect() { this.room = new LocalRoom('lobby'); this.canHost = true; return this.room; },

    async joinMatchRoom(name) {
      if (name.startsWith('m-solo')) return new LocalRoom(name, silentWire, this.myPeer);   // practice: nobody else is there
      const r = await this.room.join(name);
      if (r instanceof LocalRoom) this._locals.push(r);
      return r;
    },
  };

  // The browser's Back and Forward buttons can put the page away and show it again later.
  // Say goodbye when that happens, and come back in without loading the page again.
  addEventListener('pagehide', () => { for (const r of BB.net._locals) r.pause(); });
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    for (const r of BB.net._locals) r.resume();
    if (BB.game) BB.game.cameBack();
  });
})();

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
      this.startAt = BB.today() + (info.practice ? 0 : C.COUNTDOWN_S * 1000);   // practice starts right away
      this.gen = from ? (from.hostGen || 0) + 1 : 0;   // how many times this match has changed host

      if (from) this.takeOver(from, fresh);
      this.unsub = room.onPeers(ch => this.onPeers(ch.peers));
      this.timer = setInterval(() => this.tick(), C.NET.HOST_TICK_MS);
      console.log('[host] match', info.id, 'fairness check:', this.fair.ok ? 'PASSED' : 'FAILED', this.fair.counts[0]);
    }

    // Continue a match whose host left, from what this player's screen knows.
    takeOver(mc, fresh) {
      const now = BB.today();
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
      this.lastFlush = BB.today();
    }
    // Send old events again to a player who missed some.
    replay(peer, need) {
      const now = BB.today(), r = this.replayed[peer];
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
      const now = BB.today();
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
      if (type === 'dig') { p.dig = { x: n(a[0]), y: n(a[1]), z: n(a[2]), at: BB.today() }; return; }   // starts breaking a tough block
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
      const now = BB.today();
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
      this.respawns.set(BB.util.key(x, y, z), { x, y, z, id, at: BB.today() + s * 1000 / faster });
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
      const t = this.players[slot], now = BB.today();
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
      t.hp = Math.max(0, t.hp - dmg); t.lastHitBy = p.slot; t.lastHitAt = t.lastDamageAt = BB.today();
      this.push(['hit', t.slot, +kx.toFixed(2), +ky.toFixed(2), +kz.toFixed(2), p.slot]);
      this.push(['hp', t.slot, t.hp]);
      this.stopDrink(t);
      if (t.hp <= 0) this.ko(t, p.slot, 'hit');
    }

    // Gust orb: throw it in the direction (dx, dy, dz).
    throwGust(p, dx, dy, dz) {
      const now = BB.today(), G = C.GUST, l = Math.hypot(dx, dy, dz);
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
      p.drink = BB.today(); this.push(['drink', p.slot, 1]);
    }
    stopDrink(p) { if (p.drink) { p.drink = 0; this.push(['drink', p.slot, 0]); } }

    hitBeacon(p, slot) {
      const b = this.beacons[slot], now = BB.today();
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
      if (g.shield) { b.shield = C.BEACON_SHIELD_HP; b.shieldUntil = BB.today() + C.BEACON_SHIELD_S * 1000; this.push(['bcn', p.team, b.hp, b.shield, 0, -1]); }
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
      this.bridges.push({ cells, at: BB.today() + C.LIGHT_BRIDGE_LIFE_S * 1000 });
    }

    onVoid(p) {
      if (!p.alive) return;
      const by = BB.today() - p.lastHitAt < 8000 ? p.lastHitBy : -1;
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
      if (out) p.out = true; else p.respawnAt = BB.today() + C.RESPAWN_DELAY_S * 1000;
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
      const now = BB.today();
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

// =============================================================================
// lobby.js — walking around the LOBBY with other real players, and
// MATCHMAKING: step on a mode's pad to queue. When enough players are queued
// for that mode (2 for Duels, 4 for Normal and Doubles), a 15-second countdown starts, then everyone teleports to their island.
//
// How matchmaking works without a separate server:
//  - Everyone shares "I am queued for <mode> since <time>" in their presence.
//  - Every screen sorts the queue of a mode the same way. The first 2 (Duels)
//    or 4 (Normal, Doubles) form a match. In Doubles the first two are one team.
//  - The first of those who is allowed to host becomes the LEADER: it sends
//    a 'mm' message with the match id, the mode, the seed and the players, and runs
//    the host for that match. Extra players stay queued for the next match.
// =============================================================================
(function () {
  const C = BB.CONFIG;

  BB.Lobby = class {
    constructor(game) {
      this.game = game;
      this.room = BB.net.room;
      this.scene = new THREE.Scene();
      this.sky = new BB.Sky(this.scene, { extent: 40, fogNear: 120, fogFar: 320 });
      this.sky.addFireflies([{ x: 0.5, z: 0.5, r: 21 }], 70);   // fireflies at night
      this.world = new BB.World();
      this.map = BB.buildLobby(this.world, this.scene, this.sky);
      this.view = new BB.WorldView(this.world, this.scene);
      this.player = new BB.LocalPlayer(this.world, game.camera);
      this.player.teleport(...this.map.spawn, Math.PI);
      this.me = game.profile;
      this.avatar = BB.makeAvatar({ body: this.me.body, color: this.me.color, team: 0xffffff });
      this.scene.add(this.avatar);
      this.others = new Map();     // peer -> { av, target, name }
      this.queued = false; this.queuedAt = 0;
      this.queueMode = 'normal';   // which mode I queue for
      this.pending = null;         // the match we are counting down to
      this.onPadPrev = null;
      this.lastPos = 0;
      // Parkour trophies: how many times I have claimed one (kept on this device).
      this.trophies = Math.max(0, parseInt(BB.store.get('bb-trophies'), 10) || 0);
      this.wins = BB.stats.total();
      this.trophyArmed = true;     // false after a claim, until you climb down again
      this.unsubs = [
        this.room.onPeers(ch => this.onPeers(ch)),
        this.room.on('mm', m => this.onMatchmake(m)),
      ];
      this.share();
    }

    // Tell everyone who I am and where I stand.
    share(extra) {
      const b = this.player.box, r = v => Math.round(v * 100) / 100;
      this.room.presence(Object.assign({
        n: this.me.name, c: this.me.color, b: this.me.body,
        p: [r(b.x), r(b.y), r(b.z), r(this.player.yaw)],
        a: (this.player.moving ? 1 : 0) | (this.player.crouching ? 2 : 0) | (this.player.swimming ? 4 : 0) | (this.player.sprinting ? 8 : 0),
        st: this.pending ? 'starting' : this.queued ? 'queue' : 'idle',
        qa: this.queued ? this.queuedAt : null,
        qm: this.queued ? this.queueMode : null,
        ch: BB.net.canHost ? 1 : 0,
        tr: this.trophies,
        wn: this.wins,     // [wins, matches], for the list in the stats screen
      }, extra || {}));
    }

    // Join the queue of a mode (or switch to it), and leave it again.
    joinQueue(mode = 'normal', at) {
      if (this.pending || !BB.openMode(mode) || (this.queued && this.queueMode === mode)) return;
      // Nobody else can ever join here, so say so instead of letting you wait forever.
      if (BB.net.mode === 'offline') { BB.hud.toast(BB.net.offlineText); BB.audio.play('deny'); return; }
      this.queued = true; this.queueMode = mode; this.queuedAt = at || Date.now();
      BB.audio.play('queue');
      this.share();
    }
    leaveQueue() {
      if (this.queued) BB.audio.play('unqueue');
      this.queued = false; this.share();
      BB.hud.queue(null);
    }

    // Players who are online in the lobby.
    onPeers(ch) {
      const seen = new Set();
      for (const peer of ch.peers) {
        if (peer.sameTab) continue;
        const pr = peer.presence || {};
        if (pr.st === 'match') continue;   // away in a match
        if (!pr.n || !Array.isArray(pr.p) || pr.p.length < 4 || !pr.p.every(Number.isFinite)) continue;
        seen.add(peer.peer);
        let o = this.others.get(peer.peer);
        const name = BB.util.cleanName(pr.n) || 'Player';
        const color = /^#[0-9a-f]{6}$/i.test(pr.c) ? pr.c : '#8a86a8';
        const tr = Number.isInteger(pr.tr) && pr.tr > 0 ? Math.min(pr.tr, 99999) : 0;
        // Someone else just claimed the trophy: let everyone know.
        if (o && tr > o.tr && this.game.current === this) { BB.hud.toast(name + ' claimed a parkour trophy!'); BB.audio.play('notify'); }
        if (!o || o.name !== name || o.color !== color || o.body !== pr.b || o.tr !== tr) {
          if (o) { this.scene.remove(o.av); BB.disposeAvatar(o.av); }
          o = { av: BB.makeAvatar({ body: pr.b === 'round' ? 'round' : 'blocky', color, team: 0xffffff, name: tr ? name + ' 🏆' + tr : name }), name, color, body: pr.b, tr, target: pr.p };
          o.av.position.set(pr.p[0], pr.p[1], pr.p[2]);
          this.scene.add(o.av); this.others.set(peer.peer, o);
        }
        o.wins = Array.isArray(pr.wn) && pr.wn.length === 2 && pr.wn.every(v => Number.isInteger(v) && v >= 0 && v < 1e7) ? pr.wn : [0, 0];
        o.target = pr.p; o.moving = !!(pr.a & 1); o.crouching = !!(pr.a & 2); o.swimming = !!(pr.a & 4); o.sprinting = !!(pr.a & 8);
      }
      for (const [peer, o] of this.others) if (!seen.has(peer)) { this.scene.remove(o.av); BB.disposeAvatar(o.av); this.others.delete(peer); }
      this.updateQueue();
    }

    // Everyone in the queue of a mode (or of all modes), sorted the same way on every screen.
    queueList(mode) {
      return this.room.peers()
        .filter(p => p.presence && p.presence.st === 'queue' && typeof p.presence.qa === 'number' && (!mode || (p.presence.qm || 'normal') === mode))
        .sort((a, b) => (a.presence.qa - b.presence.qa) || (a.peer < b.peer ? -1 : 1));
    }

    updateQueue() {
      const away = this.game.current !== this && !!this.game.current;   // I am in a match: count everyone
      const here = this.room.peers().filter(p => p.presence && p.presence.n && (away || p.presence.st !== 'match')).length;
      BB.hud.lobbyCount(here);
      if (this.pending) return;
      if (!this.queued) return;
      const M = BB.openMode(this.queueMode), N = M.n, title = M.name + ' (' + M.tag + ')';
      const q = this.queueList(M.id);
      const pos = q.findIndex(p => p.sameTab);
      if (pos < 0) return;
      const group = q.slice(0, N);
      // Doubles: who would be my partner right now?
      const mate = pos < N && group.find((p, i) => i !== pos && BB.teamOf(M.id, i) === BB.teamOf(M.id, pos));
      const pair = BB.teamSize(M.id) > 1 && pos < N ? ' · ' + (mate ? 'your partner: ' + (BB.util.cleanName(mate.presence.n) || 'Player') : 'the next player is your partner') : '';
      if (pos >= N) BB.hud.queue(title + ' · match full, you are next in line (' + (pos - N + 1) + ')');
      else BB.hud.queue(title + ' · waiting for players ' + Math.min(q.length, N) + '/' + N + pair);
      // Am I the leader of a full group? Then start the match.
      if (group.length === N && pos < N) {
        const leader = group.find(p => p.presence.ch);
        if (!leader) { BB.hud.queue(title + ' · someone who can host must join this queue'); return; }
        if (leader.sameTab && !this.leading) this.startMatch(group, M.id);
      }
    }

    startMatch(group, mode) {
      this.leading = true;
      const info = {
        id: BB.util.id(10), mode,
        seed: Math.floor(Math.random() * 2147483647),
        host: BB.net.myPeer,
        players: group.map((p, slot) => ({
          peer: p.peer, slot,
          name: BB.util.cleanName(p.presence.n) || 'Player' + (slot + 1),
          color: /^#[0-9a-f]{6}$/i.test(p.presence.c) ? p.presence.c : '#8a86a8',
          body: p.presence.b === 'round' ? 'round' : 'blocky',
        })),
      };
      this.room.emit('mm', info).catch(() => { this.leading = false; });
      // Messages can get lost: repeat it until everyone shows they are starting.
      this.mmRepeat = setInterval(() => {
        const peers = this.room.peers();
        const waiting = info.players.some(pl => { const p = peers.find(q => q.peer === pl.peer); return p && p.presence && p.presence.mid !== info.id; });
        if (waiting) this.room.emit('mm', info).catch(() => {}); else clearInterval(this.mmRepeat);
      }, 1500);
      setTimeout(() => clearInterval(this.mmRepeat), C.COUNTDOWN_S * 1000);
    }

    // Is this match message well-formed? Other players' messages are never
    // trusted as they are: anything odd is refused or cleaned up.
    checkMatch(d, sender) {
      if (!d || typeof d.id !== 'string' || !/^[a-z0-9]{4,16}$/.test(d.id) || !Number.isInteger(d.seed)) return null;
      const mode = BB.openMode(d.mode === undefined ? 'normal' : d.mode);
      if (!mode || !Array.isArray(d.players) || d.players.length !== mode.n) return null;
      if (!d.players.every((p, i) => p && p.slot === i && typeof p.peer === 'string')) return null;
      if (new Set(d.players.map(p => p.peer)).size !== d.players.length) return null;
      // Only a player of that match may start it, and that player hosts it.
      if (d.host !== sender || !d.players.some(p => p.peer === sender)) return null;
      return { id: d.id, mode: mode.id, seed: d.seed, host: d.host, players: d.players.map((p, slot) => ({
        peer: p.peer, slot,
        name: BB.util.cleanName(p.name) || 'Player' + (slot + 1),
        color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#8a86a8',
        body: p.body === 'round' ? 'round' : 'blocky',
      })) };
    }

    // A match was made. If I am in it: count down, then teleport.
    onMatchmake(m) {
      const info = this.checkMatch(m.data, m.peer);
      if (!info || this.pending || !info.players.some(p => p.peer === BB.net.myPeer)) return;
      if (this.queued && this.queueMode !== info.mode) return;   // I switched to another mode meanwhile
      this.pending = { info, at: performance.now() + C.COUNTDOWN_S * 1000, last: -1 };
      this.queued = false;
      // A timer as well as the frame loop, so a window in the background still teleports.
      const p = this.pending;
      setTimeout(() => { if (this.pending === p && !p.entered) { p.entered = true; this.game.enterMatch(); } }, C.COUNTDOWN_S * 1000 + 50);
      this.share({ mid: info.id });
      // Join the match's own room now, so we are ready when it starts.
      this.game.prepareMatch(info, m.peer === BB.net.myPeer || info.host === BB.net.myPeer);
    }

    claimTrophy(T) {
      this.trophyArmed = false;
      this.trophies++;
      BB.store.set('bb-trophies', this.trophies);
      this.map.claimTrophy(T, 4000);
      BB.audio.play('win');
      BB.hud.banner('Trophy claimed!', 'You beat the ' + T.course + ' · ' + this.trophies + (this.trophies === 1 ? ' trophy' : ' trophies') + ' so far', 3000);
      this.share();   // other players see your trophy count on your name tag
    }

    cancelPending(requeue) {
      this.pending = null; this.leading = false; clearInterval(this.mmRepeat);
      BB.hud.banner(null);
      if (requeue) { this.queued = false; this.joinQueue(this.queueMode, this.queuedAt); } else this.share({ mid: null });
    }

    update(dt) {
      const inp = this.game.input, now = performance.now(), P = this.player;
      P.update(dt, inp, 'hand', () => false);
      if (P.box.y < -30) { P.teleport(...this.map.spawn, Math.PI); BB.hud.toast('Oops! Back to the plaza'); BB.audio.play('teleport'); }

      // Pads: step on one to queue.
      let onPad = null;
      if (P.onGround && P.box.y < 1.4) for (const pad of this.map.pads) if (Math.hypot(P.box.x - pad.x, P.box.z - pad.z) < 1.6) onPad = pad;
      if (onPad && onPad !== this.onPadPrev) {
        if (onPad.mode.open) this.joinQueue(onPad.mode.id);
        else { BB.hud.toast(onPad.mode.name + ' (' + onPad.mode.tag + ') opens in a later update. Duels, Normal and Doubles are open now!'); BB.audio.play('deny'); }
      }
      this.onPadPrev = onPad;

      // The parkour trophies: touch one at the top of its course to claim it.
      // To claim again you have to go back down and climb once more.
      if (P.box.y < 2 && P.onGround) this.trophyArmed = true;
      for (const T of this.map.trophies)
        if (this.trophyArmed && !this.pending && Math.hypot(P.box.x - T.x, P.box.z - T.z) < 0.95 && P.box.y > T.y - 0.4 && P.box.y < T.y + 1.5) this.claimTrophy(T);
      if (inp.took('key:escape') && this.queued) this.leaveQueue();

      // Countdown to the match.
      if (this.pending) {
        const left = Math.ceil((this.pending.at - now) / 1000);
        if (left !== this.pending.last) {
          this.pending.last = left;
          const I = this.pending.info, my = I.players.find(p => p.peer === BB.net.myPeer), mate = I.players.find(p => p !== my && BB.teamOf(I.mode, p.slot) === BB.teamOf(I.mode, my.slot));
          if (left > 0) { BB.hud.queue(null); BB.hud.banner('Starting in ' + left, mate ? 'Your partner is ' + mate.name + '. You share one island and one Beacon.' : (this.pending.info.players.length === 2 ? 'Both' : 'All ' + this.pending.info.players.length) + ' players are in. Get ready!', 0); BB.audio.play('count'); }
          else if (!this.pending.entered) { this.pending.entered = true; BB.hud.banner('Teleporting to your island…', '', 0); BB.audio.play('teleport'); this.game.enterMatch(); }
        }
      }

      // Share my position now and then.
      if (now - this.lastPos > 1000 / C.NET.POSITION_HZ) { this.lastPos = now; this.share(); }

      // Draw everyone.
      this.avatar.position.set(P.box.x, P.box.y, P.box.z); this.avatar.rotation.y = P.yaw;
      this.avatar.visible = !P.camClose;   // hidden in first person
      BB.animateAvatar(this.avatar, dt, { moving: P.moving && (P.onGround || P.swimming), crouching: P.crouching, swimming: P.swimming, sprinting: P.sprinting });
      for (const o of this.others.values()) {
        const a = o.av.position, t = o.target, k = Math.min(1, dt * 12);
        a.x += (t[0] - a.x) * k; a.y += (t[1] - a.y) * k; a.z += (t[2] - a.z) * k; o.av.rotation.y = t[3];
        BB.animateAvatar(o.av, dt, { moving: o.moving, crouching: o.crouching, swimming: o.swimming, sprinting: o.sprinting });
        BB.audio.remoteSteps(o, dt, a.x, a.y, a.z, o.moving && !o.swimming, o.sprinting, this.world);
      }
      // Sounds: where your ears are, nature around you, and calm music.
      BB.audio.listener = [P.box.x, P.box.y + 1.5, P.box.z];
      BB.audio.ambient(dt, this.world, this.sky.night);
      BB.music.setLevel(0);
      this.map.update(dt, now);
      P.updateCamera();
      this.sky.update(this.game.camera, new THREE.Vector3(P.box.x, P.box.y, P.box.z));
      this.view.update();
      BB.hud.tickLobby(this);
      inp.endFrame();
    }

    // Leaving the lobby for a match: stop sharing lobby state.
    pause() { this.share({ st: 'match', qa: null }); }
    resume(opts) {
      this.pending = null; this.leading = false; this.queued = false; this.wins = BB.stats.total();
      this.player.teleport(...this.map.spawn, Math.PI);
      this.share({ mid: null });
      if (opts && opts.requeue) this.joinQueue(opts.requeue);
    }
  };
})();

// =============================================================================
// hud.js — everything drawn ON TOP of the 3D view: health, hotbar, resources,
// Beacon status, messages, the shop, the help screen and big banners.
// Names typed by other players are always inserted as plain text (never HTML).
// =============================================================================
(function () {
  const $ = id => document.getElementById(id);
  const C = BB.CONFIG;
  const esc = BB.util.esc;

  const ICON = {
    sword: '<svg viewBox="0 0 24 24"><path d="M19 3l2 2-11 11-2-2z" fill="#d8e0f0"/><path d="M6 14l4 4-2 2-1-1-2 2-2-2 2-2-1-1z" fill="#8a6a3a"/></svg>',
    pickaxe: '<svg viewBox="0 0 24 24"><path d="M4 8c4-5 12-5 16 0l-2 1c-3-3-9-3-12 0z" fill="#c8d0e0"/><path d="M11 7h2l-1 15h-1z" fill="#8a6a3a" transform="rotate(-20 12 14)"/></svg>',
    push: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="9" height="12" rx="2" fill="#4ff0dc"/><path d="M14 12h7m-3-3l3 3-3 3" stroke="#4ff0dc" stroke-width="2" fill="none"/></svg>',
    hand: '<svg viewBox="0 0 24 24"><rect x="6" y="8" width="12" height="11" rx="3" fill="#f0c9a0"/><rect x="6" y="5" width="3" height="6" rx="1.5" fill="#f0c9a0"/></svg>',
  };
  const ORE_CSS = { cu: '#ff8a3a', ag: '#e6ecf4', au: '#ffd23a', cr: '#c08aff', lum: '#4ff0dc' };
  const POWER = { cu: 'Copper: press F for a speed burst', ag: 'Silver: double jump', au: 'Gold: your hits push harder', cr: 'Crystal: hold Space to glide' };

  let toastT = 0, bannerT = 0;

  BB.hud = {
    init() {
      $('helpBtn').onclick = () => this.help(true);
      // Music on/off: the note button or the M key.
      const music = () => { const on = BB.music.toggle(); $('musicBtn').classList.toggle('off', !on); this.toast(on ? 'Music on' : 'Music off'); BB.audio.play('click'); };
      $('musicBtn').onclick = (e) => { music(); e.currentTarget.blur(); };
      $('musicBtn').classList.toggle('off', BB.store.get('bb-music') === 'off');
      $('helpClose').onclick = () => this.help(false);
      $('statsBtn').onclick = () => this.stats(true);
      $('statsClose').onclick = () => this.stats(false);
      $('shopClose').onclick = () => { if (BB.game && BB.game.match) BB.game.match.closeShop(); };
      $('leaveQueue').onclick = () => { if (BB.game && BB.game.lobby) BB.game.lobby.leaveQueue(); };
      $('toLobby').onclick = () => { if (BB.game && BB.game.match) BB.game.backToLobby({}); };
      addEventListener('keydown', e => {
        if (e.repeat || e.metaKey || e.ctrlKey || document.activeElement.tagName === 'INPUT') return;
        const k = BB.util.keyName(e);
        if (k === 'h') this.help($('help').hidden);
        if (k === 'm') music();
        if (k === 'g' && BB.game) this.stats($('stats').hidden);
        // Esc closes only the help or the stats (it must not also leave the queue or close the shop).
        if (k === 'escape' && !($('help').hidden && $('stats').hidden)) { if (!$('help').hidden) this.help(false); else this.stats(false); if (BB.game) BB.game.input.took('key:escape'); }
      });
      // After a click, a button must not stay selected: Space would press it again.
      document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#hud button'); if (b) b.blur(); });
    },
    help(show) { if ($('help').hidden === show) BB.audio.play('page'); $('help').hidden = !show; this.menuCursor(); if (BB.game) { if (show) BB.game.input.release(); else if (!BB.game.input.menuOpen()) BB.game.input.capture(); } },

    // ---- wins and stats (see stats.js) -------------------------------------------
    stats(show) {
      if (show && BB.game.current !== BB.game.lobby) return;   // only in the lobby
      if ($('stats').hidden === !show) return;
      BB.audio.play('page'); $('stats').hidden = !show; if (show) this.renderStats();
      this.menuCursor();
      if (show) BB.game.input.release(); else if (!BB.game.input.menuOpen()) BB.game.input.capture();
    },
    renderStats() {
      const L = BB.game.lobby, s = BB.stats.load(), [won, played] = BB.stats.total(s);
      const tile = (v, name) => `<div><b>${v}</b>${name}</div>`, share = (w, p) => p ? Math.round(w / p * 100) + '%' : '-';
      // Everybody in the lobby, the most wins first. Their own screens tell these numbers.
      const here = [{ name: L.me.name, wins: L.wins, me: true }, ...L.others.values()].sort((a, b) => b.wins[0] - a.wins[0] || a.wins[1] - b.wins[1]).slice(0, 12);
      const html = (played ? '' : '<p>Play your first match, and your numbers appear here. Practice does not count.</p>') +
        '<div class="tiles">' + tile(won, 'Wins') + tile(played, 'Matches') + tile(s.streak, 'Wins in a row') + tile(s.best, 'Best streak') + tile(s.ko, 'Knockouts') + tile(s.bk, 'Beacons broken') + tile(s.down, 'Knocked out') + tile(L.trophies, 'Parkour trophies') + '</div>' +
        '<h3>Modes</h3><table><tr><th>Mode</th><th>Matches</th><th>Wins</th><th>Won</th></tr>' + BB.MODES.filter(m => m.open).map(m => { const o = s.modes[m.id] || { p: 0, w: 0 }; return `<tr><td>${m.name} (${m.tag})</td><td>${o.p}</td><td>${o.w}</td><td>${share(o.w, o.p)}</td></tr>`; }).join('') + '</table>' +
        '<h3>In the lobby now</h3><table><tr><th>Player</th><th>Matches</th><th>Wins</th></tr>' + here.map(p => `<tr${p.me ? ' class="me"' : ''}><td>${esc(p.name)}${p.me ? ' (you)' : ''}</td><td>${p.wins[1]}</td><td>${p.wins[0]}</td></tr>`).join('') + '</table>';
      if (html !== this.statsBefore || !$('statsBody').innerHTML) { this.statsBefore = html; $('statsBody').innerHTML = html; }
    },
    // The table at the end of a match: the winners first, then the most knockouts.
    results(m, winner, mine) {
      const rows = [...m.players].sort((a, b) => (b.team === winner) - (a.team === winner) || a.team - b.team || b.ko - a.ko);
      $('results').innerHTML = '<table><tr><th>Player</th><th>Knockouts</th><th>Beacons</th><th>Knocked out</th></tr>' + rows.map(p => `<tr${p.slot === m.mySlot ? ' class="me"' : ''}><td><i style="background:${BB.TEAMS[p.team].css}"></i>${esc(p.name)}</td><td>${p.ko}</td><td>${p.bk}</td><td>${p.down}</td></tr>`).join('') + '</table>' +
        (mine ? '<p>Win number ' + BB.stats.total(mine)[0] + (mine.streak > 1 ? ' · ' + mine.streak + ' in a row!' : '') + '</p>' : '');
      $('results').hidden = false; $('toast').hidden = true; document.body.classList.add('over');   // hides the hotbar and buttons behind it
    },

    // ---- lobby -----------------------------------------------------------------
    showLobby() {
      $('endgame').hidden = true; document.body.classList.remove('over');
      document.body.dataset.scene = 'lobby';
      $('hud').hidden = false;
      $('beacons').innerHTML = ''; $('feed').innerHTML = '';
      this.banner(null); this.queue(null);
    },
    lobbyCount(n) {
      const mode = BB.net.mode;
      $('net').textContent = mode === 'online' ? 'Online · ' + n + ' in the lobby' : mode === 'local' ? 'Local test · ' + n + ' window' + (n === 1 ? '' : 's') + ' open' : 'Offline';
    },
    queue(text) {
      $('queue').hidden = !text;
      if (text) $('queueText').textContent = text;
    },
    tickLobby(lobby) {
      $('clock').textContent = BB.Sky.clockText();
      if (!$('stats').hidden && performance.now() > (this.statsAt || 0)) { this.statsAt = performance.now() + 1000; this.renderStats(); }   // people come and go
      const P = lobby.player.box;
      const nearPad = lobby.map.pads.find(p => Math.hypot(P.x - p.x, P.z - p.z) < 5);
      const waiting = m => { const n = lobby.queueList(m.id).length; return n && ', ' + n + ' waiting now'; };
      // Near a parkour course? Each course has an area around it.
      const near = lobby.map.trophies.find(T => Math.hypot(P.x - T.area[0], P.z - T.area[1]) < T.area[2]);
      this.prompt(lobby.pending ? '' : near ? (lobby.trophyArmed ? near.hint : 'Trophy claimed! Jump down and climb again to win another')
        : lobby.queued ? '' : BB.net.mode === 'offline' ? 'Matches can\'t start on this page' : nearPad ? (nearPad.mode.open ? 'Step on the glowing pad to join ' + nearPad.mode.name + ' (' + nearPad.mode.n + ' players' + (waiting(nearPad.mode) || '') + ')' : nearPad.mode.name + ' opens in a later update') : 'Portals: red 1v1 · blue 4 players · green 2v2');
    },

    // ---- match -----------------------------------------------------------------
    showMatch(m) {
      document.body.dataset.scene = 'match'; document.body.classList.remove('over');
      this.stats(false);
      this.queue(null);
      this.buildHotbar(m);
      this.updateInventory(m); this.updateHealth(m); this.updateBeacons(m);
    },
    buildHotbar(m) {
      const hb = $('hotbar');
      hb.innerHTML = BB.HOTBAR.map((h, i) => `<button class="slot" data-i="${i}"><span class="k">${i + 1}</span><span class="ic" id="ic${i}"></span><span class="n" id="n${i}"></span></button>`).join('');
      hb.querySelectorAll('.slot').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); m.slot = +b.dataset.i; if (m.slot === 3 && b.classList.contains('on')) m.shapeIdx = BB.nextShape(m.shapeIdx, m.myInv()); }));
    },
    updateInventory(m) {
      const inv = m.myInv(); if (!inv) return;
      BB.HOTBAR.forEach((h, i) => {
        const ic = $('ic' + i), n = $('n' + i); if (!ic) return;
        if (h === 'sword' || h === 'pickaxe' || h === 'push') { ic.innerHTML = inv[h] ? ICON[h] : ICON.hand; n.textContent = inv[h] ? '' : 'shop'; }
        else if (h === 'block') {
          const s = BB.PLACE_SHAPES[m.shapeIdx];
          ic.replaceChildren(BB.tilePicture(BB.faceTile(s.block, 'side')));
          n.textContent = inv.blocks[s.id] || 0;
        } else { ic.innerHTML = `<i style="background:${ORE_CSS[h]}"></i>`; n.textContent = inv[h] || 0; }
      });
      $('res').innerHTML = BB.RESOURCES.map(r => `<span><i style="background:${r.css}"></i>${r.name} <b>${inv[r.id] || 0}</b></span>`).join('');
      $('teaN').textContent = inv.tea; $('tea').classList.toggle('none', !inv.tea);
      $('gustN').textContent = inv.gust; $('gust').classList.toggle('none', !inv.gust);
      const tier = m.players[m.mySlot].armor;
      $('armor').textContent = C.ARMOR[tier].name;
      $('armor').style.color = C.ARMOR[tier].color;
      if (m.shopOpen) this.renderShop(m);
    },
    updateHealth(m) {
      const p = m.players[m.mySlot]; if (!p) return;
      const f = Math.max(0, p.hp) / C.MAX_HP;
      $('hpFill').style.width = (f * 100) + '%';
      $('hpFill').style.background = f > 0.5 ? '#5adf7a' : f > 0.25 ? '#ffd24a' : '#ff5a5a';
      $('hpText').textContent = (Math.round(p.hp * 2) / 2) + ' / ' + C.MAX_HP;
    },
    updateBeacons(m) {
      // One card for every Beacon, with everybody who lives there.
      $('beacons').innerHTML = m.beacons.map((b, team) => {
        const T = BB.TEAMS[team], all = m.players.filter(p => p.team === team), out = all.every(p => p.out), pair = all.length > 1;
        const state = out ? 'Out' : b.broken ? 'No Beacon' : !pair && !all[0].alive && m.started ? 'Respawning' : 'Lit';
        const pct = b.broken ? 0 : Math.round(b.hp / C.BEACON_HP * 100);
        // With a partner: what happens to each of the two, and your partner's health.
        const more = p => !pair || out ? '' : p.out ? 'out' : !p.alive && m.started ? 'back soon' : m.partner(p) && m.started ? '♥ ' + Math.ceil(p.hp) : '';
        return `<div class="bcn${out ? ' out' : ''}${team === m.myTeam ? ' me' : ''}" style="--t:${T.css}">
          ${all.map(p => `<div class="bn${pair && p.out ? ' gone' : ''}"><i></i><span>${esc(p.name)}${p.slot === m.mySlot ? ' (you)' : ''}</span><em>${more(p)}</em></div>`).join('')}
          <div class="bar"><div style="width:${pct}%"></div>${b.shield > 0 ? '<span class="sh">+' + Math.ceil(b.shield) + '</span>' : ''}</div>
          <div class="bs">${state}${b.broken ? '' : Object.keys(b.up).map(u => `<i class="up" style="background:${C.UPGRADES[u].color}"></i>`).join('')}</div></div>`;
      }).join('');
    },
    alertBeacon() { const el = document.querySelector('.bcn.me'); if (el) { el.classList.remove('alert'); void el.offsetWidth; el.classList.add('alert'); } },
    powerHint(held) { return POWER[held] ? POWER[held] + (held === 'cu' ? '' : ' (works while you hold it)') : 'Hold an ore (keys 5 to 8) to use its power'; },

    tick(m, now) {
      $('clock').textContent = BB.Sky.clockText();
      document.querySelectorAll('#hotbar .slot').forEach((b, i) => b.classList.toggle('on', i === m.slot));
      const held = m.held(), inv = m.myInv(), touch = document.body.classList.contains('touch');
      let tip = '';
      if (inv) {
        const h = BB.HOTBAR[m.slot];
        if (h === 'block') tip = BB.PLACE_SHAPES[m.shapeIdx].name + (touch ? ' blocks · Place builds · Shape changes the shape' : ' blocks · right-click to place · Q to change shape');
        else if (POWER[h]) tip = inv[h] > 0 ? POWER[h] : 'Mine ' + { cu: 'Copper', ag: 'Silver', au: 'Gold', cr: 'Crystal' }[h] + ' ore to unlock this power';
        else if (h === 'lum') tip = 'Lumite: from the middle island. Buys the best armor, Beacon upgrades and light bridges';
        else if (held === 'hand' && (h === 'sword' || h === 'pickaxe' || h === 'push')) tip = 'You do not own a ' + (h === 'push' ? 'push tool' : h) + ' yet. Buy one at your shop';
      }
      $('tip').textContent = tip;
      // Power status.
      const P = m.player;
      const burst = P.burstReadyAt > now ? 'Speed burst ready in ' + Math.ceil((P.burstReadyAt - now) / 1000) + ' s' : '';
      $('power').textContent = burst;
      // Ember tea: the cup fills up while you drink.
      const me = m.players[m.mySlot], sipping = m.drinking(m.mySlot);
      $('tea').style.setProperty('--p', sipping ? Math.min(100, (now - me.drinkAt) / C.TEA.DRINK_S / 10) + '%' : '0%');
      // The endgame timer.
      const g = m.started && !m.over && !m.info.practice && m.end, el = $('endgame');
      el.hidden = !g;
      if (g) {
        const s = Math.max(0, Math.ceil(g.left)), time = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        const text = { calm: 'Beacons fade in ', soon: 'Beacons fade in ', fade: 'Islands crumble in ', crumble: 'Last stand in ', last: 'Last ground: ', end: 'The end' }[g.stage] + (g.stage === 'end' ? '' : time);
        if (el.textContent !== text) el.textContent = text;
        el.classList.toggle('hot', g.stage !== 'calm');
      }
      // Prompts.
      let pr = '';
      if (!m.over && m.started && m.mySlot >= 0 && m.players[m.mySlot].alive) {
        if (me.hp <= C.MAX_HP * 0.4 && me.inv.tea > 0 && !sipping) pr = touch ? 'Low health! Tap Drink for Ember tea' : 'Low health! Press T to drink Ember tea';
        if (m.nearShop() && !m.shopOpen) pr = touch ? 'Tap Shop to open your shop' : 'Press E to open your shop';
        if (g && g.edge < Infinity && g.edge > C.ENDGAME.LAST_RADIUS && Math.hypot(P.box.x - 0.5, P.box.z - 0.5) > g.edge - 5) pr = 'The ground breaks off here! Go to the middle';
      }
      if (m.deadUntil) { const s = Math.ceil((m.deadUntil - now) / 1000); if (s > 0) $('bannerSub').textContent = 'Back in ' + s + ' s'; }
      this.prompt(pr);
      $('toLobby').hidden = !(m.mySlot < 0 || m.players[m.mySlot].out || m.over);
    },

    // ---- shop ------------------------------------------------------------------
    openShop(m) { $('shop').hidden = false; this.renderShop(m); this.menuCursor(); },
    closeShop() { $('shop').hidden = true; this.menuCursor(); },
    // Show the mouse cursor over the game only while a menu (shop, help, stats) is open.
    menuCursor() { document.body.classList.toggle('menu', !$('shop').hidden || !$('help').hidden || !$('stats').hidden); },
    renderShop(m) {
      const inv = m.myInv(), me = m.players[m.mySlot], b = m.beacons[m.myTeam];
      const groups = [...new Set(C.SHOP.map(i => i.group))];
      const late = !!m.end && m.end.stage !== 'calm' && m.end.stage !== 'soon';   // the Beacons are fading
      $('shopBody').innerHTML = groups.map(g => `<h3>${g}</h3><div class="grid">` + C.SHOP.filter(i => i.group === g).map(item => {
        const cost = Object.entries(item.cost).map(([r, n]) => { const R = BB.RESOURCES.find(x => x.id === r); return `<span class="cost${(inv[r] || 0) < n ? ' short' : ''}"><i style="background:${R.css}"></i>${n} ${R.name}</span>`; }).join(' ');
        const owned = (item.give.tool && inv[item.give.tool]) || (item.give.armor && me.armor >= item.give.armor) || (item.give.tea && inv.tea >= C.TEA.MAX) || (item.give.gust && inv.gust >= C.GUST.MAX) || ((item.give.shield || item.give.up || item.give.repair) && b.broken) || (item.give.up && b.up[item.give.up]) || (item.give.repair && (b.hp >= C.BEACON_HP || late));
        const afford = Object.entries(item.cost).every(([r, n]) => (inv[r] || 0) >= n);
        return `<button class="item" data-id="${item.id}" ${owned || !afford ? 'disabled' : ''}><b>${item.name}</b><small>${item.desc}</small><span>${owned ? (item.group === 'Beacon' && b.broken ? 'Beacon broken' : item.give.tea || item.give.gust ? 'You carry ' + (item.give.tea ? inv.tea : inv.gust) + ' (full)' : item.give.repair ? (late ? 'Too late' : 'Full health') : 'Owned') : cost}</span></button>`;
      }).join('') + '</div>').join('');
      $('shopRes').innerHTML = BB.RESOURCES.map(r => `<span><i style="background:${r.css}"></i>${inv[r.id] || 0}</span>`).join('');
      $('shopBody').querySelectorAll('.item').forEach(el => el.onclick = () => { m.buy(el.dataset.id); BB.audio.play('click'); });
    },

    // ---- messages ----------------------------------------------------------------
    feed(text, color) {
      const el = document.createElement('div');
      el.textContent = text; if (color) el.style.borderColor = color;
      $('feed').prepend(el);
      while ($('feed').children.length > 6) $('feed').lastChild.remove();
      setTimeout(() => el.classList.add('old'), 9000);
    },
    toast(text) {
      const t = $('toast'); t.textContent = text; t.hidden = false;
      clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
    },
    prompt(text) { const p = $('prompt'); p.textContent = text || ''; p.hidden = !text; },
    banner(title, sub, ms) {
      clearTimeout(bannerT);
      const b = $('banner'); $('results').hidden = true;
      if (!title) { b.hidden = true; return; }
      $('bannerTitle').textContent = title; $('bannerSub').textContent = sub || '';
      b.hidden = false;
      if (ms) bannerT = setTimeout(() => { b.hidden = true; }, ms);
    },
    flash() { const f = $('hurt'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
    whiteout(on) { $('whiteout').classList.toggle('on', on); },
  };
})();

// =============================================================================
// practice.js — PRACTICE ALONE: the same match code with only you in it, for
// while you wait. No opponents and no winner, and it does not count in your
// stats. The other islands and their Beacons are there to explore.
// =============================================================================
(function () {
  const $ = id => document.getElementById(id);
  let switching = 0;

  // Start practice, or go back to the lobby.
  BB.practice = function () {
    const g = BB.game;
    if (!g || g.lobby.pending || performance.now() < switching) return;
    if (g.match && !g.match.info.practice) return;
    switching = performance.now() + 1500;
    if (g.match) { g.match.over = true; g.backToLobby({}); return; }
    if (g.lobby.queued) g.lobby.leaveQueue();
    const me = g.profile, peer = BB.net.myPeer;
    g.prepareMatch({ id: 'solo' + BB.util.id(8), practice: true, seed: Math.floor(Math.random() * 2147483647), host: peer,
      players: [{ peer, slot: 0, name: me.name, color: me.color, body: me.body }] }, true);
    g.enterMatch();
  };
  $('practiceBtn').onclick = () => { $('practiceBtn').blur(); BB.practice(); };
  addEventListener('keydown', e => { if (BB.util.keyName(e) === 'p' && !e.repeat && !e.metaKey && !e.ctrlKey && document.activeElement.tagName !== 'INPUT') BB.practice(); });
  setInterval(() => {
    const g = BB.game, m = g && g.match, b = $('practiceBtn');
    b.hidden = !g || (m ? !m.info.practice : !!g.lobby.pending);
    const text = (m ? 'Leave practice' : 'Practice alone') + (document.body.classList.contains('touch') ? '' : ' (P)');
    if (b.textContent !== text) b.textContent = text;
  }, 200);
})();

// =============================================================================
// arena.js — the parts that only the IU ARENA version of the game has.
//
// The build (tools/arena/build.py) adds this file after the normal game files.
// The GitHub Pages version does not use it. It does five things:
//   1. SAVES    trophies and settings go to Arena's storage ("progress.v1").
//   2. NAMES    players pick a ready-made name, so nobody can type a bad one.
//   3. ONLINE   the lobby and matches talk through Arena's room.
//   4. PRACTICE a solo practice island while you wait for other players.
//   5. TESTS    small check functions that Arena calls (IUArenaTest).
//
// `IUArena` is given to the page by Arena. Without it (a preview, or this page
// opened on GitHub Pages) the game still starts, saves in the browser, and has
// practice.
// =============================================================================
(function () {
  const $ = id => document.getElementById(id);
  const iu = globalThis.IUArena;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------------------------------------------------------------------------
  // 1. SAVES
  // ---------------------------------------------------------------------------
  const SAVE_KEY = 'progress.v1';
  const progress = { v: 1, visits: 0, trophies: 0, name: '', body: 'blocky', color: '#3a7bd5', view: 'third', music: 'on', stats: BB.stats.clean() };
  let canSave = true, savedRev = null, saveWaiters = [];
  const memory = new Map();    // outside Arena (preview, GitHub Pages): remembered until the page closes
  let shown = false;

  // Take over only values of the right type and size.
  function readSave(d) {
    const count = (v, max) => Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0;
    progress.visits = count(d.visits, 999999);
    progress.trophies = count(d.trophies, 99999);
    progress.name = cleanName(d.name);
    if (d.body === 'round' || d.body === 'blocky') progress.body = d.body;
    if (typeof d.color === 'string' && /^#[0-9a-f]{6}$/.test(d.color)) progress.color = d.color;
    if (d.view === 'first' || d.view === 'third') progress.view = d.view;
    if (d.music === 'on' || d.music === 'off') progress.music = d.music;
    progress.stats = BB.stats.clean(d.stats);
  }

  // Write the checkpoint. The promise tells whether Arena confirmed it.
  function save() {
    if (!canSave) return Promise.resolve(false);
    const text = JSON.stringify(progress);
    if (!iu) { memory.set(SAVE_KEY, text); return Promise.resolve(true); }
    return new Promise(resolve => {
      const done = ok => { saveWaiters = saveWaiters.filter(w => w !== done); clearTimeout(t); resolve(ok); };
      const t = setTimeout(() => done(false), 4000);
      saveWaiters.push(done);
      Promise.resolve().then(() => iu.storage.setItem(SAVE_KEY, text)).catch(() => done(false));
    });
  }
  if (iu) iu.on('saved', d => { savedRev = d && d.rev; for (const w of [...saveWaiters]) w(true); });

  // The game's own storage names, pointed at the checkpoint above.
  BB.store = {
    firstTime() { const first = !shown; shown = true; return first; },   // shows the help once
    get(key) {
      if (key === 'bb-trophies') return String(progress.trophies);
      if (key === 'bb-view') return progress.view;
      if (key === 'bb-music') return progress.music;
      if (key === 'bb-stats') return JSON.stringify(progress.stats);
      if (key === 'bb-profile') return JSON.stringify({ name: progress.name, body: progress.body, color: progress.color });
      return null;
    },
    set(key, value) {
      if (key === 'bb-trophies') progress.trophies = Math.max(0, parseInt(value, 10) || 0);
      else if (key === 'bb-view') progress.view = value === 'first' ? 'first' : 'third';
      else if (key === 'bb-music') progress.music = value === 'off' ? 'off' : 'on';
      else if (key === 'bb-stats') progress.stats = BB.stats.clean(JSON.parse(value));
      else if (key === 'bb-profile') {
        // Pressing "Enter the lobby" stores your look. It also counts one visit.
        const p = JSON.parse(value);
        Object.assign(progress, { name: p.name, body: p.body, color: p.color, visits: progress.visits + 1 });
      } else return;
      save().then(ok => { if (!ok && iu && BB.game) BB.hud.toast('Progress is not saved yet. It is tried again at your next trophy or setting.'); });
    },
  };

  async function load() {
    let text = null;
    try { text = iu ? await Promise.race([iu.storage.getItem(SAVE_KEY), wait(4000).then(() => { throw Error('slow'); })]) : memory.get(SAVE_KEY); }
    catch (_) { if (iu) canSave = false; }          // could not read: never overwrite what may be there
    if (typeof text !== 'string') return;           // nothing saved yet
    let d = null;
    try { d = JSON.parse(text); } catch (_) {}
    if (!d || typeof d !== 'object') return;        // damaged: start fresh
    if (d.v !== 1) { canSave = !(d.v > 1); return; }   // made by a newer game: leave it alone
    readSave(d);
  }

  // ---------------------------------------------------------------------------
  // 2. NAMES: one word from each list. Other players' names must match too.
  // ---------------------------------------------------------------------------
  const FIRST = ['Brave', 'Bright', 'Calm', 'Clever', 'Cosmic', 'Cozy', 'Dusty', 'Frosty', 'Gentle', 'Golden', 'Happy', 'Jolly', 'Lucky', 'Lunar', 'Mighty', 'Misty', 'Quick', 'Quiet', 'Solar', 'Sunny'];
  const SECOND = ['Badger', 'Beetle', 'Bunny', 'Comet', 'Crane', 'Falcon', 'Finch', 'Fox', 'Koala', 'Lynx', 'Maple', 'Otter', 'Owl', 'Panda', 'Pebble', 'Puffin', 'Rabbit', 'Robin', 'Tiger', 'Turtle'];
  function cleanName(raw) {
    const [a, b, more] = String(raw || '').split('_');
    return more === undefined && FIRST.includes(a) && SECOND.includes(b) ? a + '_' + b : '';
  }
  BB.util.cleanName = cleanName;
  const newName = () => FIRST[Math.floor(Math.random() * FIRST.length)] + '_' + SECOND[Math.floor(Math.random() * SECOND.length)];

  function titleScreen() {
    const input = $('name');
    if (!cleanName(input.value)) input.value = newName();
    input.readOnly = true; input.placeholder = '';
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'newName'; b.textContent = 'New name';
    b.onclick = () => { input.value = newName(); };
    const row = document.createElement('div'); row.className = 'nameRow';
    input.replaceWith(row); row.append(input, b);
    $('titleNote').textContent = (progress.visits ? 'Welcome back! Parkour trophies: ' + progress.trophies + '. ' : '') +
      (iu ? 'Online: 1v1 needs 2 players, Normal and 2v2 need 4. You can practice alone any time.' : 'Practice only: ' + net.offlineText);
  }

  // ---------------------------------------------------------------------------
  // 3. ONLINE through Arena's room.
  //
  // The game's LocalRoom (room.js) already does the hard part: who is here,
  // messages by topic, one room per match. It only needs a "wire". This one
  // packs everything into at most 15 messages a second, each under 4 KB.
  //
  // One packet: { k: 'bb1', b: my id, n: packet number, m: [[room, message], …] }
  // ---------------------------------------------------------------------------
  const SEND_EVERY_MS = 66, MAX_BYTES = 3900;
  const bytes = v => new TextEncoder().encode(JSON.stringify(v)).length;
  const isRoom = r => typeof r === 'string' && /^(lobby|m-[a-z0-9]{4,16})$/.test(r);
  const isId = b => typeof b === 'string' && /^[a-z0-9]{16}$/.test(b);

  const hub = {
    up: false, self: null, roster: new Set(), n: 0,
    wires: new Map(),       // room name -> wire
    looks: new Map(),       // room name -> my newest state, waiting to be sent
    lastLook: new Map(),    // room name -> { text, at } what I sent last
    events: [],             // messages waiting to be sent, in order
    peers: new Map(),       // Arena player id -> { b, seen, top, look }

    wire(name, receive) {
      const w = {
        receive,
        send: m => {
          if (m.t === 'pres') hub.looks.set(name, m.p);                            // only the newest counts
          else if (m.t === 'bye') { hub.looks.delete(name); hub.lastLook.delete(name); hub.events.push([name, { t: 'bye' }]); }
          else if (m.t === 'hello') hub.events.push([name, { t: 'hello' }]);
          else if (m.t === 'ev') hub.events.push([name, { t: 'ev', topic: m.topic, data: m.data }]);
        },
        close: () => { if (hub.wires.get(name) === w) hub.wires.delete(name); },
      };
      hub.wires.set(name, w);
      return w;
    },

    flush() {
      if (!this.up) return;
      const now = performance.now(), out = [];
      let size = 80;
      for (const [room, p] of this.looks) {
        // Nothing changed? Then once a second is enough (in case one got lost).
        const text = JSON.stringify(p), last = this.lastLook.get(room);
        if (last && last.text === text && now - last.at < 1000) { this.looks.delete(room); continue; }
        const item = [room, { t: 'pres', p }], b = bytes(item) + 1;
        if (size + b > MAX_BYTES) continue;
        out.push(item); size += b;
        this.looks.delete(room); this.lastLook.set(room, { text, at: now });
      }
      while (this.events.length) {
        const b = bytes(this.events[0]) + 1;
        if (b + 80 > MAX_BYTES) { console.warn('message too big, skipped'); this.events.shift(); continue; }
        if (size + b > MAX_BYTES) break;       // the rest goes in the next packet
        out.push(this.events.shift()); size += b;
      }
      if (!out.length) return;
      try { const r = iu.send({ k: 'bb1', b: BB.net.myPeer, n: ++this.n, m: out }); if (r && r.catch) r.catch(() => {}); } catch (_) {}
    },

    // A packet from another player. Anything malformed is ignored.
    receive(msg) {
      const from = msg && msg.from, d = msg && msg.data;
      if (from === undefined || from === this.self || !this.roster.has(from)) return;
      if (!d || d.k !== 'bb1' || !isId(d.b) || d.b === BB.net.myPeer || !Number.isInteger(d.n) || !Array.isArray(d.m) || d.m.length > 400) return;
      let p = this.peers.get(from);
      if (!p || p.b !== d.b) {
        // First packet, or this player reloaded the page. Nobody may use the
        // game id of a player who is still here.
        for (const [id, q] of this.peers) if (q.b === d.b && id !== from) { if (this.roster.has(id)) return; this.peers.delete(id); }
        if (p) this.gone(p.b);
        p = { b: d.b, seen: new Set(), top: 0, look: 0 }; this.peers.set(from, p);
        this.resend();
      }
      if (p.seen.has(d.n) || d.n < p.top - 500) return;       // the same packet twice
      p.seen.add(d.n); p.top = Math.max(p.top, d.n);
      if (p.seen.size > 600) for (const n of p.seen) if (n < p.top - 500) p.seen.delete(n);
      const newest = d.n >= p.look; if (newest) p.look = d.n;
      for (const item of d.m) {
        if (!Array.isArray(item) || !isRoom(item[0]) || !item[1]) continue;
        const [room, m] = item, w = this.wires.get(room);
        if (!w) continue;
        if (m.t === 'pres' && newest && m.p && typeof m.p === 'object' && !Array.isArray(m.p)) w.receive({ t: 'pres', p: m.p, from: d.b });
        else if (m.t === 'hello' || m.t === 'bye') w.receive({ t: m.t, from: d.b });
        else if (m.t === 'ev' && (m.topic === 'mm' || m.topic === 'ev')) w.receive({ t: 'ev', topic: m.topic, data: m.data, from: d.b });
      }
    },
    gone(b) { for (const w of [...this.wires.values()]) w.receive({ t: 'bye', from: b }); },
    resend() { this.lastLook.clear(); },

    // Arena tells us who is in the room (also right after a reconnect).
    room(r) {
      if (!r || !Array.isArray(r.players)) return;
      this.self = r.self && typeof r.self === 'object' ? r.self.id : r.self;
      this.roster = new Set(r.players.map(p => p && p.id).filter(id => id !== undefined));
      const back = !this.up && BB.net.droppedAt;
      this.up = true;
      const here = new Set([...this.peers].filter(([id]) => this.roster.has(id)).map(([, p]) => p.b));
      for (const [id, p] of this.peers) if (!this.roster.has(id)) { this.peers.delete(id); if (!here.has(p.b)) this.gone(p.b); }
      this.resend();
      if (back && BB.game) BB.hud.toast('You are back online');
      if (BB.game) BB.game.lobby.updateQueue();
    },
    offline() {
      if (!this.up) return;
      this.up = false; BB.net.droppedAt = performance.now();
      this.events = [];      // the host sends missed match events again after a reconnect
      if (BB.game) { BB.hud.toast('Connection lost. Trying to come back…'); BB.hud.lobbyCount(1); }
      this.retry(0);
    },
    // Ask to join again if Arena has not brought us back by itself.
    retry(tries) {
      setTimeout(() => { if (this.up || tries >= 6) return; this.join(); this.retry(tries + 1); }, 2500 + tries * 2500);
    },
    join() { try { const r = iu.join(); if (r && r.catch) r.catch(() => {}); } catch (_) {} },
  };

  // Called once, when the player presses "Enter the lobby".
  let entered = false;
  function enterRoom(onRoom, onMessage, onOffline) {
    if (!iu || entered) return !!iu;
    entered = true;
    iu.on('room', onRoom); iu.on('message', onMessage); iu.on('offline', onOffline);
    hub.join();
    setInterval(() => hub.flush(), SEND_EVERY_MS);
    return true;
  }
  // Opened outside IU Arena, for example as a preview or on GitHub Pages.
  if (!iu) BB.net.offlineText = 'Matches can\'t start on this page, only on IU Arena. You can practice alone here.';
  const net = BB.net;
  net.connect = async function () {
    if (this.room) return this.room;
    this.canHost = true;
    this.mode = iu ? 'online' : 'offline';
    this.room = new this.LocalRoom('lobby', iu ? (n, receive) => hub.wire(n, receive) : null);
    this._locals.push(this.room);
    enterRoom(r => hub.room(r), m => hub.receive(m), () => hub.offline());
    return this.room;
  };
  const countText = BB.hud.lobbyCount;
  BB.hud.lobbyCount = function (n) {
    countText.call(this, n);
    if (!iu) $('net').textContent = 'Practice only';
    else if (!hub.up) $('net').textContent = 'Connecting…';
  };

  // ---------------------------------------------------------------------------
  // 4. TESTS. Arena calls these. They report what the game really shows.
  // ---------------------------------------------------------------------------
  // Count what OTHER players did in the queue, after the game handled it.
  let handled = 0;
  const onPeers = BB.Lobby.prototype.onPeers;
  BB.Lobby.prototype.onPeers = function (ch) {
    onPeers.call(this, ch);
    const now = new Set(this.queueList().filter(p => !p.isMe).map(p => p.peer)), before = this.queueBefore || new Set();
    for (const p of now) if (!before.has(p)) handled++;
    for (const p of before) if (!now.has(p) && this.others.has(p)) handled++;
    this.queueBefore = now;
  };
  const until = async (test, ms) => { const end = performance.now() + ms; while (!test() && performance.now() < end) await wait(50); return !!test(); };
  async function ready() { await BB.store.ready; await wait(0); }

  globalThis.IUArenaTest = {
    // Which screen is open, where you stand and where you look.
    async state() {
      await ready();
      const g = BB.game;
      if (!g) return 'title';
      const m = g.match, P = g.current.player, r = v => Math.round(v * 10) / 10;
      const screen = m ? (m.info.practice ? 'practice' : 'match') + (m.over ? ' over' : m.started ? '' : ' waiting') : g.lobby.pending ? 'countdown' : g.lobby.queued ? 'queue' : 'lobby';
      const panel = !$('shop').hidden ? ' shop' : !$('help').hidden ? ' help' : '';
      return screen + panel + ' at ' + r(P.box.x) + ',' + r(P.box.z) + ' facing ' + r(P.camYaw);
    },
    // The saved part of the game as it is right now.
    async progress() {
      await ready();
      const p = progress, trophies = BB.game ? BB.game.lobby.trophies : p.trophies;
      return ['visits ' + p.visits, 'trophies ' + trophies, p.name || 'no name', p.body, p.color, p.view + ' person', 'music ' + p.music, 'won ' + BB.stats.total(p.stats).join(' of ')].join(', ');
    },
    async save() {
      await ready();
      const ok = await save();
      return ok ? 'saved' + (savedRev === null || savedRev === undefined ? '' : ' rev ' + savedRev) : 'not confirmed';
    },
    async join() {
      await ready();
      if (!BB.game) $('go').click();
      await until(() => BB.game && hub.up, 8000);
      return hub.up ? hub.roster.size : 0;
    },
    // One real move: join the Normal queue, or leave it if already in.
    async send() {
      const g = BB.game;
      if (!g || !hub.up || g.match || g.lobby.pending) return 'not possible now';
      if (g.lobby.queued) g.lobby.leaveQueue(); else g.lobby.joinQueue();
      return g.lobby.queued ? 'joined the queue' : 'left the queue';
    },
    received() { return handled; },
  };

  BB.store.ready = load();
  BB.arena = { titleScreen, hub };   // main.js shows the title, then this adds the Arena parts
})();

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

// =============================================================================
// main.js — starts the game: the title screen, the 3D renderer, the main loop,
// and switching between the LOBBY and a MATCH.
// =============================================================================
(function () {
  const $ = id => document.getElementById(id);
  const COLORS = ['#3a7bd5', '#e0504a', '#4fbf6a', '#f0b030', '#9a5ad8', '#e07ab8', '#2ab0b0', '#e8e4f4'];

  // ---------------------------------------------------------------------------
  // The game: one renderer, one camera, and either the lobby or a match.
  // ---------------------------------------------------------------------------
  BB.Game = class {
    constructor(profile) {
      this.profile = profile;
      const canvas = $('game');
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.camera = new THREE.PerspectiveCamera(BB.CONFIG.FOV, 1, 0.1, 2200);
      this.input = new BB.Input(canvas);
      this.resize(); addEventListener('resize', () => this.resize());
      BB.hud.init();
      this.lobby = new BB.Lobby(this);
      this.current = this.lobby;
      this.match = null; this.host = null; this.matchRoom = null;
      BB.hud.showLobby();
      BB.hud.lobbyCount(1);
      this.last = performance.now();
      const loop = (now) => {
        requestAnimationFrame(loop);
        // Time since the last frame. The very first frame can carry a time from just before
        // the game started, so it must never go below zero.
        const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000)); this.last = now;
        try { this.current.update(dt); } catch (e) { console.error(e); }
        this.renderer.render(this.current.scene, this.camera);
      };
      requestAnimationFrame(loop);
    }

    resize() {
      const w = innerWidth, h = innerHeight;
      if (!w || !h) return;   // the window is hidden
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    }

    // Called when matchmaking puts us in a match (the countdown is starting).
    prepareMatch(info, isHost) {
      this.matchInfo = info; this.matchRoom = null;
      BB.net.joinMatchRoom('m-' + info.id).then(room => {
        if (this.matchInfo !== info) { room.leave().catch(() => {}); return; }   // no longer needed
        this.matchRoom = room;
        if (isHost) this.host = new BB.Host(room, info);
        room.presence({ n: this.profile.name, ch: BB.net.canHost ? 1 : 0, rq: [] });
      }).catch(err => {
        console.error(err);
        if (this.matchInfo !== info) return;
        this.matchInfo = null;
        BB.hud.toast('Could not join the match room');
        this.lobby.cancelPending(true);
      });
    }

    // The countdown hit zero: teleport into the match.
    enterMatch(info = this.matchInfo) {
      if (!info || this.matchInfo !== info) return;   // that match was called off
      if (!this.matchRoom) { setTimeout(() => this.enterMatch(info), 300); return; }
      BB.hud.whiteout(true);
      setTimeout(() => {
        this.lobby.pause();
        this.input.mining = false;   // keep the mouse captured: only Esc lets it go
        this.match = new BB.Match(this, this.matchInfo, this.matchRoom);
        this.current = this.match;
        setTimeout(() => BB.hud.whiteout(false), 200);
      }, 450);
    }

    // The page was put away and is shown again (see room.js). The match went on without you.
    cameBack() {
      if (this.match) { BB.hud.toast('You were away, so you are back in the lobby'); this.backToLobby({}); return; }
      if (!this.lobby.pending) return;
      this.matchInfo = null;
      if (this.host) { this.host.stop(); this.host = null; }
      if (this.matchRoom) { this.matchRoom.leave().catch(() => {}); this.matchRoom = null; }
      this.lobby.cancelPending(false);
    }

    // Back to the lobby after a match (or after leaving as a spectator).
    backToLobby(opts) {
      if (this.leaving) return;   // already on the way
      this.leaving = true;
      BB.hud.whiteout(true);
      BB.audio.play('teleport');
      setTimeout(() => {
        if (this.match) { this.match.closeShop(); this.match.dispose(); this.match = null; }
        if (this.host) { this.host.stop(); this.host = null; }
        if (this.matchRoom) { this.matchRoom.leave().catch(() => {}); this.matchRoom = null; }
        this.matchInfo = null; this.leaving = false;
        this.input.mining = false; this.input.enabled = true;   // the mouse stays captured
        BB.hud.showLobby();
        this.current = this.lobby;
        this.lobby.resume(opts);
        setTimeout(() => BB.hud.whiteout(false), 200);
      }, 450);
    }
  };

  // ---------------------------------------------------------------------------
  // Title screen: choose a name, a body and a color.
  // ---------------------------------------------------------------------------
  let profile = { name: '', body: 'blocky', color: COLORS[0] };
  // Load the saved look. Only known values are accepted.
  function loadProfile() {
    let p = {};
    try { p = JSON.parse(BB.store.get('bb-profile') || '{}') || {}; } catch (_) {}
    profile.name = BB.util.cleanName(p.name);
    if (p.body === 'round' || p.body === 'blocky') profile.body = p.body;
    if (COLORS.includes(p.color)) profile.color = p.color;
  }

  function drawChoices() {
    $('swatches').innerHTML = COLORS.map(c => `<button type="button" class="sw${c === profile.color ? ' on' : ''}" style="background:${c}" data-c="${c}" aria-label="Color ${c}"></button>`).join('');
    $('swatches').querySelectorAll('.sw').forEach(b => b.onclick = () => { profile.color = b.dataset.c; drawChoices(); });
    document.querySelectorAll('[name=body]').forEach(r => { r.checked = r.value === profile.body; r.onchange = () => { profile.body = r.value; }; });
  }

  function boot() {
    if (typeof THREE === 'undefined') { $('titleNote').textContent = 'Could not load the 3D library. Check your internet connection and reload.'; return; }
    loadProfile();
    $('name').value = profile.name || '';
    drawChoices();
    $('titleNote').textContent = BB.net.titleText();
    if (BB.arena) BB.arena.titleScreen();   // IU Arena version only
    // A plain button instead of a web form: some sites that show games inside
    // a frame switch forms off, and then a form button does nothing.
    $('name').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('go').click(); } };
    $('go').onclick = async () => {
      if (BB.game || $('go').disabled) return;
      const n = BB.util.cleanName($('name').value);
      if (!n) { $('nameErr').hidden = false; $('name').focus(); return; }
      $('nameErr').hidden = true;
      profile.name = n;
      BB.store.set('bb-profile', JSON.stringify(profile));
      BB.audio.unlock();
      // Capture the mouse right away (the cursor disappears and the mouse
      // turns the camera). This must happen during the click, so it is here.
      // If the browser refuses, the game uses the look fallback (see input.js).
      document.addEventListener('pointerlockerror', () => { BB._lockFailed = true; }, { once: true });
      // (A phone has no mouse.)
      if (!matchMedia('(pointer: coarse)').matches) try { const p = $('game').requestPointerLock(); if (p && p.catch) p.catch(() => { BB._lockFailed = true; }); } catch (_) { BB._lockFailed = true; }
      $('go').disabled = true; $('go').textContent = 'Connecting…';
      await BB.net.connect();
      try { BB.game = new BB.Game(profile); } catch (err) {
        console.error(err);
        if (document.pointerLockElement) document.exitPointerLock();   // give the mouse back
        $('go').disabled = false; $('go').textContent = 'Try again';
        $('titleNote').textContent = 'The 3D view could not start. Close other tabs or try another browser.';
        return;
      }
      $('title').hidden = true;
      BB.audio.play('enter');
      if (BB.store.firstTime()) BB.hud.help(true);
    };
  }
  // Saved settings may take a moment to arrive (IU Arena); then show the title.
  if (BB.store.ready) BB.store.ready.then(boot); else boot();
})();
