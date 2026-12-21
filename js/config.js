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
