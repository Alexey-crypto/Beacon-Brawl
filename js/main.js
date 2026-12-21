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
