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
