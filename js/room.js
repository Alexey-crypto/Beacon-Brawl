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
