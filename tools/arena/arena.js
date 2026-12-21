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
  const plain = BB.store;      // the normal browser storage, used when Arena is not there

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
    if (!iu) { plain.set(SAVE_KEY, text); return Promise.resolve(true); }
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
      if (!iu && key !== 'bb-profile') plain.set(key, value);   // shared with the normal version on this site
      save().then(ok => { if (!ok && iu && BB.game) BB.hud.toast('Progress is not saved yet. It is tried again at your next trophy or setting.'); });
    },
  };

  // The stats of the normal version on this site, if there are any.
  function plainStats() { try { return JSON.parse(plain.get('bb-stats')); } catch (_) { return null; } }

  async function load() {
    let text = null;
    try { text = iu ? await Promise.race([iu.storage.getItem(SAVE_KEY), wait(4000).then(() => { throw Error('slow'); })]) : plain.get(SAVE_KEY); }
    catch (_) { if (iu) canSave = false; }          // could not read: never overwrite what may be there
    if (typeof text !== 'string') { if (iu) return; text = '{"v":1}'; }
    let d = null;
    try { d = JSON.parse(text); } catch (_) {}
    if (!d || typeof d !== 'object') return;        // damaged: start fresh
    if (d.v !== 1) { canSave = !(d.v > 1); return; }   // made by a newer game: leave it alone
    readSave(d);
    if (!iu) readSave({ ...progress, trophies: Math.max(progress.trophies, parseInt(plain.get('bb-trophies'), 10) || 0),
      view: plain.get('bb-view') || progress.view, music: plain.get('bb-music') || progress.music, stats: plainStats() || progress.stats });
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
  // The game's LocalRoom (net.js) already does the hard part: who is here,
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

    wire(name) {
      const w = {
        onmessage: null,
        postMessage: m => {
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
        if (!w || !w.onmessage) continue;
        if (m.t === 'pres' && newest && m.p && typeof m.p === 'object' && !Array.isArray(m.p)) w.onmessage({ data: { t: 'pres', p: m.p, from: d.b } });
        else if (m.t === 'hello' || m.t === 'bye') w.onmessage({ data: { t: m.t, from: d.b } });
        else if (m.t === 'ev' && (m.topic === 'mm' || m.topic === 'ev')) w.onmessage({ data: { t: 'ev', topic: m.topic, data: m.data, from: d.b } });
      }
    },
    gone(b) { for (const w of [...this.wires.values()]) if (w.onmessage) w.onmessage({ data: { t: 'bye', from: b } }); },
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
  // Opened outside IU Arena, for example as the arena/ page on GitHub Pages.
  if (!iu) BB.net.offlineText = /\/arena\/(index\.html)?$/.test(location.pathname)
    ? 'Matches can\'t start on this page. To play Duels, Normal or Doubles, use the link without "arena/" at the end.'
    : 'Matches can\'t start on this page, only on IU Arena. You can practice alone here.';
  const quietWire = () => ({ onmessage: null, postMessage() {}, close() {} });   // practice: nobody else listens
  const net = BB.net, LocalRoom = net.LocalRoom, joinNormal = net.joinMatchRoom;
  net.connect = async function () {
    if (this.room) return this.room;
    this.canHost = true;
    this.mode = iu ? 'online' : 'offline';
    this.room = new LocalRoom('lobby', iu ? n => hub.wire(n) : quietWire);
    this._locals.push(this.room);
    enterRoom(r => hub.room(r), m => hub.receive(m), () => hub.offline());
    return this.room;
  };
  net.joinMatchRoom = function (name) {
    if (name.startsWith('m-solo')) return Promise.resolve(new LocalRoom(name, quietWire));
    return joinNormal.call(this, name);
  };
  const countText = BB.hud.lobbyCount;
  BB.hud.lobbyCount = function (n) {
    countText.call(this, n);
    if (!iu) $('net').textContent = 'Practice only';
    else if (!hub.up) $('net').textContent = 'Connecting…';
  };

  // ---------------------------------------------------------------------------
  // 4. PRACTICE: the same match code with only you in it. No opponents, no
  //    winner; the other islands and their Beacons are there to explore.
  // ---------------------------------------------------------------------------
  const pb = document.createElement('button');
  pb.id = 'practiceBtn'; pb.type = 'button';
  $('hud').append(pb);
  let switching = 0;
  function practice() {
    const g = BB.game;
    if (!g || g.lobby.pending || performance.now() < switching) return;
    if (g.match && !g.match.info.practice) return;
    switching = performance.now() + 1500;
    if (g.match) { g.match.over = true; g.backToLobby({}); return; }
    if (g.lobby.queued) g.lobby.leaveQueue();
    const me = g.profile;
    g.prepareMatch({ id: 'solo' + BB.util.id(8), practice: true, seed: Math.floor(Math.random() * 2147483647), host: net.myPeer,
      players: [{ peer: net.myPeer, slot: 0, name: me.name, color: me.color, body: me.body }] }, true);
    g.enterMatch();
  }
  pb.onclick = () => { pb.blur(); practice(); };
  addEventListener('keydown', e => { if (BB.util.keyName(e) === 'p' && !e.repeat && !e.metaKey && !e.ctrlKey) practice(); });
  setInterval(() => {
    const g = BB.game, m = g && g.match;
    pb.hidden = !g || (m ? !m.info.practice : !!g.lobby.pending);
    const key = document.body.classList.contains('touch') ? '' : ' (P)';
    const text = (m ? 'Leave practice' : 'Practice alone') + key;
    if (pb.textContent !== text) pb.textContent = text;
  }, 200);

  // ---------------------------------------------------------------------------
  // 5. TESTS. Arena calls these. They report what the game really shows.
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
