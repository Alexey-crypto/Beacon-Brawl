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
