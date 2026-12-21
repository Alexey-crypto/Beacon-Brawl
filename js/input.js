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
