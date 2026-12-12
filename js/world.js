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
