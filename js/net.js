// =============================================================================
// net.js — how players' games talk to each other.
//
// Two ways to connect, with the SAME set of commands, so the rest of the game
// does not care which one is used:
//
//  1. ONLINE: when the game is opened as a published Claude artifact, the
//     platform's "room" connects everyone who has the page open right now.
//  2. LOCAL TEST: when you open index.html from your computer, every browser
//     tab/window of the game on this computer joins the same local room
//     (using the browser's BroadcastChannel). Open 2 windows = 2 players.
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
  // --------------------------------------------------------------------------
  // Local test room over BroadcastChannel (only this computer).
  // --------------------------------------------------------------------------
  const TAB_ID = BB.util.id(16);

  class LocalRoom {
    // makeWire(name) returns the "wire" that carries the messages. Normally
    // that is a BroadcastChannel; the IU Arena version passes its own.
    constructor(name, makeWire) {
      this.name = name;
      this.mine = {};                    // my presence
      this.others = new Map();           // peer -> { presence, updatedAt, seen }
      this.topics = new Map();           // topic -> Set of handlers
      this.peerFns = new Set();
      this.snap = Object.freeze([]);
      this.pendingChange = { joined: [], left: [], updated: [] };
      this.makeWire = makeWire || (n => typeof BroadcastChannel === 'function' ? new BroadcastChannel('beacon-brawl:' + n)
        : { onmessage: null, postMessage() {}, close() {} });   // a browser without it: you can still walk around alone
      this.ch = this.makeWire(name);
      this.ch.onmessage = (e) => this.recv(e.data);
      this.alive = true;
      this.post({ t: 'hello' });
      this.sendPresence();
      this.hb = setInterval(() => { this.sendPresence(); this.expire(); }, 1000);
      this.rebuild(true);
    }
    post(m) { if (this.alive) { m.from = TAB_ID; try { this.ch.postMessage(m); } catch (_) {} } }
    sendPresence() { this.post({ t: 'pres', p: this.mine }); }
    recv(m) {
      if (!m || m.from === TAB_ID) return;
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
      const me = from === TAB_ID;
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
      const list = [{ peer: TAB_ID, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: Object.freeze({ ...this.mine }), updatedAt: Date.now() }];
      for (const [p, o] of this.others) list.push({ peer: p, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: o.presence, updatedAt: o.updatedAt });
      this.snap = Object.freeze(list);
      if (first) this.pendingChange.joined.push(TAB_ID);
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
      setTimeout(() => this.deliver(topic, data, TAB_ID), 0);   // you hear your own messages too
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
      if (!this.alive) return Promise.resolve();
      this.post({ t: 'bye' });
      this.alive = false; clearInterval(this.hb); this.ch.close(); this.topics.clear(); this.peerFns.clear();
      return Promise.resolve();
    }
  }
  addEventListener('pagehide', () => { for (const r of BB.net._locals) r.leave(); });
  // Coming back with the browser's Back button can show the old page again,
  // which has already left its rooms. Start fresh.
  addEventListener('pageshow', e => { if (e.persisted && BB.game) location.reload(); });

  BB.net = {
    mode: 'offline',      // 'online' | 'local' | 'offline'
    offlineText: 'Matches can\'t start here: this browser can\'t connect to other players.',   // shown on the pads while offline
    room: null,           // the lobby room (everyone)
    canHost: false,       // may this player run a match (send messages)?
    myPeer: TAB_ID,
    LocalRoom,
    droppedAt: 0,         // when my connection was last lost (0 = never)
    _locals: [],

    // Connect to the lobby room. Online if the platform offers it, else local.
    async connect() {
      let room = null;
      if (window.claude && typeof window.claude.use === 'function') {
        try {
          room = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 10000))]);
        } catch (_) { room = null; }
      }
      if (room) {
        this.mode = 'online'; this.room = room;
        // Find out which peer id is "me" once the room reports in.
        await new Promise(res => {
          const stop = room.onPeers(ch => { const me = ch.peers.find(p => p.sameTab); if (me) { this.myPeer = me.peer; stop(); res(); } });
          setTimeout(res, 4000);
        });
        // Remember when the connection drops (see Match.onPeers).
        let wasUp = false;
        if (room.onConnection) room.onConnection(up => { if (wasUp && !up) this.droppedAt = performance.now(); wasUp = up; });
        // Can I send messages? (Hosting a match needs it.)
        try { await room.emit('ping', {}); this.canHost = true; } catch (e) { this.canHost = false; }
      } else if (typeof BroadcastChannel === 'function') {
        this.mode = 'local'; this.room = new LocalRoom('lobby'); this._locals.push(this.room); this.canHost = true;
      } else {
        this.mode = 'offline'; this.room = new LocalRoom('lobby'); this.canHost = true;
      }
      return this.room;
    },

    async joinMatchRoom(name) {
      const r = await this.room.join(name);
      if (r instanceof LocalRoom) this._locals.push(r);
      return r;
    },
  };
})();
