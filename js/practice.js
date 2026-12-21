// =============================================================================
// practice.js — PRACTICE ALONE: the same match code with only you in it, for
// while you wait. No opponents and no winner, and it does not count in your
// stats. The other islands and their Beacons are there to explore.
// =============================================================================
(function () {
  const $ = id => document.getElementById(id);
  let switching = 0;

  // Start practice, or go back to the lobby.
  BB.practice = function () {
    const g = BB.game;
    if (!g || g.lobby.pending || performance.now() < switching) return;
    if (g.match && !g.match.info.practice) return;
    switching = performance.now() + 1500;
    if (g.match) { g.match.over = true; g.backToLobby({}); return; }
    if (g.lobby.queued) g.lobby.leaveQueue();
    const me = g.profile, peer = BB.net.myPeer;
    g.prepareMatch({ id: 'solo' + BB.util.id(8), practice: true, seed: Math.floor(Math.random() * 2147483647), host: peer,
      players: [{ peer, slot: 0, name: me.name, color: me.color, body: me.body }] }, true);
    g.enterMatch();
  };
  $('practiceBtn').onclick = () => { $('practiceBtn').blur(); BB.practice(); };
  addEventListener('keydown', e => { if (BB.util.keyName(e) === 'p' && !e.repeat && !e.metaKey && !e.ctrlKey && document.activeElement.tagName !== 'INPUT') BB.practice(); });
  setInterval(() => {
    const g = BB.game, m = g && g.match, b = $('practiceBtn');
    b.hidden = !g || (m ? !m.info.practice : !!g.lobby.pending);
    const text = (m ? 'Leave practice' : 'Practice alone') + (document.body.classList.contains('touch') ? '' : ' (P)');
    if (b.textContent !== text) b.textContent = text;
  }, 200);
})();
