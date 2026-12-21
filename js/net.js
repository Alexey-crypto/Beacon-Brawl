// =============================================================================
// net.js — how the NORMAL version connects players (the room itself is in
// room.js). The IU Arena version does not contain this file.
//
//  1. ONLINE: when the game is opened as a Claude artifact, the platform's
//     "room" connects everyone who has the page open right now.
//  2. LOCAL TEST: when you open index.html yourself, every window of the game
//     on this computer joins the same room (using the browser's
//     BroadcastChannel). Open 2 windows = 2 players.
// =============================================================================
(function () {
  // The wire between the windows on this computer.
  const windowWire = (name, receive) => {
    const ch = new BroadcastChannel('beacon-brawl:' + name);
    ch.onmessage = e => receive(e.data);
    return { send: m => ch.postMessage(m), close: () => ch.close() };
  };

  Object.assign(BB.net, {
    titleText: () => window.claude ? 'Everyone who has this page open right now can join you.' : 'Local test mode: open this page in 2 windows on this computer for a 1v1, or 4 for Normal or 2v2.',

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
        this.mode = 'local'; this.room = new this.LocalRoom('lobby', windowWire); this._locals.push(this.room); this.canHost = true;
      } else {
        this.mode = 'offline'; this.room = new this.LocalRoom('lobby'); this.canHost = true;   // you can still walk around and practice alone
      }
      return this.room;
    },
  });
})();
