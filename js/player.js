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
    const C = BB.CONFIG, now = performance.now(), W = this.world, b = this.box, A = BB.audio;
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
      if (e <= step) { this.vel.x = wantX; this.vel.z = wantZ; } else { this.vel.x += ex / e * step; this.vel.z += ez / e * step; }
    };
    if (this.inWater) {
      push(C.WATER.accel);
    } else if (this.onGround) {
      push(len > 0 ? C.GROUND_ACCEL : C.GROUND_FRICTION);
    } else {
      // In the air you keep your speed (momentum) and can only steer a little.
      if (len > 0) push(C.AIR_ACCEL);
      const k = Math.max(0, 1 - C.AIR_DRAG * dt); this.vel.x *= k; this.vel.z *= k;
    }

    // ---- jumping (Silver = double jump) ----
    // Holding jump makes you jump again each time you land. The double jump in
    // the air still needs a new press, so holding never uses it up.
    const pressed = input.took('key: ') || input.took('jump');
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
  // rises up over you (like a crane), or swings a little to the side, and
  // keeps looking at you.
  updateCamera() {
    const b = this.box, W = this.world;
    const head = new THREE.Vector3(b.x, b.y + b.h - 0.2 - this.landDip, b.z);
    const cp = Math.cos(this.camPitch);
    const dir = new THREE.Vector3(Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), Math.cos(this.camYaw) * cp);
    // Sprinting widens the view a little, which makes speed feel faster.
    if (this.baseFov === undefined) this.baseFov = this.camera.fov;
    const fov = this.baseFov + (this.sprinting && this.moving ? BB.CONFIG.SPRINT_FOV : 0);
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
    // The camera direction turned sideways by "turn" (in radians).
    const turned = (turn) => new THREE.Vector3(Math.sin(this.camYaw + turn) * cp, dir.y, Math.cos(this.camYaw + turn) * cp);
    // Try the normal spot first, then higher above your head, then swung a
    // little to each side, until the camera fits at least MIN blocks away.
    const MIN = Math.min(2.2, this.camDist);
    let lift = 0, turn = 0, dist = -1;
    const roof = W.raycast(base.x, base.y, base.z, 0, 1, 0, 4.5);
    const maxLift = roof ? Math.max(0, roof.dist - 0.5) : 4;
    search:
    for (const t of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) {
      const d0 = turned(t);
      for (let l = 0; l <= maxLift + 0.001; l += 0.5) {
        const d = freeDist(base.clone().setY(base.y + l), d0);
        if (d > dist + 0.05) { dist = d; lift = l; turn = t; }
        if (d >= MIN) break search;
      }
    }
    // Move smoothly between spots, but jump at once if the smooth spot is blocked.
    const ease = (now, want, k) => now === undefined ? want : now + (want - now) * k;
    this.camLift = ease(this.camLift, lift, 0.15);
    this.camTurn = ease(this.camTurn, turn, 0.15);
    this.camNow = this.camNow === undefined || dist < this.camNow ? dist : ease(this.camNow, dist, 0.15);
    const start = base.clone().setY(base.y + this.camLift);
    let camDir = turned(this.camTurn);
    if (inBlock(spot.copy(start).addScaledVector(camDir, this.camNow))) {
      this.camLift = lift; this.camTurn = turn; this.camNow = dist;
      start.setY(base.y + lift); camDir = turned(turn);
    }
    this.camClose = false;   // your own character is shown
    this.camera.position.copy(start).addScaledVector(camDir, this.camNow);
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
