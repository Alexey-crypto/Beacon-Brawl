// =============================================================================
// hud.js — everything drawn ON TOP of the 3D view: health, hotbar, resources,
// Beacon status, messages, the shop, the help screen and big banners.
// Names typed by other players are always inserted as plain text (never HTML).
// =============================================================================
(function () {
  const $ = id => document.getElementById(id);
  const C = BB.CONFIG;
  const esc = BB.util.esc;

  const ICON = {
    sword: '<svg viewBox="0 0 24 24"><path d="M19 3l2 2-11 11-2-2z" fill="#d8e0f0"/><path d="M6 14l4 4-2 2-1-1-2 2-2-2 2-2-1-1z" fill="#8a6a3a"/></svg>',
    pickaxe: '<svg viewBox="0 0 24 24"><path d="M4 8c4-5 12-5 16 0l-2 1c-3-3-9-3-12 0z" fill="#c8d0e0"/><path d="M11 7h2l-1 15h-1z" fill="#8a6a3a" transform="rotate(-20 12 14)"/></svg>',
    push: '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="9" height="12" rx="2" fill="#4ff0dc"/><path d="M14 12h7m-3-3l3 3-3 3" stroke="#4ff0dc" stroke-width="2" fill="none"/></svg>',
    hand: '<svg viewBox="0 0 24 24"><rect x="6" y="8" width="12" height="11" rx="3" fill="#f0c9a0"/><rect x="6" y="5" width="3" height="6" rx="1.5" fill="#f0c9a0"/></svg>',
  };
  const ORE_CSS = { cu: '#ff8a3a', ag: '#e6ecf4', au: '#ffd23a', cr: '#c08aff', lum: '#4ff0dc' };
  const POWER = { cu: 'Copper: press F for a speed burst', ag: 'Silver: double jump', au: 'Gold: your hits push harder', cr: 'Crystal: hold Space to glide' };

  let toastT = 0, bannerT = 0;

  BB.hud = {
    init() {
      $('helpBtn').onclick = () => this.help(true);
      // Music on/off: the note button or the M key.
      const music = () => { const on = BB.music.toggle(); $('musicBtn').classList.toggle('off', !on); this.toast(on ? 'Music on' : 'Music off'); BB.audio.play('click'); };
      $('musicBtn').onclick = (e) => { music(); e.currentTarget.blur(); };
      $('musicBtn').classList.toggle('off', BB.store.get('bb-music') === 'off');
      $('helpClose').onclick = () => this.help(false);
      $('statsBtn').onclick = () => this.stats(true);
      $('statsClose').onclick = () => this.stats(false);
      $('shopClose').onclick = () => { if (BB.game && BB.game.match) BB.game.match.closeShop(); };
      $('leaveQueue').onclick = () => { if (BB.game && BB.game.lobby) BB.game.lobby.leaveQueue(); };
      $('toLobby').onclick = () => { if (BB.game && BB.game.match) BB.game.backToLobby({}); };
      addEventListener('keydown', e => {
        if (e.repeat || e.metaKey || e.ctrlKey || document.activeElement.tagName === 'INPUT') return;
        const k = BB.util.keyName(e);
        if (k === 'h') this.help($('help').hidden);
        if (k === 'm') music();
        if (k === 'g' && BB.game) this.stats($('stats').hidden);
        // Esc closes only the help or the stats (it must not also leave the queue or close the shop).
        if (k === 'escape' && !($('help').hidden && $('stats').hidden)) { if (!$('help').hidden) this.help(false); else this.stats(false); if (BB.game) BB.game.input.took('key:escape'); }
      });
      // After a click, a button must not stay selected: Space would press it again.
      document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#hud button'); if (b) b.blur(); });
    },
    help(show) { if ($('help').hidden === show) BB.audio.play('page'); $('help').hidden = !show; this.menuCursor(); if (BB.game) { if (show) BB.game.input.release(); else if (!BB.game.input.menuOpen()) BB.game.input.capture(); } },

    // ---- wins and stats (see stats.js) -------------------------------------------
    stats(show) {
      if (show && BB.game.current !== BB.game.lobby) return;   // only in the lobby
      if ($('stats').hidden === !show) return;
      BB.audio.play('page'); $('stats').hidden = !show; if (show) this.renderStats();
      this.menuCursor();
      if (show) BB.game.input.release(); else if (!BB.game.input.menuOpen()) BB.game.input.capture();
    },
    renderStats() {
      const L = BB.game.lobby, s = BB.stats.load(), [won, played] = BB.stats.total(s);
      const tile = (v, name) => `<div><b>${v}</b>${name}</div>`, share = (w, p) => p ? Math.round(w / p * 100) + '%' : '-';
      // Everybody in the lobby, the most wins first. Their own screens tell these numbers.
      const here = [{ name: L.me.name, wins: L.wins, me: true }, ...L.others.values()].sort((a, b) => b.wins[0] - a.wins[0] || a.wins[1] - b.wins[1]).slice(0, 12);
      const html = (played ? '' : '<p>Play your first match, and your numbers appear here. Practice does not count.</p>') +
        '<div class="tiles">' + tile(won, 'Wins') + tile(played, 'Matches') + tile(s.streak, 'Wins in a row') + tile(s.best, 'Best streak') + tile(s.ko, 'Knockouts') + tile(s.bk, 'Beacons broken') + tile(s.down, 'Knocked out') + tile(L.trophies, 'Parkour trophies') + '</div>' +
        '<h3>Modes</h3><table><tr><th>Mode</th><th>Matches</th><th>Wins</th><th>Won</th></tr>' + BB.MODES.filter(m => m.open).map(m => { const o = s.modes[m.id] || { p: 0, w: 0 }; return `<tr><td>${m.name} (${m.tag})</td><td>${o.p}</td><td>${o.w}</td><td>${share(o.w, o.p)}</td></tr>`; }).join('') + '</table>' +
        '<h3>In the lobby now</h3><table><tr><th>Player</th><th>Matches</th><th>Wins</th></tr>' + here.map(p => `<tr${p.me ? ' class="me"' : ''}><td>${esc(p.name)}${p.me ? ' (you)' : ''}</td><td>${p.wins[1]}</td><td>${p.wins[0]}</td></tr>`).join('') + '</table>';
      if (html !== this.statsBefore || !$('statsBody').innerHTML) { this.statsBefore = html; $('statsBody').innerHTML = html; }
    },
    // The table at the end of a match: the winners first, then the most knockouts.
    results(m, winner, mine) {
      const rows = [...m.players].sort((a, b) => (b.team === winner) - (a.team === winner) || a.team - b.team || b.ko - a.ko);
      $('results').innerHTML = '<table><tr><th>Player</th><th>Knockouts</th><th>Beacons</th><th>Knocked out</th></tr>' + rows.map(p => `<tr${p.slot === m.mySlot ? ' class="me"' : ''}><td><i style="background:${BB.TEAMS[p.team].css}"></i>${esc(p.name)}</td><td>${p.ko}</td><td>${p.bk}</td><td>${p.down}</td></tr>`).join('') + '</table>' +
        (mine ? '<p>Win number ' + BB.stats.total(mine)[0] + (mine.streak > 1 ? ' · ' + mine.streak + ' in a row!' : '') + '</p>' : '');
      $('results').hidden = false; $('toast').hidden = true; document.body.classList.add('over');   // hides the hotbar and buttons behind it
    },

    // ---- lobby -----------------------------------------------------------------
    showLobby() {
      $('endgame').hidden = true; document.body.classList.remove('over');
      document.body.dataset.scene = 'lobby';
      $('hud').hidden = false;
      $('beacons').innerHTML = ''; $('feed').innerHTML = '';
      this.banner(null); this.queue(null);
    },
    lobbyCount(n) {
      const mode = BB.net.mode;
      $('net').textContent = mode === 'online' ? 'Online · ' + n + ' in the lobby' : mode === 'local' ? 'Local test · ' + n + ' window' + (n === 1 ? '' : 's') + ' open' : 'Offline';
    },
    queue(text) {
      $('queue').hidden = !text;
      if (text) $('queueText').textContent = text;
    },
    tickLobby(lobby) {
      $('clock').textContent = BB.Sky.clockText();
      if (!$('stats').hidden && performance.now() > (this.statsAt || 0)) { this.statsAt = performance.now() + 1000; this.renderStats(); }   // people come and go
      const P = lobby.player.box;
      const nearPad = lobby.map.pads.find(p => Math.hypot(P.x - p.x, P.z - p.z) < 5);
      const waiting = m => { const n = lobby.queueList(m.id).length; return n && ', ' + n + ' waiting now'; };
      // Near a parkour course? Each course has an area around it.
      const near = lobby.map.trophies.find(T => Math.hypot(P.x - T.area[0], P.z - T.area[1]) < T.area[2]);
      this.prompt(lobby.pending ? '' : near ? (lobby.trophyArmed ? near.hint : 'Trophy claimed! Jump down and climb again to win another')
        : lobby.queued ? '' : BB.net.mode === 'offline' ? 'Matches can\'t start on this page' : nearPad ? (nearPad.mode.open ? 'Step on the glowing pad to join ' + nearPad.mode.name + ' (' + nearPad.mode.n + ' players' + (waiting(nearPad.mode) || '') + ')' : nearPad.mode.name + ' opens in a later update') : 'Portals: red 1v1 · blue 4 players · green 2v2');
    },

    // ---- match -----------------------------------------------------------------
    showMatch(m) {
      document.body.dataset.scene = 'match'; document.body.classList.remove('over');
      this.stats(false);
      this.queue(null);
      this.buildHotbar(m);
      this.updateInventory(m); this.updateHealth(m); this.updateBeacons(m);
    },
    buildHotbar(m) {
      const hb = $('hotbar');
      hb.innerHTML = BB.HOTBAR.map((h, i) => `<button class="slot" data-i="${i}"><span class="k">${i + 1}</span><span class="ic" id="ic${i}"></span><span class="n" id="n${i}"></span></button>`).join('');
      hb.querySelectorAll('.slot').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); m.slot = +b.dataset.i; if (m.slot === 3 && b.classList.contains('on')) m.shapeIdx = BB.nextShape(m.shapeIdx, m.myInv()); }));
    },
    updateInventory(m) {
      const inv = m.myInv(); if (!inv) return;
      BB.HOTBAR.forEach((h, i) => {
        const ic = $('ic' + i), n = $('n' + i); if (!ic) return;
        if (h === 'sword' || h === 'pickaxe' || h === 'push') { ic.innerHTML = inv[h] ? ICON[h] : ICON.hand; n.textContent = inv[h] ? '' : 'shop'; }
        else if (h === 'block') {
          const s = BB.PLACE_SHAPES[m.shapeIdx];
          ic.innerHTML = `<img alt="" src="${BB.tileDataURL(BB.faceTile(s.block, 'side'))}">`;
          n.textContent = inv.blocks[s.id] || 0;
        } else { ic.innerHTML = `<i style="background:${ORE_CSS[h]}"></i>`; n.textContent = inv[h] || 0; }
      });
      $('res').innerHTML = BB.RESOURCES.map(r => `<span><i style="background:${r.css}"></i>${r.name} <b>${inv[r.id] || 0}</b></span>`).join('');
      $('teaN').textContent = inv.tea; $('tea').classList.toggle('none', !inv.tea);
      $('gustN').textContent = inv.gust; $('gust').classList.toggle('none', !inv.gust);
      const tier = m.players[m.mySlot].armor;
      $('armor').textContent = C.ARMOR[tier].name;
      $('armor').style.color = C.ARMOR[tier].color;
      if (m.shopOpen) this.renderShop(m);
    },
    updateHealth(m) {
      const p = m.players[m.mySlot]; if (!p) return;
      const f = Math.max(0, p.hp) / C.MAX_HP;
      $('hpFill').style.width = (f * 100) + '%';
      $('hpFill').style.background = f > 0.5 ? '#5adf7a' : f > 0.25 ? '#ffd24a' : '#ff5a5a';
      $('hpText').textContent = (Math.round(p.hp * 2) / 2) + ' / ' + C.MAX_HP;
    },
    updateBeacons(m) {
      // One card for every Beacon, with everybody who lives there.
      $('beacons').innerHTML = m.beacons.map((b, team) => {
        const T = BB.TEAMS[team], all = m.players.filter(p => p.team === team), out = all.every(p => p.out), pair = all.length > 1;
        const state = out ? 'Out' : b.broken ? 'No Beacon' : !pair && !all[0].alive && m.started ? 'Respawning' : 'Lit';
        const pct = b.broken ? 0 : Math.round(b.hp / C.BEACON_HP * 100);
        // With a partner: what happens to each of the two, and your partner's health.
        const more = p => !pair || out ? '' : p.out ? 'out' : !p.alive && m.started ? 'back soon' : m.partner(p) && m.started ? '♥ ' + Math.ceil(p.hp) : '';
        return `<div class="bcn${out ? ' out' : ''}${team === m.myTeam ? ' me' : ''}" style="--t:${T.css}">
          ${all.map(p => `<div class="bn${pair && p.out ? ' gone' : ''}"><i></i><span>${esc(p.name)}${p.slot === m.mySlot ? ' (you)' : ''}</span><em>${more(p)}</em></div>`).join('')}
          <div class="bar"><div style="width:${pct}%"></div>${b.shield > 0 ? '<span class="sh">+' + Math.ceil(b.shield) + '</span>' : ''}</div>
          <div class="bs">${state}${b.broken ? '' : Object.keys(b.up).map(u => `<i class="up" style="background:${C.UPGRADES[u].color}"></i>`).join('')}</div></div>`;
      }).join('');
    },
    alertBeacon() { const el = document.querySelector('.bcn.me'); if (el) { el.classList.remove('alert'); void el.offsetWidth; el.classList.add('alert'); } },
    powerHint(held) { return POWER[held] ? POWER[held] + (held === 'cu' ? '' : ' (works while you hold it)') : 'Hold an ore (keys 5 to 8) to use its power'; },

    tick(m, now) {
      $('clock').textContent = BB.Sky.clockText();
      document.querySelectorAll('#hotbar .slot').forEach((b, i) => b.classList.toggle('on', i === m.slot));
      const held = m.held(), inv = m.myInv(), touch = document.body.classList.contains('touch');
      let tip = '';
      if (inv) {
        const h = BB.HOTBAR[m.slot];
        if (h === 'block') tip = BB.PLACE_SHAPES[m.shapeIdx].name + (touch ? ' blocks · Place builds · Shape changes the shape' : ' blocks · right-click to place · Q to change shape');
        else if (POWER[h]) tip = inv[h] > 0 ? POWER[h] : 'Mine ' + { cu: 'Copper', ag: 'Silver', au: 'Gold', cr: 'Crystal' }[h] + ' ore to unlock this power';
        else if (h === 'lum') tip = 'Lumite: from the middle island. Buys the best armor, Beacon upgrades and light bridges';
        else if (held === 'hand' && (h === 'sword' || h === 'pickaxe' || h === 'push')) tip = 'You do not own a ' + (h === 'push' ? 'push tool' : h) + ' yet. Buy one at your shop';
      }
      $('tip').textContent = tip;
      // Power status.
      const P = m.player;
      const burst = P.burstReadyAt > now ? 'Speed burst ready in ' + Math.ceil((P.burstReadyAt - now) / 1000) + ' s' : '';
      $('power').textContent = burst;
      // Ember tea: the cup fills up while you drink.
      const me = m.players[m.mySlot], sipping = m.drinking(m.mySlot);
      $('tea').style.setProperty('--p', sipping ? Math.min(100, (now - me.drinkAt) / C.TEA.DRINK_S / 10) + '%' : '0%');
      // The endgame timer.
      const g = m.started && !m.over && !m.info.practice && m.end, el = $('endgame');
      el.hidden = !g;
      if (g) {
        const s = Math.max(0, Math.ceil(g.left)), time = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        const text = { calm: 'Beacons fade in ', soon: 'Beacons fade in ', fade: 'Islands crumble in ', crumble: 'Last stand in ', last: 'Last ground: ', end: 'The end' }[g.stage] + (g.stage === 'end' ? '' : time);
        if (el.textContent !== text) el.textContent = text;
        el.classList.toggle('hot', g.stage !== 'calm');
      }
      // Prompts.
      let pr = '';
      if (!m.over && m.started && m.mySlot >= 0 && m.players[m.mySlot].alive) {
        if (me.hp <= C.MAX_HP * 0.4 && me.inv.tea > 0 && !sipping) pr = touch ? 'Low health! Tap Drink for Ember tea' : 'Low health! Press T to drink Ember tea';
        if (m.nearShop() && !m.shopOpen) pr = touch ? 'Tap Shop to open your shop' : 'Press E to open your shop';
        if (g && g.edge < Infinity && g.edge > C.ENDGAME.LAST_RADIUS && Math.hypot(P.box.x - 0.5, P.box.z - 0.5) > g.edge - 5) pr = 'The ground breaks off here! Go to the middle';
      }
      if (m.deadUntil) { const s = Math.ceil((m.deadUntil - now) / 1000); if (s > 0) $('bannerSub').textContent = 'Back in ' + s + ' s'; }
      this.prompt(pr);
      $('toLobby').hidden = !(m.mySlot < 0 || m.players[m.mySlot].out || m.over);
    },

    // ---- shop ------------------------------------------------------------------
    openShop(m) { $('shop').hidden = false; this.renderShop(m); this.menuCursor(); },
    closeShop() { $('shop').hidden = true; this.menuCursor(); },
    // Show the mouse cursor over the game only while a menu (shop, help, stats) is open.
    menuCursor() { document.body.classList.toggle('menu', !$('shop').hidden || !$('help').hidden || !$('stats').hidden); },
    renderShop(m) {
      const inv = m.myInv(), me = m.players[m.mySlot], b = m.beacons[m.myTeam];
      const groups = [...new Set(C.SHOP.map(i => i.group))];
      const late = !!m.end && m.end.stage !== 'calm' && m.end.stage !== 'soon';   // the Beacons are fading
      $('shopBody').innerHTML = groups.map(g => `<h3>${g}</h3><div class="grid">` + C.SHOP.filter(i => i.group === g).map(item => {
        const cost = Object.entries(item.cost).map(([r, n]) => { const R = BB.RESOURCES.find(x => x.id === r); return `<span class="cost${(inv[r] || 0) < n ? ' short' : ''}"><i style="background:${R.css}"></i>${n} ${R.name}</span>`; }).join(' ');
        const owned = (item.give.tool && inv[item.give.tool]) || (item.give.armor && me.armor >= item.give.armor) || (item.give.tea && inv.tea >= C.TEA.MAX) || (item.give.gust && inv.gust >= C.GUST.MAX) || ((item.give.shield || item.give.up || item.give.repair) && b.broken) || (item.give.up && b.up[item.give.up]) || (item.give.repair && (b.hp >= C.BEACON_HP || late));
        const afford = Object.entries(item.cost).every(([r, n]) => (inv[r] || 0) >= n);
        return `<button class="item" data-id="${item.id}" ${owned || !afford ? 'disabled' : ''}><b>${item.name}</b><small>${item.desc}</small><span>${owned ? (item.group === 'Beacon' && b.broken ? 'Beacon broken' : item.give.tea || item.give.gust ? 'You carry ' + (item.give.tea ? inv.tea : inv.gust) + ' (full)' : item.give.repair ? (late ? 'Too late' : 'Full health') : 'Owned') : cost}</span></button>`;
      }).join('') + '</div>').join('');
      $('shopRes').innerHTML = BB.RESOURCES.map(r => `<span><i style="background:${r.css}"></i>${inv[r.id] || 0}</span>`).join('');
      $('shopBody').querySelectorAll('.item').forEach(el => el.onclick = () => { m.buy(el.dataset.id); BB.audio.play('click'); });
    },

    // ---- messages ----------------------------------------------------------------
    feed(text, color) {
      const el = document.createElement('div');
      el.textContent = text; if (color) el.style.borderColor = color;
      $('feed').prepend(el);
      while ($('feed').children.length > 6) $('feed').lastChild.remove();
      setTimeout(() => el.classList.add('old'), 9000);
    },
    toast(text) {
      const t = $('toast'); t.textContent = text; t.hidden = false;
      clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
    },
    prompt(text) { const p = $('prompt'); p.textContent = text || ''; p.hidden = !text; },
    banner(title, sub, ms) {
      clearTimeout(bannerT);
      const b = $('banner'); $('results').hidden = true;
      if (!title) { b.hidden = true; return; }
      $('bannerTitle').textContent = title; $('bannerSub').textContent = sub || '';
      b.hidden = false;
      if (ms) bannerT = setTimeout(() => { b.hidden = true; }, ms);
    },
    flash() { const f = $('hurt'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
    whiteout(on) { $('whiteout').classList.toggle('on', on); },
  };
})();
