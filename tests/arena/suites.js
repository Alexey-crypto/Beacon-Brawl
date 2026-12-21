// The browser checks for both versions of the game. Started by run.py.
// "IU" here is a SIMULATION written for these tests, not the real Arena.
const { chromium } = require(process.env.PW);
const fs = require('fs');
const GAME = fs.readFileSync(process.env.GAME, 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (ok, text) => { console.log((ok ? '  ok    ' : '  FAIL  ') + text); if (!ok) failed++; };

// ---------------------------------------------------------------------------
// The launch test from the Arena instructions, unchanged.
// ---------------------------------------------------------------------------
async function checkLaunch(browser, html, touch) {
  const viewport = touch ? {width:390,height:844} : {width:1280,height:720}
  const ctx = await browser.newContext({viewport, hasTouch:touch, isMobile:touch, offline:true, serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), issues = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', e => issues.push(e.name))
    page.on('dialog', d => { issues.push('dialog'); d.dismiss().catch(()=>{}) })
    await ctx.route('**/*', route => { issues.push('external'); return route.abort() })
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>')
    const [f] = await Promise.all([
      page.waitForEvent('framenavigated', {predicate: frame => frame.url()==='about:srcdoc'}),
      page.locator('iframe').evaluate((f, code) => { f.srcdoc = code }, html)
    ])
    await f.waitForLoadState()
    const state = () => f.evaluate(async () => {
      const value = await globalThis.IUArenaTest.state()
      if (!['string','number','boolean'].includes(typeof value)) throw Error('state')
      return String(value).slice(0,512)
    })
    const before = await state()
    const start = f.locator('[data-iu-start]').first()
    const r = await start.count() ? await start.boundingBox() : null
    const x = r ? r.x+r.width/2 : viewport.width/2
    const y = r ? r.y+r.height/2 : viewport.height/2
    if (touch) await page.touchscreen.tap(x,y)
    else { await page.mouse.click(x,y); await page.keyboard.press('ArrowRight') }
    await page.waitForTimeout(700)
    if (before === await state()) issues.push('input')
    if (await f.evaluate(() => document.documentElement.scrollWidth > innerWidth+5)) issues.push('width')
    if (issues.length) throw Error(viewport.width+' '+issues.join(', '))
  } finally { await ctx.close() }
}

// ---------------------------------------------------------------------------
// The simulated Arena. Inside each game frame: an IUArena object. In the page
// around the frames: a small "server" with the room, the rules and the faults.
// ---------------------------------------------------------------------------
function insideGame({ id, saved, slowStorage }) {
  const fns = {}, data = new Map(Object.entries(saved));
  const tell = m => parent.postMessage({ sim: id, ...m }, '*');
  addEventListener('message', e => { const m = e.data; if (m && m.simEvent) for (const f of fns[m.simEvent] || []) f(m.detail); });
  globalThis.IUArena = {
    on: (name, fn) => { (fns[name] = fns[name] || []).push(fn); },
    join: () => tell({ do: 'join' }),
    send: d => tell({ do: 'send', text: JSON.stringify(d) }),
    storage: {
      getItem: k => { const v = data.has(k) ? data.get(k) : null; return slowStorage ? new Promise(r => setTimeout(() => r(v), 150)) : v; },
      setItem: (k, v) => { if (typeof v !== 'string') throw Error('text only'); data.set(k, v); tell({ do: 'save', k, v }); },
    },
  };
}
function aroundGames() {
  const S = window.S = { saves: {}, room: new Map(), frames: {}, sent: {}, log: [], joins: {}, most: 0, biggest: 0, twice: false, n: 0 };
  const emit = (f, simEvent, detail) => S.frames[f] && S.frames[f].contentWindow.postMessage({ simEvent, detail }, '*');
  S.roster = () => { for (const [f, id] of S.room) emit(f, 'room', { self: id, players: [...S.room.values()].map(id => ({ id })) }); };
  S.drop = f => { S.room.delete(f); emit(f, 'offline', {}); S.roster(); };
  addEventListener('message', e => {
    const m = e.data; if (!m || !m.sim) return;
    const f = m.sim;
    if (m.do === 'join') { S.joins[f] = (S.joins[f] || 0) + 1; if (S.blocked === f) return; if (!S.room.has(f) && S.room.size < 8) S.room.set(f, f + '-' + ++S.n); setTimeout(S.roster, 20); }
    if (m.do === 'save') { (S.saves[f] = S.saves[f] || {})[m.k] = m.v; setTimeout(() => emit(f, 'saved', { rev: ++S.n }), 30); }
    if (m.do === 'send' && S.room.has(f)) {
      const now = performance.now(), t = (S.sent[f] = (S.sent[f] || []).filter(t => now - t < 1000)); t.push(now);
      S.most = Math.max(S.most, t.length); S.biggest = Math.max(S.biggest, new TextEncoder().encode(m.text).length);
      const from = S.room.get(f);
      S.last = { from, text: m.text };
      for (const g of S.room.keys()) if (g !== f) for (let i = 0; i < (S.twice ? 2 : 1); i++) emit(g, 'message', { from, data: JSON.parse(m.text) });
    }
  });
}
const withIU = opts => GAME.replace('<head>', () => '<head><script>(' + insideGame + ')(' + JSON.stringify({ saved: {}, ...opts }) + ')</script>');

async function table(browser, names, { lock = true, touch = false, saved = {}, size, slowStorage } = {}) {
  const viewport = size || (touch ? { width: 390, height: 844 } : { width: 1280, height: 720 });
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, offline: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push('error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/pointer lock/i.test(m.text())) errors.push(m.text()); });
  page.on('request', r => { if (!/^(about|data|blob):/.test(r.url())) errors.push('outside: ' + r.url()); });
  const n = names.length, w = n > 1 ? '50%' : '100%', h = n > 2 ? '50%' : '100%';
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;height:100%}iframe{border:0;float:left;width:' + w + ';height:' + h + '}</style>');
  await page.evaluate('(' + aroundGames + ')()');
  const g = {};
  for (const name of names) {
    const open = async savedNow => {
      const old = await page.$('#' + name); if (old) await old.evaluate(f => f.remove());
      const el = await page.evaluateHandle(([name, html, lock]) => new Promise(r => {
        const f = document.createElement('iframe'); f.id = name; f.setAttribute('sandbox', 'allow-scripts' + (lock ? ' allow-pointer-lock' : '')); f.srcdoc = html; f.onload = () => r(f);
        S.frames[name] = f; document.body.append(f);
      }), [name, withIU({ id: name, saved: savedNow || saved, slowStorage }), lock]);
      g[name] = await el.contentFrame();
    };
    g['open_' + name] = open; await open();
  }
  return { ctx, page, g, errors };
}
const hook = (f, name) => f.evaluate(n => globalThis.IUArenaTest[n](), name);
const until = async (fn, ms = 20000) => { const end = Date.now() + ms; let v; while (!(v = await fn()) && Date.now() < end) await sleep(100); return v; };
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' }); };
const enter = async f => { await f.locator('#go').click(); await f.locator('#helpClose').click(); };
// ---------------------------------------------------------------------------
// ONE GAME ON BOTH SITES. The comparison from the Arena instructions, unchanged.
// ---------------------------------------------------------------------------
async function checkParity(original, arena) {
  async function inspect(page) {
    const controls = await page.evaluate(() => Array.from(
      document.querySelectorAll('button,select,[role="button"]')
    ).filter(e => e.checkVisibility({visibilityProperty:true,opacityProperty:true}))
      .map(e => (e.id || e.getAttribute('aria-label') || e.innerText.trim()) +
        (e.options ? '/' + e.options.length : '') + (e.disabled ? '/disabled' : '')));
    // Observe live contexts without calling getContext() or changing the game.
    const cdp = await page.context().newCDPSession(page);
    const gl = [];
    try {
      for (const type of ['WebGLRenderingContext','WebGL2RenderingContext']) {
        const {result} = await cdp.send('Runtime.evaluate',{expression:'window.'+type+'?.prototype'});
        if (!result.objectId) continue;
        const {objects} = await cdp.send('Runtime.queryObjects',{prototypeObjectId:result.objectId});
        const list = await cdp.send('Runtime.callFunctionOn',{
          objectId:objects.objectId,returnByValue:true,
          functionDeclaration:'function(){return this.filter(g => !g.isContextLost() && g.canvas?.isConnected && g.canvas.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(g => g.canvas.id || "canvas")}'
        });
        if (list.exceptionDetails) throw Error('Cannot inspect WebGL');
        gl.push(...list.result.value.map(id => type + '/' + id));
      }
    } finally { await cdp.detach(); }
    return [...gl,...controls];
  }
  const expected = await inspect(original), actual = await inspect(arena);
  if (!expected.length) throw Error('Add checks for this scene');
  const missing = expected.filter(key => {
    const i = actual.indexOf(key);
    if (i < 0) return true;
    actual.splice(i,1);
    return false;
  });
  if (missing.length) throw Error('Compare with original: ' + missing.join(', '));
}

// A SIMULATED Arena room for pages of their own (not the real one): the pages of one browser are the players.
function arenaRoom() {
  const id = 'p' + Math.random().toString(36).slice(2), fns = {}, data = new Map(), all = new Set([id]); let ch = null;
  const tell = (n, d) => { for (const f of fns[n] || []) f(d); }, roster = () => tell('room', { self: id, players: [...all].map(id => ({ id })) });
  const calls = globalThis.simulatedCalls = { set: 0, send: 0, join: 0 };   // the tests can count what the game asks for
  globalThis.IUArena = {
    on: (n, f) => { (fns[n] = fns[n] || []).push(f); },
    join() { calls.join++; if (ch) return; ch = new BroadcastChannel('simulated-arena'); ch.onmessage = e => { const m = e.data; if (m.hi && !all.has(m.hi)) { all.add(m.hi); ch.postMessage({ hi: id }); roster(); } else if (m.from) tell('message', m); }; ch.postMessage({ hi: id }); setTimeout(roster, 30); },
    send: d => { calls.send++; if (ch) ch.postMessage({ from: id, data: JSON.parse(JSON.stringify(d)) }); },
    storage: { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => { calls.set++; data.set(k, v); setTimeout(() => tell('saved', { rev: data.size }), 5); } },
  };
}
// n players on the original and n on the Arena build. o and a are the pages that are compared.
async function both(b, n, view, touch) {
  const errors = [], open = async (path, arena) => {
    const ctx = await b.newContext({ viewport: view, hasTouch: touch, isMobile: touch }), pages = []; if (arena) await ctx.addInitScript(arenaRoom);
    for (let i = 0; i < n; i++) { const p = await ctx.newPage(); pages.push(p); if (i) await p.setViewportSize({ width: 320, height: 240 }); p.setDefaultTimeout(15000); p.on('pageerror', e => errors.push(path + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/pointer lock|favicon|404/i.test(m.text())) errors.push(path + ': ' + m.text()); }); await p.goto(process.env.SITE + path); await p.waitForFunction(() => window.BB && document.getElementById('titleNote').textContent); }
    return pages;
  };
  const O = await open('index.html', false), A = await open('arena/index.html', true), o = O[0], a = A[0];
  const same = async (scene, ms = 6000) => {   // give both a moment to show the same screen, then compare
    let why = ''; const end = Date.now() + ms;
    do { why = await checkParity(o, a).then(() => '', e => e.message); if (why) await sleep(200); } while (why && Date.now() < end);
    await Promise.all([shot(o, 'parity-' + scene + '-original'), shot(a, 'parity-' + scene + '-arena')]); check(!why, 'the same on both: ' + scene + (why ? ' ' + why : ''));
  };
  const each = (fn, arg) => Promise.all([o, a].map(p => p.evaluate(fn, arg))), all = (fn, arg) => Promise.all([...O, ...A].map(p => p.evaluate(fn, arg)));
  const start = async () => { let i = 0; for (const p of [...O, ...A]) { if (O.includes(p)) await p.fill('#name', 'Player_' + i++); if (touch) await p.tap('#go'); else await p.click('#go'); await p.waitForFunction(() => window.BB && BB.game); } };
  return { O, A, o, a, errors, same, each, all, start };
}
// The 3D picture itself: the same settings, rules, block pictures and map from the same number.
const engine = p => p.evaluate(() => { const G = BB.game, R = G.renderer, g = R.getContext(), w = new BB.World(), hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }; const map = ['duels', 'normal', 'doubles'].map(m => { const w = new BB.World(); BB.buildMatchMap(w, 4242, m); let h = 0, n = 0; w.forEach((x, y, z, id) => { h = (h + (x * 73 + y * 179 + z * 283 + id * 31) * 7919) | 0; n++; }); return h + ':' + n; });
  return JSON.stringify({ gl: g.constructor.name, look: g.getContextAttributes(), size: [g.drawingBufferWidth, g.drawingBufferHeight], shadows: [R.shadowMap.enabled, R.shadowMap.type], fov: G.camera.fov, rules: hash(JSON.stringify(BB.CONFIG)), modes: JSON.stringify(BB.MODES), blocks: hash(JSON.stringify(BB.BLOCKS)), pictures: hash(BB._atlas.map.image.toDataURL()), map, sounds: hash(Object.keys(BB.audio).join() + JSON.stringify(BB.music.songs || BB.music.SONGS || 0)) }); });
// One match in a mode on both versions: the same actions must have the same results.
async function sameMode(b, mode, n) {
  const T = await both(b, n, { width: 1280, height: 720 }, false), { O, A, o, a, errors, same, each, all, start } = T; await start(); await all(() => BB.hud.help(false));
  await until(async () => (await all(() => BB.game.lobby.room.peers().length)).every(k => k === n), 8000);
  for (const side of [O, A]) for (const p of side) { await p.evaluate(m => BB.game.lobby.joinQueue(m), mode); await sleep(150); }
  check(await until(async () => (await all(() => !!BB.game.lobby.pending)).every(Boolean), 9000), mode + ': the countdown starts on both'); await same(mode + '-countdown');
  check(await until(async () => (await all(() => !!(BB.game.match && BB.game.match.started && BB.game.match.players.every(p => p.alive)))).every(Boolean), 45000), mode + ': the match starts on both'); await sleep(700); await same(mode + '-start');
  // The same story on both: a hit, a knockout, a thrown orb, a purchase, a broken Beacon, the end.
  const story = async side => { const h = await hostOf(side), last = n - 1, seen = [];
    seen.push(await h.evaluate(i => { const H = BB.game.host, p = H.players[0], t = H.players[i]; t.pos = [p.pos[0] + 1, p.pos[1], p.pos[2], 0]; p.nextHit = 0; H.hitPlayer(p, i); H.flush(); return [t.hp, H.players.map(p => p.team).join('')].join(); }, last));
    seen.push(await h.evaluate(() => { const H = BB.game.host, p = H.players[0], s = H.map.islands[p.team].shop; p.inv.cu = 50; p.inv.ag = 50; p.pos = [s[0], 1, s[2], 0]; for (const i of ['sword', 'gust', 'tea', 'armor1']) H.buy(p, i); H.throwGust(p, 0, 1, 0); H.flush(); return JSON.stringify([p.inv, p.armor]); }));
    await h.evaluate(i => { const H = BB.game.host; H.hurt(H.players[i], H.players[0], 99, 0, 0, 0); H.flush(); }, last); await sleep(300);
    seen.push(await side[0].evaluate(() => JSON.stringify([BB.game.match.myInv(), BB.game.match.players.map(p => [p.ko, p.down, p.out])])));
    await h.evaluate(() => { const H = BB.game.host, p = H.players[0]; H.beacons.forEach((b, t) => { if (t === p.team) return; const c = H.map.islands[t].beacon; b.hp = 1; p.pos = [c[0] + .5, c[1] + 1, c[2] + .5, 0]; p.nextHit = 0; H.hitBeacon(p, t); }); H.flush(); }); await sleep(500);
    seen.push(await side[0].evaluate(() => JSON.stringify(BB.game.match.beacons.map(b => [b.hp, b.broken])))); return seen; };
  const [so, sa] = await Promise.all([story(O), story(A)]); check(JSON.stringify(so) === JSON.stringify(sa) && so.every(x => x.length > 2), mode + ': a hit, a knockout, buying, throwing and breaking a Beacon do the same on both'); await same(mode + '-fight');
  const end = async side => { const h = await hostOf(side); await until(() => h.evaluate(() => BB.game.host.players.every(p => p.alive || p.out)), 9000); await h.evaluate(() => { const H = BB.game.host; for (const t of H.players) if (t.team !== H.players[0].team) H.hurt(t, H.players[0], 99, 0, 0, 0); H.flush(); }); }; await Promise.all([end(O), end(A)]);
  check(await until(async () => (await all(() => BB.game.match.over)).every(Boolean), 9000), mode + ': the match ends on both');
  const table = await each(() => [document.getElementById('bannerTitle').textContent, ...[...document.querySelectorAll('#results td')].map(c => c.textContent.replace(/^[A-Z]\w*_\w+$/, 'name'))].join('|'));   // (saved stats have their own checks: all players of the original share one browser, so one save, here)
  check(table[0] === table[1] && /win/.test(table[0]), mode + ': the same winner and results table: ' + (table[0] === table[1] ? table[1].slice(0, 90) : table.join(' <> '))); await same(mode + '-end');
  check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 4).join(' | '));
}

// Stand next to a tree, looking at a log (positions come from the real map).
const toTree = f => f.evaluate(() => {
  const m = BB.game.match, P = m.player, isl = m.map.islands[m.mySlot], W = m.world, spots = [];
  W.forEach((x, y, z, id) => {
    if (BB.BLOCKS[id].drop !== 'wood' || Math.hypot(x - isl.cx, z - isl.cz) > isl.R) return;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = z + dz, s = y - 1;
      if (!W.get(a, s, b) && !W.get(a, s + 1, b) && W.get(a, s - 1, b) && BB.BLOCKS[W.get(a, s - 1, b)].kind === 'terrain') spots.push([a + .5, s, b + .5, Math.atan2(dx, dz), x, y, z]);
    }
  });
  const s = spots[0]; P.teleport(s[0], s[1], s[2], 0); P.camYaw = s[3]; P.yaw = s[3] + Math.PI; P.camPitch = 0; return s.slice(4);
});
const toShop = f => f.evaluate(() => { const m = BB.game.match, isl = m.map.islands[m.mySlot], s = isl.shop; const d = Math.hypot(isl.spawn[0] - s[0], isl.spawn[2] - s[2]), k = Math.min(1, 3 / d); m.player.teleport(s[0] + (isl.spawn[0] - s[0]) * k, isl.spawn[1], s[2] + (isl.spawn[2] - s[2]) * k, 0); return m.nearShop(); });
const wood = f => f.evaluate(() => BB.game.match.myInv().wood);

const suites = {
  async launch(b) {
    for (const [iu, html] of [['without IUArena', GAME], ['with IUArena', null]]) for (const touch of [false, true]) {
      // With IUArena the frame talks to nobody here: alone in a quiet room.
      const code = html || GAME.replace('<head>', () => `<head><script>{const f={};globalThis.IUArena={on:(n,g)=>{(f[n]=f[n]||[]).push(g)},join(){setTimeout(()=>f.room.forEach(g=>g({self:'a',players:[{id:'a'}]})),50)},send(){},storage:{getItem:()=>null,setItem(){setTimeout(()=>f.saved.forEach(g=>g({rev:1})),20)}}}}</script>`);
      try { await Promise.race([checkLaunch(b, code, touch), sleep(40000).then(() => { throw Error('time limit'); })]); check(true, (touch ? 'phone' : 'desktop') + ' ' + iu); }
      catch (e) { check(false, (touch ? 'phone' : 'desktop') + ' ' + iu + ': ' + e.message); }
    }
  },

  async saves(b) {
    const { page, g, errors, ctx } = await table(b, ['a'], { slowStorage: true });
    const first = await hook(g.a, 'progress');
    await shot(page, 'title-desktop');
    await g.a.locator('.sw').nth(3).click(); await g.a.locator('#newName').click();
    await enter(g.a);
    // Climb to the trophy for real is slow, so stand at it and let the game notice.
    await g.a.evaluate(() => { const L = BB.game.lobby, T = L.map.trophies[0]; L.player.teleport(T.x, T.y, T.z, 0); });
    await until(() => g.a.evaluate(() => BB.game.lobby.trophies === 1));
    await page.keyboard.press('v');
    await g.a.evaluate(() => { BB.stats.win('duels', BB.stats.start('duels')); BB.stats.start('doubles'); BB.stats.add('ko'); });
    const answer = await hook(g.a, 'save'), now = await hook(g.a, 'progress');
    check(/^saved rev/.test(answer), 'save(): ' + answer);
    check(now !== first && /visits 1, trophies 1/.test(now) && /won 1 of 2$/.test(now), 'progress changed: ' + first + '  ->  ' + now);
    const saved = await page.evaluate(() => S.saves.a);
    check(Object.keys(saved).join() === 'progress.v1', 'one key, ' + saved['progress.v1'].length + ' bytes');
    const again = await table(b, ['a'], { saved });
    check(await hook(again.g.a, 'progress') === now, 'a fresh window shows the same progress before any input');
    check(await hook(again.g.a, 'state') === 'title', 'and is still on the title screen');
    for (const [what, text, want] of [['damaged text', '{oops', 'visits 0, trophies 0'], ['wrong types', '{"v":1,"stats":{"ko":"x","best":-3,"modes":{"duels":{"p":2,"w":9},"normal":7}},"visits":"9","trophies":-4,"name":"<b>x</b>","body":7,"color":"red"}', 'visits 0, trophies 0, no name, blocky, #3a7bd5'], ['too big', '{"v":1,"visits":1e9,"trophies":123456789}', 'visits 999999, trophies 99999']]) {
      const t = await table(b, ['a'], { saved: { 'progress.v1': text } });
      const p = await hook(t.g.a, 'progress'); check(p.startsWith(want), what + ': ' + p); errors.push(...t.errors); await t.ctx.close();
    }
    const newer = await table(b, ['a'], { saved: { 'progress.v1': '{"v":2}' } });
    await enter(newer.g.a); await sleep(300);
    check(!(await page.evaluate(() => 0)) && !(await newer.page.evaluate(() => S.saves.a)), 'a save from a newer version is not overwritten');
    errors.push(...again.errors, ...newer.errors);
    check(!errors.length, 'no errors ' + errors.join(' | '));
    await ctx.close();
  },

  play: b => practice(b, false),
  touch: b => practice(b, true),

  async online2(b) {
    const { page, g, errors } = await table(b, ['a', 'c']);
    check(await hook(g.a, 'join') >= 1 && await hook(g.c, 'join') === 2, 'join() twice: both players are in the room');
    await hook(g.a, 'join');
    check(await page.evaluate(() => S.joins.a === 1 && S.joins.c === 1), 'each player joined once');
    check(await until(() => g.c.evaluate(() => BB.game.lobby.others.size === 1)), 'the second player sees the first in the lobby');
    const r0 = await hook(g.c, 'received'), said = await hook(g.a, 'send');
    check(await until(async () => await hook(g.c, 'received') === r0 + 1) && /joined/.test(said), 'send(): ' + said + ', received() ' + r0 + ' -> ' + (r0 + 1));
    check(/waiting for players 1\/4/.test(await g.a.locator('#queueText').textContent()), 'the queue shows 1/4');
    await page.evaluate(() => { S.twice = true; });
    await hook(g.a, 'send'); await sleep(1500);
    check(await hook(g.c, 'received') === r0 + 2, 'every message sent twice: the move still counts once');
    await page.evaluate(() => { S.twice = false; });
    const n = await hook(g.c, 'received');
    await page.evaluate(() => {
      const say = (from, data) => S.frames.c.contentWindow.postMessage({ simEvent: 'message', detail: { from, data } }, '*'), old = JSON.parse(S.last.text), a = S.room.get('a');
      say('stranger', { ...old, b: 'zzzzzzzzzzzzzzzz', n: 1, m: [['lobby', { t: 'pres', p: { n: 'x', st: 'queue', qa: 1, p: [0, 0, 0, 0] } }]] });
      for (const d of [null, 5, 'x', [], {}, { k: 'bb1' }, { ...old, n: 'x' }, { ...old, n: 9e6, m: 'x' }, { ...old, n: 9e6 + 1, m: [null, 1, ['lobby'], ['lobby', { t: 'ev', topic: 'mm', data: { id: 'abcd', players: [] } }], ['../x', {}]] }]) say(a, d);
    });
    await sleep(300);
    check(await hook(g.c, 'received') === n && await g.c.evaluate(() => BB.game.lobby.others.size === 1 && !BB.game.lobby.pending), 'strangers and damaged messages are ignored');
    const before = (await hook(g.a, 'state')).split(' at ')[1];
    await page.evaluate(() => { S.blocked = 'a'; S.drop('a'); });
    check(await until(() => g.c.evaluate(() => BB.game.lobby.others.size === 0)), 'a dropped player leaves the other screen');
    check(/Connecting/.test(await g.a.locator('#net').textContent()), 'the dropped player sees "Connecting…"');
    await page.evaluate(() => { S.blocked = null; });
    check(await until(() => g.c.evaluate(() => BB.game.lobby.others.size === 1)), 'and comes back by itself (with a new Arena id)');
    const n2 = await hook(g.c, 'received'); await hook(g.a, 'send');
    check(await until(async () => await hook(g.c, 'received') === n2 + 1), 'moves arrive again after the reconnect');
    await g.open_a({}); await hook(g.a, 'join');
    check(await until(() => g.c.evaluate(() => BB.game.lobby.others.size === 1)), 'reloading the page does not leave a double behind');
    const [most, big] = await page.evaluate(() => [S.most, S.biggest]);
    check(most <= 20 && big <= 4096, 'most messages in one second: ' + most + ', biggest: ' + big + ' bytes');
    check(!errors.length, 'no errors ' + errors.join(' | '));
  },

  async match4(b) {
    const t = await startMatch(b), { page, g, errors, all } = t;
    await shot(page, 'match4');
    // One player breaks a log; every message arrives twice.
    const p = g[all[1]], host = g[t.host];
    const log = await toTree(p); await sleep(300);
    await p.evaluate(l => BB.game.match.request('mine', ...l), log);
    const gone = await until(async () => (await Promise.all(all.map(n => g[n].evaluate(l => BB.game.match.world.get(...l), log)))).every(v => v === 0));
    await sleep(800);
    check(gone, 'a broken log disappears on all 4 screens');
    check(await wood(p) === 1, 'it gives 1 wood, not 2, although messages arrive twice');
    // Far away = refused.
    const far = await p.evaluate(() => { const m = BB.game.match; let c; m.world.forEach((x, y, z, id) => { if (!c && BB.BLOCKS[id].drop === 'wood' && Math.hypot(x - m.player.box.x, z - m.player.box.z) > 15) c = [x, y, z]; }); m.request('mine', ...c); m.request('buy', 'sword'); m.request('buy', 'nonsense'); return c; });
    await sleep(800);
    check(await host.evaluate(c => BB.game.host.world.get(...c) !== 0, far) && await wood(p) === 1 && !(await p.evaluate(() => BB.game.match.myInv().sword)), 'mining far away and buying without ore are refused by the host');
    // A player who is not the host cannot invent results.
    await p.evaluate(() => BB.game.match.room.emit('ev', { s: BB.game.match.nextSeq, e: [['win', 1]] })); await sleep(500);
    check(!(await g[all[2]].evaluate(() => BB.game.match.over)), 'results from a player who is not the host are ignored');
    // Short drop: missed events arrive after the reconnect.
    const q = all.find(n => n !== t.host && n !== all[1]);
    await page.evaluate(q => S.drop(q), q);
    const log2 = await toTree(p); await sleep(300);
    await p.evaluate(l => BB.game.match.request('mine', ...l), log2);
    check(await until(() => p.evaluate(l => BB.game.match.world.get(...l) === 0, log2)), 'the match goes on while a player is away');
    check(await until(() => g[q].evaluate(l => BB.game.match.world.get(...l) === 0 && BB.game.match.players[BB.game.match.mySlot].alive, log2), 12000), 'the player who dropped is back, alive, and sees what was missed');
    // Finish the match. Beacons are made weak first, so the test stays short.
    const winner = await p.evaluate(() => BB.game.match.mySlot);
    await host.evaluate(() => { for (const x of BB.game.host.beacons) x.hp = 1; });
    for (let s = 0; s < 4; s++) if (s !== winner) {
      await p.evaluate(s => { const m = BB.game.match, c = m.map.islands[s].beacon, P = m.player; P.frozen = true; P.teleport(c[0] + .5, c[1], c[2] + 2, Math.PI); P.yaw = Math.PI; }, s); await sleep(450);
      await p.evaluate(s => BB.game.match.request('mine', ...BB.game.match.map.islands[s].beacon), s);
      await until(() => p.evaluate(s => BB.game.match.beacons[s].broken, s), 4000);
    }
    await p.evaluate(() => { const m = BB.game.match, i = m.map.islands[m.mySlot]; m.player.teleport(...i.spawn, 0); m.player.frozen = false; });
    check(await p.evaluate(w => BB.game.match.beacons.every((x, s) => x.broken === (s !== w)), winner), 'three Beacons were broken by real requests');
    for (const n of all) if (n !== all[1]) await g[n].evaluate(() => { BB.game.match.player.box.y = -60; });
    check(await until(async () => (await Promise.all(all.map(n => g[n].evaluate(() => BB.game.match && BB.game.match.over)))).every(Boolean)), 'the others fall into the void and are out: the match ends on every screen');
    check(await p.locator('#bannerTitle').textContent() === 'You win!', 'the winner sees "You win!"');
    await shot(page, 'match4-end');
    check(await until(async () => (await Promise.all(all.map(n => hook(g[n], 'state')))).every(s => s.startsWith('lobby')), 25000), 'everyone is back in the lobby');
    await Promise.all(all.map(n => g[n].evaluate(() => BB.game.lobby.joinQueue())));
    check(await until(async () => (await Promise.all(all.map(n => hook(g[n], 'state')))).every(s => s.startsWith('countdown')), 8000), 'and can play again: a new countdown starts');
    await finish(t);
  },

  async takeover(b) {
    const t = await startMatch(b), { page, g, all } = t;
    await page.evaluate(h => { S.blocked = h; S.drop(h); }, t.host);
    const rest = all.filter(n => n !== t.host);
    let next;
    check(await until(async () => { for (const n of rest) if (await g[n].evaluate(() => !!BB.game.host)) return next = n; }, 15000), 'the host drops: another player runs the match');
    const other = rest.find(n => n !== next), log = await toTree(g[other]); await sleep(400);
    await g[other].evaluate(l => BB.game.match.request('mine', ...l), log);
    check(await until(async () => (await Promise.all(rest.map(n => g[n].evaluate(l => BB.game.match.world.get(...l) === 0, log)))).every(Boolean)), 'mining works with the new host');
    await page.evaluate(() => { S.blocked = null; });
    check(await until(async () => (await hook(g[t.host], 'state')).startsWith('lobby'), 30000), 'the old host comes back, steps aside and returns to the lobby');
    check((await Promise.all(rest.map(n => g[n].evaluate(() => BB.game.match && !BB.game.match.over)))).every(Boolean), 'the other three keep playing');
    await finish(t);
  },

  // The normal version, the way GitHub Pages serves it (4 windows = 4 players).
  async original(b) {
    const ctx = await b.newContext({ viewport: { width: 900, height: 600 } }), errors = [], pages = [];
    for (let i = 0; i < 4; i++) {
      const p = await ctx.newPage(); pages.push(p);
      p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/pointer lock|favicon|404/i.test(m.text())) errors.push(m.text()); });
      await p.goto(process.env.SITE + 'index.html');
      if (!i) await p.evaluate(() => { localStorage.setItem('bb-trophies', '7'); localStorage.setItem('bb-profile', '{"name":"Old_Name","body":"round","color":"#4fbf6a"}'); });
      if (!i) await p.reload();
      if (!i) check(await p.inputValue('#name') === 'Old_Name', 'an earlier saved name still loads');
      await p.fill('#name', 'Player_' + i); await p.press('#name', 'Enter');
      await p.waitForFunction(() => window.BB && BB.game); await p.evaluate(() => BB.hud.help(false));
    }
    check(await pages[0].evaluate(() => BB.game.lobby.trophies === 7 && !document.getElementById('newName') && !window.IUArenaTest), 'earlier trophies still load, and nothing from the Arena version is there');
    await shot(pages[3], 'original-lobby');
    const q = await ctx.newPage(); await q.goto(process.env.SITE + 'arena/index.html'); q.on('pageerror', e => errors.push(e.message));
    const seen = await q.evaluate(() => IUArenaTest.progress());
    await q.click('#go'); await q.waitForFunction(() => window.BB && BB.game);
    check(/visits 0, trophies 0/.test(seen) && await q.evaluate(() => JSON.parse(localStorage.getItem('bb-profile')).name === 'Player_3' && localStorage.getItem('bb-trophies') === '7'), 'arena/ opened on the normal site: it does not read or change what the normal version saved'); await q.close();
    for (const p of pages) await p.evaluate(() => BB.game.lobby.joinQueue());
    const on = async () => (await Promise.all(pages.map(p => p.evaluate(() => !!(BB.game.match && BB.game.match.started))))).every(Boolean);
    check(await until(on, 45000), 'a 4-player match starts'); await sleep(2500); await shot(pages[3], 'original-match');
    check(!errors.length, 'no errors ' + errors.join(' | '));
  },

  // Small glitches that were fixed once, in the normal version. Each line is one old bug.
  async controls(b) {
    const { p, errors } = await solo(b), ev = (fn, a) => p.evaluate(fn, a), frames = n => ev(n => new Promise(r => { const f = () => n-- ? requestAnimationFrame(f) : r(); f(); }), n);
    const key = (type, key, code, more = {}) => ev(([type, key, code, more]) => dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true, ...more })), [type, key, code, more]);
    // ---- in the lobby ----
    await key('keydown', 'ц', 'KeyW'); const ru = await ev(() => BB.game.input.move().f); await key('keyup', 'ц', 'KeyW');
    check(ru === 1 && await ev(() => BB.game.input.move().f) === 0, 'W walks with a Russian keyboard too');
    await key('keydown', 'Meta', 'MetaLeft', { metaKey: true }); await key('keydown', 'd', 'KeyD', { metaKey: true }); await key('keyup', 'Meta', 'MetaLeft');
    check(await ev(() => BB.game.input.move().s) === 0, 'a Cmd shortcut does not leave a key stuck');
    await ev(() => { BB.game.input.keys = {}; });
    await p.keyboard.down('h'); await p.keyboard.down('h');
    check(await p.locator('#help').isVisible(), 'holding H opens the help once (no flicker)'); await p.keyboard.up('h');
    await ev(() => { BB.hud.help(true); BB.game.lobby.joinQueue(); }); await p.keyboard.press('Escape'); await frames(3);
    check(await ev(() => document.getElementById('help').hidden && BB.game.lobby.queued), 'Esc closes the help and keeps your place in the queue'); await ev(() => BB.game.lobby.leaveQueue());
    const away = await ev(() => { const L = BB.game.lobby, pr = st => ({ peers: [{ peer: 'x', presence: { n: 'Other_One', c: '#4fbf6a', b: 'round', p: [0, 1, 0, 0], a: 0, st } }] }); L.onPeers(pr('idle')); const a = L.others.size; L.onPeers(pr('match')); return [a, L.others.size]; });
    check(away[0] === 1 && away[1] === 0, 'a player who went to a match does not stay behind in the lobby as a statue');
    await p.keyboard.down('r'); await p.keyboard.down('w'); await sleep(700);
    await enterSolo(p); await p.keyboard.up('w'); await p.keyboard.up('r'); await sleep(900);
    check(await ev(() => Math.abs(BB.game.camera.fov - 62) < 0.5), 'sprinting into a match does not leave the view too wide (' + await ev(() => BB.game.camera.fov.toFixed(1)) + ')');
    // ---- in a match ----
    await p.keyboard.down('Shift'); await p.keyboard.press('Digit3'); await p.keyboard.up('Shift'); await frames(2);
    check(await ev(() => BB.game.match.slot) === 2, 'number keys work while crouching');
    const slot = await ev(async () => { const m = BB.game.match, i = BB.game.input; i.locked = true; m.slot = 2; for (let k = 0; k < 15; k++) document.getElementById('game').dispatchEvent(new WheelEvent('wheel', { deltaY: -1, cancelable: true })); await new Promise(r => setTimeout(r, 120)); i.locked = false; return m.slot; });
    check(slot >= 0 && slot <= 8, 'a very fast scroll stays on a real slot (' + slot + ')');
    await ev(() => { const m = BB.game.match, inv = m.myInv(); inv.blocks.cube = 5; inv.blocks.round = 7; m.slot = 3; m.shapeIdx = 0; BB.hud.updateInventory(m); }); await frames(2); await p.keyboard.press('q'); await frames(2);
    check(await p.locator('#n3').textContent() === '7', 'Q shows the new shape and its count in the hotbar');
    const crack = await ev(async () => { const m = BB.game.match, wait = ms => new Promise(r => setTimeout(r, ms)), real = m.aim; let t = { kind: 'block', x: 0, y: 1, z: 0, nx: 0, ny: 1, nz: 0, id: BB.B.LOG };
      const P = m.player; m.aim = () => ({ ...t, x: Math.floor(P.box.x - Math.sin(P.camYaw) * 2), y: 2, z: Math.floor(P.box.z - Math.cos(P.camYaw) * 2) }); m.slot = 0; BB.game.input.mining = true; await wait(400); const a = m.cracks.visible; t.id = Object.values(BB.BLOCKS).find(d => d.id && d.see && d.solid && !d.mine).id; await wait(150); const c = m.cracks.visible; BB.game.input.mining = false; m.aim = real; return [a, c]; });
    check(crack[0] && !crack[1], 'no cracks on blocks that cannot break ' + crack);
    const ramp = await ev(async () => { const m = BB.game.match, P = m.player, real = m.aim, req = m.request; let id = 0; m.request = (t, ...a) => { if (t === 'place') id = a[3]; }; m.aim = () => ({ kind: 'block', x: 500, y: 0, z: 500, nx: 0, ny: 1, nz: 0, id: 1 }); P.firstPerson = false; P.camYaw = 0; P.yaw = 0; m.myInv().blocks.ramp = 1; m.slot = 3; m.shapeIdx = 3; BB.game.input.pressed.add('place'); await new Promise(r => setTimeout(r, 120)); m.aim = real; m.request = req; return BB.BLOCKS[id] && BB.BLOCKS[id].rise; });
    check(String(ramp) === '0,-1', 'a ramp goes up the way you look, not the way you walked (' + ramp + ')');
    const near = await ev(async () => { const m = BB.game.match, W = m.world, isl = m.map.islands[m.mySlot]; let log; W.forEach((x, y, z, id) => { if (id === BB.B.LOG && !log && Math.hypot(x - isl.cx, z - isl.cz) < isl.R && y < 3) log = [x, y, z]; });
      await new Promise(r => setTimeout(r, 300)); m.player.frozen = true; m.lastPos = performance.now(); m.player.teleport(log[0] + 1.6, log[1], log[2] + .5, 0); m.player.yaw = -Math.PI / 2; m.request('mine', ...log); m.lastPos = performance.now() + 250; await new Promise(r => setTimeout(r, 220)); const gone = W.get(...log) === 0; m.player.frozen = false; return gone; });
    check(near, 'a request is judged from where you stand now, not from a moment ago');
    const grab = await ev(async () => { const m = BB.game.match, i = BB.game.input, s = m.myIsland().shop, real = i.capture; let n = 0; m.player.teleport(...m.myIsland().spawn, 0); m.openShop(); i.capture = () => { n++; }; BB.hud.help(true); BB.hud.help(false); i.capture = real; m.closeShop(); return n; });
    check(grab === 0, 'closing the help while the shop is open keeps the mouse free');
    const hurt = await ev(async () => { const m = BB.game.match, av = m.players[0].av; av.userData.hurt = 0.2; await new Promise(r => setTimeout(r, 500)); return av.userData.body.position.y; });
    check(hurt === 0, 'a hit character stands straight again (' + hurt + ')');
    // A block was built on your spawn, and your first "I fell" message got lost.
    const back = await ev(async () => { const g = BB.game, m = g.match, s = m.myIsland().spawn, x = Math.floor(s[0]), z = Math.floor(s[2]); for (const w of [g.host.world, m.world]) { w.set(x, 1, z, BB.B.CUBE); w.set(x, 2, z, BB.B.CUBE); } g.host.players[0].lastReq = m.reqSeq + 1; m.player.box.y = -60; const t0 = performance.now(), wait = ms => new Promise(r => setTimeout(r, ms)); while (m.players[0].alive && performance.now() - t0 < 6000) await wait(50); const ko = !m.players[0].alive, hp = document.getElementById('hpText').textContent; while (!m.players[0].alive && performance.now() - t0 < 12000) await wait(50); const b = m.player.box; return { ko, hp, back: m.players[0].alive, free: !m.world.boxBlocked(b.x, b.y, b.z, b.hw, 1.75) }; });
    check(back.ko && back.back, 'falling into the void works even if the first message is lost');
    check(/^0 /.test(back.hp), 'health shows 0 while you are knocked out (' + back.hp + ')');
    check(back.free, 'you never come back inside a block');
    // Out of the match: your old body must not fall forever, or the sunlight follows it.
    const deep = await ev(async () => { const m = BB.game.match; m.players[0].alive = false; m.players[0].out = true; m.player.frozen = true; m.player.teleport(0, -300, 0); await new Promise(r => setTimeout(r, 400)); return Math.abs(m.sky.sun.target.position.y); });
    check(deep < 60, 'shadows stay on while you watch the rest of the match');
    // Leaving twice, then several matches: no double trip, no growing memory.
    const twice = await ev(async () => { const g = BB.game, L = g.lobby, real = L.resume; let n = 0; L.resume = function (o) { n++; return real.call(this, o); }; g.backToLobby({}); g.backToLobby({}); await new Promise(r => setTimeout(r, 1200)); L.resume = real; return n; });
    check(twice === 1, 'clicking "Back to the lobby" twice goes back once');
    await enterSolo(p); await p.setViewportSize({ width: 844, height: 390 }); await sleep(300);
    const fit = await ev(() => { const m = BB.game.match; BB.hud.updateBeacons(Object.assign(Object.create(m), { players: [0, 1, 2, 3].map(slot => ({ ...m.players[0], slot })) })); return [[...document.querySelectorAll('.bcn')].pop().getBoundingClientRect().bottom, document.getElementById('vitals').getBoundingClientRect().top, document.getElementById('net').textContent]; });
    check(fit[0] <= fit[1], 'on a sideways phone all four player cards fit above the health bar'); check(/ 1 window /.test(fit[2]), 'the window count is right during a match (' + fit[2] + ')');
    await p.setViewportSize({ width: 900, height: 600 }); await ev(() => BB.game.backToLobby({})); await sleep(900);
    const mem = []; for (let i = 0; i < 3; i++) { await enterSolo(p); await sleep(300); await ev(() => BB.game.backToLobby({})); await sleep(900); mem.push(await ev(() => BB.game.renderer.info.memory.textures)); }
    check(mem[2] <= mem[0], 'graphics memory does not grow with every match ' + mem);
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // The view turns only with your mouse or keys, and you move only while you press a key.
  async still(b) {
    const { p, errors } = await solo(b), ev = (fn, a) => p.evaluate(fn, a);
    const now = () => ev(() => { const P = BB.game.current.player, c = BB.game.camera, d = new THREE.Vector3(); c.getWorldDirection(d); return { yaw: P.camYaw, dir: Math.atan2(d.x, d.z), x: P.box.x, z: P.box.z }; });
    const same = (a, b) => Math.abs(a.yaw - b.yaw) < 1e-6 && Math.abs(a.dir - b.dir) < 0.002 && Math.hypot(a.x - b.x, a.z - b.z) < 1e-6;
    await ev(() => { const i = BB.game.input; i.lockFailed = true; i.lastLockFail = performance.now() + 1e9; }); await sleep(500);
    for (const x of [450, 4, 896]) { await p.mouse.move(x, 300); await sleep(250); const a = await now(); await sleep(900); check(same(a, await now()), 'nothing turns or moves by itself with the mouse resting at x = ' + x); }
    const look = (dx, focus) => ev(([dx, focus]) => { const P = BB.game.current.player, y = P.camYaw, real = document.hasFocus; document.hasFocus = () => focus; dispatchEvent(new MouseEvent('mousemove', { clientX: 400, clientY: 300, movementX: dx })); const got = BB.game.input.lookDX; document.hasFocus = real; BB.game.input.lookDX = 0; return got; }, [dx, focus]);
    check(await look(40, true) === 40 && await look(40, false) === 0, 'the mouse turns the view, but not while you are in another window');
    await ev(() => document.dispatchEvent(new MouseEvent('mouseleave'))); check(await look(700, true) === 0 && await look(30, true) === 30, 'no sudden swing when the cursor comes back over the game');
    const y0 = (await now()).yaw; await p.keyboard.down('ArrowRight'); await sleep(400); await p.keyboard.up('ArrowRight'); await sleep(80); const y1 = await now(); await sleep(400);
    check(y1.yaw < y0 - .3 && same(y1, await now()), 'the arrow key turns while you hold it, and stops when you let go');
    const slide = async (keys, air) => { await ev(() => { const L = BB.game.lobby; L.player.teleport(0.5, 1, 8.5, Math.PI); L.player.camYaw = 0; L.player.box.z = 18; }); for (const k of keys) await p.keyboard.down(k); await sleep(550); if (air) { await p.keyboard.press(' '); await sleep(90); } const a = await ev(() => { const i = BB.game.input, P = BB.game.current.player; i.letGo(); const v = Math.hypot(P.vel.x, P.vel.z); return { x: P.box.x, z: P.box.z, v }; }); for (const k of keys) await p.keyboard.up(k); await sleep(700); const c = await now(); return [a.v, Math.hypot(c.x - a.x, c.z - a.z)]; };
    const walk = await slide(['w']), run = await slide(['r', 'w']), air = await slide(['r', 'w'], true);
    check(walk[0] > 3 && run[0] > 5 && walk[1] < .2 && run[1] < .25 && air[1] < .5, 'let go and you stop: ' + [walk, run, air].map(v => v[1].toFixed(2)).join(', ') + ' blocks (walking, sprinting, jumping)');
    await p.keyboard.down('w'); await ev(() => BB.hud.help(true)); await sleep(250); const h = await now(); await sleep(400); check(same(h, await now()), 'you do not walk on while the help is open'); await ev(() => BB.hud.help(false));
    await ev(() => dispatchEvent(new Event('blur'))); await sleep(200); const f = await now(); await sleep(400); check(same(f, await now()), 'you stop when the window loses the keyboard'); await p.keyboard.up('w');
    // In a match, third person: at 400 random spots the camera looks exactly where you aim, and is never inside a block.
    await enterSolo(p); const cam = await ev(() => { const m = BB.game.match, P = m.player, W = m.world, c = BB.game.camera, d = new THREE.Vector3(), i = m.myIsland(); P.firstPerson = false; P.frozen = true; let worst = 0, inside = 0, n = 0, tight = 0; for (let k = 0; k < 6000 && n < 400; k++) { const x = i.cx + (Math.random() - .5) * 26, z = i.cz + (Math.random() - .5) * 26, y = Math.floor(Math.random() * 4) - 1; if (W.boxBlocked(x, y, z, .3, 1.75) || !W.boxBlocked(x, y - .2, z, .3, .2)) continue; n++; P.teleport(x, y, z); P.camYaw = Math.random() * 6.28; P.camPitch = Math.random() * 1.2 - .4; P.camNow = P.camLift = undefined; P.updateCamera(); c.getWorldDirection(d); let a = Math.atan2(d.x, d.z) - Math.atan2(-Math.sin(P.camYaw), -Math.cos(P.camYaw)); a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); worst = Math.max(worst, a); const id = W.get(Math.floor(c.position.x), Math.floor(c.position.y), Math.floor(c.position.z)); if (id && BB.BLOCKS[id].see) inside++; if (P.camClose) tight++; } return { worst, inside, n, tight }; });
    check(cam.n === 400 && cam.worst < .01 && !cam.inside, 'the camera never swings around you near walls ' + JSON.stringify(cam));
    await ev(() => { const m = BB.game.match; m.player.camPitch = .35; m.apply(['win', 0]); m.returnAt = 0; }); await sleep(400); const w = await now(); await sleep(900); check(same(w, await now()), 'the view after a match stands still');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // The endgame in a duel: Beacons fade, the map crumbles, and a tie at the end.
  async endgame(b) {
    const { pages, errors, all, jump, stand, same } = await endWindows(b, 2, 'duels'), [a, c] = pages;
    const t = await a.evaluate(() => { const map = BB.game.match.map, E = BB.CONFIG.ENDGAME; let ok = true, last = Infinity, end = 0; for (let s = 0; s < 1500; s++) { const g = BB.endgame(s, map); if (g.edge > last) ok = false; last = g.edge; if (g.edge < 0 && !end) end = s; } return { ok, end, calm: BB.endgame(599, map).edge }; });
    check(t.ok && t.end > 900 && t.end < 1100, 'the edge only ever closes in, and every match ends after at most ' + (t.end / 60).toFixed(1) + ' minutes');
    check(await a.isVisible('#endgame') && /^Beacons fade in (10:00|9:5\d)$/.test(await a.textContent('#endgame')), 'the timer counts down from 10 minutes: ' + await a.textContent('#endgame'));
    await jump(541); check(await until(async () => (await all(() => BB.game.match.stage === 'soon' && /fade in 1 minute/.test(document.getElementById('bannerTitle').textContent))).every(Boolean), 9000), 'a warning on both screens 1 minute before');
    const clocks = await all(() => BB.game.match.elapsed()); check(Math.abs(clocks[0] - clocks[1]) < 2, 'both timers show the same time');
    const h = await hostOf(pages); await h.evaluate(() => { BB.game.host.beacons[1].hp = 25; });
    await jump(661); check(await until(async () => (await all(() => { const b = BB.game.match.beacons; return b[0].hp <= 30 && b[0].hp >= 26 && !b[0].broken && b[1].broken; })).every(Boolean), 5000), 'all Beacons fade equally fast, so a damaged one goes out first');
    check((await all(() => document.getElementById('feed').textContent)).every(t => /Beacon faded out/.test(t) && !/was broken/.test(t)), 'the message says that it faded');
    await shot(a, 'endgame-fade');
    await jump(719); await stand(a, 8, 0); await stand(c, -8, 0); await sleep(3000);
    check((await all(() => BB.game.match.beacons.every(b => b.broken) && BB.game.match.edge < 60 && BB.game.match.players.every(p => p.alive))).every(Boolean), 'after 2 minutes every Beacon is out, and the crumbling starts');
    // The longest frame. Another program can freeze the computer for a moment, so a bad result
    // is measured again: if the game itself were slow, it would be slow every time.
    let slow = 999; for (let i = 0; i < 3 && slow >= 250; i++) slow = await a.evaluate(() => new Promise(r => { let worst = 0, l = performance.now(), end = l + 9000; const f = () => { const t = performance.now(); worst = Math.max(worst, t - l); l = t; t < end ? requestAnimationFrame(f) : r(Math.round(worst)); }; requestAnimationFrame(f); }));
    check(slow < 250, 'the game keeps running smoothly while it crumbles (longest frame ' + slow + ' ms)');
    await jump(720 + 17 * 4 + 1); await sleep(2500); await shot(a, 'endgame-crumble');
    // (The edge moves every 4 seconds. Right at that moment one screen can be a little earlier: then look again.)
    const left = await all(() => { const m = BB.game.match; let beyond = 0; const n = [0, 0]; m.world.forEach((x, y, z) => { if (Math.hypot(x, z) > m.edge) beyond++; if (z < -13) n[0]++; if (z > 13) n[1]++; }); return { edge: m.edge, beyond, n }; });
    check(left.every(l => l.beyond === 0 && l.n[0] === l.n[1] && l.n[0] > 500) && await until(same, 3000), 'nothing is left beyond the edge, both islands lost equally much, and both screens are equal ' + JSON.stringify(left[0]));
    check((await all(() => !BB.game.match.beaconViews.some(v => v.group.visible && Math.abs(v.group.position.z) > BB.game.match.edge + 1))).every(Boolean), 'no Beacon light hangs in the air');
    // Building beyond the edge is refused, and trees do not grow back there.
    const built = await h.evaluate(() => { const H = BB.game.host, p = H.players[0], e = H.edge; p.inv.blocks.cube = 5; const was = p.pos; p.pos = [0.5, 1, -e + 1, 0]; H.world.set(0, 0, -e, 52); const id = BB.PLACE_SHAPES[0].block; H.place(p, 0, 0, -e - 1, id); const no = H.world.get(0, 0, -e - 1); H.world.set(0, 0, -e, 0); p.pos = was; const grow = [...H.respawns.values()].some(r => Math.hypot(r.x, r.z) > e); return { no, left: p.inv.blocks.cube, grow }; });
    check(built.no === 0 && built.left === 5 && !built.grow, 'nobody can build or grow anything beyond the edge');
    await stand(a, 3, 0); await stand(c, -3, 0); await jump(720 + 50 * 4 + 1); check(await until(async () => (await all(() => BB.game.match.stage === 'last' && BB.game.match.edge === 6)).every(Boolean), 9000), 'the last stand: the edge stops around the middle'); await sleep(900); await shot(a, 'endgame-last');
    // Everybody is still there at the very end, with the same health: a draw. That stays so
    // when somebody's connection drops for 3 seconds at exactly that moment.
    await h.evaluate(() => { const H = BB.game.host, f = H.onPeers, gone = H.players.find(p => p.peer !== BB.net.myPeer).peer, back = Date.now() + 3400; H.onPeers = list => f.call(H, Date.now() < back ? list.filter(p => p.peer !== gone) : list); window.hiccup = 0; const e = H.endgame; H.endgame = function (now) { e.call(this, now); if (this.decideAt && this.players.some(p => p.goneSince)) hiccup++; }; });
    await jump(720 + 50 * 4 + 45 + 7 * 5 + 1);
    check(await until(async () => (await all(() => BB.game.match && BB.game.match.over)).every(Boolean), 15000), 'when the last ground is gone the match ends');
    check((await all(() => document.getElementById('bannerTitle').textContent)).every(t => t === 'It is a draw!') && await h.evaluate(() => hiccup > 0), 'both stood on the last ground with equal health: a draw, even when a connection drops for a moment');
    check(await until(async () => (await all(() => document.getElementById('endgame').hidden)).every(Boolean), 3000), 'and the timer is gone');
    check(await until(async () => (await all(() => !BB.game.match)).every(Boolean), 18000), 'and back to the lobby');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // The endgame with 4 players, where the host leaves while the map crumbles.
  async endgame2(b) {
    const { pages, errors, jump, stand } = await endWindows(b, 4, 'normal');
    await Promise.all(pages.map((p, i) => stand(p, [3, -3, 0, 0][i], [0, 0, 3, -3][i]))); await jump(720 + 25 * 4 + 1); await sleep(3500);
    const old = await hostOf(pages), rest = pages.filter(p => p !== old), all = fn => Promise.all(rest.map(p => p.evaluate(fn))), before = (await all(() => ({ e: BB.game.match.edge, s: BB.game.match.elapsed() })))[0];
    await old.close(); check(await until(async () => (await all(() => !!BB.game.host)).some(Boolean), 20000), 'the host leaves during the endgame: another player takes over'); await sleep(2500);
    const after = await all(() => ({ e: BB.game.match.edge, s: BB.game.match.elapsed(), over: BB.game.match.over }));
    check(after.every(x => x.e < before.e && x.e > before.e - 9 && Math.abs(x.s - after[0].s) < 2 && !x.over), 'the crumbling goes on where it was (edge ' + before.e + ', then ' + after.map(x => x.e).join() + ')');
    // The edge moves every 4 seconds, not on every screen in the same instant: a real difference would stay.
    const equal = async () => new Set(await all(() => { let h = 0, n = 0; BB.game.match.world.forEach((x, y, z, id) => { h = (h + (x * 73 + y * 179 + z * 283 + id * 31) * 7919) | 0; n++; }); return h + ':' + n; })).size === 1; check(await until(equal, 3000), 'all screens are still equal');
    // One player has less health than the others, one has the most.
    const h = await hostOf(rest); await h.evaluate(() => { const H = BB.game.host; H.players.filter(p => !p.out && p.present).forEach((p, i) => { p.hp = [9, 15, 4][i]; p.lastDamageAt = Date.now() + 1e6; H.push(['hp', p.slot, p.hp]); }); });
    const best = await h.evaluate(() => BB.game.host.players.find(p => p.present && p.hp === 15).slot); await jump(720 + 50 * 4 + 45 + 7 * 5 + 1);
    check(await until(async () => (await all(() => BB.game.match && BB.game.match.over)).every(Boolean), 15000), 'the match ends');
    const said = await all(() => [BB.game.match.mySlot, document.getElementById('bannerTitle').textContent]); check(said.every(([s, t]) => (t === 'You win!') === (s === best) && !/draw/.test(t)), 'several stood on the last ground: the most health wins ' + JSON.stringify(said));
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // Strong blocks and Beacon upgrades, in a real duel.
  async upgrades(b) {
    const { pages, errors, all, jump, same } = await endWindows(b, 2, 'duels'), h = await hostOf(pages), o = pages.find(p => p !== h);
    const slotH = await h.evaluate(() => BB.game.match.mySlot), slotO = 1 - slotH;
    const give = (slot, inv) => h.evaluate(([slot, inv]) => { const H = BB.game.host, p = H.players[slot]; Object.assign(p.inv, inv); H.pushInv(p); H.flush(); }, [slot, inv]);
    const buy = async (p, id) => { await toShop(p); await sleep(150); await p.evaluate(() => { if (!BB.game.match.shopOpen) BB.game.match.openShop(); }); const el = p.locator('.item[data-id="' + id + '"]'); const off = await el.isDisabled(), text = await el.textContent(); if (!off) await el.evaluate(e => e.click()); await sleep(350); return { off, text }; };
    const close = p => p.evaluate(() => BB.game.match.closeShop());
    await give(slotO, { cu: 3, ag: 4, cr: 2, wood: 4 }); await sleep(300);
    for (const id of ['cube', 'copperB', 'silverB', 'crystalB']) await buy(o, id); await shot(o, 'shop-strong');
    check(await o.evaluate(() => { const i = BB.game.match.myInv(); return i.blocks.cube === 8 && i.blocks.copper === 4 && i.blocks.silver === 4 && i.blocks.crystal === 2 && !i.cu && !i.ag && !i.cr; }), 'the shop sells Copper, Silver and Crystal blocks'); await close(o);
    // Q goes only through the blocks you own.
    const order = await o.evaluate(() => { const inv = BB.game.match.myInv(); let i = 0; const out = []; for (let k = 0; k < 4; k++) { i = BB.nextShape(i, inv); out.push(BB.PLACE_SHAPES[i].id); } return out.join(); }); check(order === 'copper,silver,crystal,cube', 'Q skips the blocks you do not have: ' + order);
    // Place each one and really hold the button until it breaks.
    await give(slotO, { pickaxe: true });
    const time = async (shape, tool) => o.evaluate(async ([shape, tool]) => { const m = BB.game.match, P = m.player, i = m.myIsland(), W = m.world, inp = BB.game.input, wait = ms => new Promise(r => setTimeout(r, ms));
      const c = i.beacon, s = Math.sign(-c[2]), x = c[0], y = 3, z = c[2]; P.firstPerson = true; P.frozen = false; m.slot = 3; m.shapeIdx = BB.PLACE_SHAPES.findIndex(q => q.id === shape);
      P.teleport(x + .5, 1, z + s * 3 + .5, s > 0 ? Math.PI : 0); await wait(250); m.request('place', x, y, z, BB.PLACE_SHAPES[m.shapeIdx].block); for (let k = 0; k < 40 && !W.get(x, y, z); k++) await wait(50); if (!W.get(x, y, z)) return -1;
      m.slot = tool === 'pickaxe' ? 1 : 0; for (let k = 0; k < 9 && BB.HOTBAR[m.slot] !== tool && tool === 'pickaxe'; k++) m.slot = k;
      const eye = P.box.y + P.box.h - .15, dx = x + .5 - P.box.x, dy = y + .5 - eye, dz = z + .5 - P.box.z; P.camYaw = Math.atan2(-dx, -dz); P.camPitch = -Math.atan2(dy, Math.hypot(dx, dz)); await wait(120);
      const t0 = performance.now(); inp.mining = true; while (W.get(x, y, z) && performance.now() - t0 < 15000) await wait(20); inp.mining = false; return (performance.now() - t0) / 1000; }, [shape, tool]);
    // Seconds each one should take. A busy computer can only make it slower, so a slow result is measured
    // again (3 times at most). Too fast is always wrong.
    const t = {}, wrong = []; for (const [n, tool, want] of [['cube', 'pickaxe', .3], ['copper', 'pickaxe', .72], ['silver', 'pickaxe', 1.5], ['crystal', 'pickaxe', 3], ['copper', 'hand', 1.5]]) {
      let s = 99; for (let k = 0; k < 3 && s > want + .5; k++) s = await time(n, tool);
      t[n + ' ' + tool] = +s.toFixed(2); if (s < want - .05 || s > want + .5) wrong.push(n);
    }
    check(!wrong.length, 'each block is tougher than the last, in seconds: ' + JSON.stringify(t));
    // A cheater who skips the waiting gets nothing.
    const cheat = await o.evaluate(async () => { const m = BB.game.match, i = m.myIsland(), c = i.beacon, wait = ms => new Promise(r => setTimeout(r, ms)); m.slot = 3; m.request('place', c[0], 3, c[2], BB.B.CRBLOCK); await wait(400); const there = m.world.get(c[0], 3, c[2]); for (let k = 0; k < 6; k++) { m.request('mine', c[0], 3, c[2]); await wait(150); } m.request('dig', c[0], 3, c[2]); await wait(300); m.request('mine', c[0], 3, c[2]); await wait(400); return [there, m.world.get(c[0], 3, c[2])]; });
    check(cheat[0] === cheat[1] && cheat[0] > 0 && await same(), 'a cheat that skips the breaking time does not work');
    // Upgrades.
    await h.evaluate(s => { const H = BB.game.host; H.beacons[s].hp = 30; H.push(['bcn', s, 30, 0, 0, -1]); }, slotO); await give(slotO, { lum: 8 }); await sleep(300);
    await buy(o, 'repair'); check((await all(() => BB.game.match.beacons.map(b => b.hp).sort((a, b) => a - b).join())).every(x => x === '50,60'), 'Beacon repair gives 20 health back');
    for (const id of ['heal', 'alarm', 'grow']) await buy(o, id); const again = await buy(o, 'heal'); await shot(o, 'shop-beacon'); await close(o);
    check((await all(() => BB.game.match.beacons.map(b => Object.keys(b.up).length).sort().join())).every(x => x === '0,3') && again.off && /Owned/.test(again.text) && await o.evaluate(() => BB.game.match.myInv().lum === 0), 'three upgrades for 7 Lumite, each only once, seen by both players');
    const mineAgain = await h.evaluate(([a, b]) => { const H = BB.game.host, t = s => { const i = H.map.islands[s]; let r; H.world.forEach((x, y, z, id) => { if (!r && id === BB.B.LOG && Math.hypot(x - i.cx, z - i.cz) < i.R) r = [x, y, z]; }); H.scheduleRespawn(...r, BB.B.LOG); const k = r.join(), left = H.respawns.get(k).at - Date.now(); H.respawns.delete(k); return Math.round(left / 1000); }; return [t(a), t(b)]; }, [slotO, slotH]);
    check(mineAgain.join() === '30,60', 'with the growth light trees come back after 30 s instead of 60 s, only on your island');
    const heal = async (p, slot) => { await p.evaluate(() => { const m = BB.game.match, i = m.myIsland(); m.player.teleport(...i.spawn, 0); const c = i.beacon; m.player.teleport(c[0] + .5, 1, c[2] + Math.sign(-c[2]) * 3 + .5, 0); }); await h.evaluate(s => { const q = BB.game.host.players[s]; q.hp = 8; q.lastDamageAt = Date.now(); }, slot); await sleep(4600); return h.evaluate(s => BB.game.host.players[s].hp - 8, slot); };
    const [fast, slow] = [await heal(o, slotO), await heal(h, slotH)]; check(fast >= 3 && slow === 0, 'the healing light heals you near your Beacon (' + fast + ' health in 4.6 s, without it ' + slow + ')');
    await h.evaluate(s => { const m = BB.game.match, c = m.map.islands[s].beacon; m.player.teleport(c[0] + 5.5, 1, c[2] + .5, 0); }, slotO);
    check(await until(() => o.evaluate(() => /Alarm: Player_\d is near your Beacon/.test(document.getElementById('toast').textContent)), 3000) && !(await h.evaluate(() => /Alarm/.test(document.getElementById('toast').textContent))), 'the alarm light warns the owner, and only the owner'); await sleep(500); await shot(h, 'beacon-orbs');
    // A broken Beacon loses its upgrades; when the Beacons fade it is too late for a repair.
    await give(slotO, { lum: 3 }); await jump(620); await sleep(400); const late = await buy(o, 'repair'); await close(o); check(late.off && /Too late/.test(late.text), 'no more repairs once the Beacons fade');
    await jump(721); await sleep(700); check(await h.evaluate(s => { const H = BB.game.host; return H.beacons.every(b => b.broken) && !H.has(s, 'heal') && !H.has(s, 'grow'); }, slotO) && (await all(() => !BB.game.match.beaconViews.some(v => v.orbs.some(o => o.visible)))).every(Boolean), 'the upgrades end when the Beacon goes out');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // Ember tea and the knockout reward, in a real duel.
  async healing(b) {
    const { pages, errors, all, stand } = await endWindows(b, 2, 'duels'), h = await hostOf(pages), o = pages.find(p => p !== h);
    const sH = await h.evaluate(() => BB.game.match.mySlot), sO = 1 - sH;
    const set = (slot, hp, inv = {}) => h.evaluate(([slot, hp, inv]) => { const H = BB.game.host, p = H.players[slot]; p.hp = hp; p.lastDamageAt = Date.now(); Object.assign(p.inv, inv); H.pushInv(p); H.push(['hp', slot, hp]); H.flush(); }, [slot, hp, inv]);
    const get = slot => h.evaluate(s => { const p = BB.game.host.players[s]; return { hp: p.hp, tea: p.inv.tea, cu: p.inv.cu, alive: p.alive, out: p.out, drink: !!p.drink }; }, slot);
    const toast = p => p.evaluate(() => document.getElementById('toast').textContent);
    // Buying.
    await set(sO, 20, { cu: 8 }); await toShop(o); await sleep(250); await o.keyboard.press('e'); const tea = o.locator('.item[data-id=tea]');
    for (let i = 1; i <= 3; i++) { await tea.click(); await until(() => o.evaluate(i => BB.game.match.myInv().tea === i, i), 3000); }
    await tea.scrollIntoViewIfNeeded(); await shot(o, 'shop-tea');
    const full = await get(sO); check(full.tea === 3 && full.cu === 2 && await tea.isDisabled() && /full/.test(await tea.textContent()), '3 Ember teas for 6 Copper, and you cannot carry more');
    await o.evaluate(() => BB.game.match.request('buy', 'tea')); await sleep(300); check((await get(sO)).tea === 3, 'also not with a trick'); await o.keyboard.press('e');
    check((await o.textContent('#teaN')) === '3', 'the screen shows how many you have');
    // Drinking.
    await o.keyboard.press('t'); await sleep(300); check(/full health/.test(await toast(o)) && (await get(sO)).tea === 3, 'at full health no tea is wasted');
    await stand(o, 8, 0); await stand(h, -8, 0); await sleep(300); await set(sO, 5); await sleep(250); check(/Press T/.test(await o.textContent('#prompt')), 'with low health the game reminds you');
    const sip = o.evaluate(() => new Promise(r => { const m = BB.game.match, t0 = performance.now(); let t1 = 0, slow = 1, fill = 0; const f = () => { const d = m.drinking(m.mySlot); if (d && !t1) t1 = performance.now(); if (d) { slow = Math.min(slow, m.player.slowed); fill = Math.max(fill, parseFloat(document.getElementById('tea').style.getPropertyValue('--p'))); } if ((t1 && !d) || performance.now() - t0 > 5000) r({ s: (performance.now() - t1) / 1000, slow, fill, hp: m.players[m.mySlot].hp }); else requestAnimationFrame(f); }; f(); }));
    await o.keyboard.press('t'); await sleep(700); await shot(o, 'drinking');
    const busy = await o.evaluate(() => { const m = BB.game.match; m.request('place', 8, 5, 0, BB.B.CUBE); return m.held(); }), seen = await h.evaluate(s => { const m = BB.game.match; return m.drinking(s) && m.players[s].held; }, sO), s = await sip;
    check(s.s > 1.3 && s.s < 2.1 && s.hp === 13 && s.slow === .5 && s.fill > 60 && busy === 'tea' && seen === 'tea' && (await get(sO)).tea === 2, 'drinking takes 1.5 s, slows you down, and gives 8 health; the other player sees it ' + JSON.stringify(s));
    await set(sO, 5); await o.evaluate(() => { for (let i = 0; i < 8; i++) BB.game.match.request('drink'); }); await sleep(1100); const early = await get(sO); await sleep(900); const late = await get(sO);
    check(early.hp === 5 && late.hp === 13 && late.tea === 1, 'asking 8 times at once still drinks one tea, not faster');
    await set(sO, 17); await o.keyboard.press('t'); await sleep(2000); check((await get(sO)).hp === 20, 'never more than full health');
    // A hit stops it.
    const near = async () => { await stand(o, 8, 0); await stand(h, 8, 1); await h.evaluate(() => { BB.game.match.slot = 0; }); await sleep(300); };
    await set(sO, 10, { tea: 1 }); await near(); await o.keyboard.press('t'); await sleep(500); const was = await get(sO); await h.evaluate(s => BB.game.match.request('hitp', s), sO); await sleep(1700); const hit = await get(sO);
    check(was.drink && !hit.drink && hit.tea === 1 && hit.hp === 8 && /still have your tea/.test(await toast(o)), 'a hit stops the drinking, and you keep the tea');
    // Knockouts.
    await set(sH, 20, { cu: 0 }); await set(sO, 1); await near(); await h.evaluate(s => BB.game.match.request('hitp', s), sO);
    check(await until(async () => (await get(sH)).cu === 2, 3000) && /Knockout! \+2 Copper/.test(await toast(h)), 'a knockout gives 2 Copper'); await shot(h, 'knockout');
    check(await until(async () => (await get(sO)).alive, 8000) && (await get(sO)).tea === 1 && (await get(sO)).hp === 20, 'who was knocked out comes back with full health and keeps the tea');
    await near(); await h.evaluate(s => BB.game.match.request('hitp', s), sO); await sleep(300); await o.evaluate(() => { BB.game.match.player.box.y = -60; });
    check(await until(async () => (await get(sH)).cu === 4, 4000), 'also when they fall into the void after your hit');
    await until(async () => (await get(sO)).alive, 8000); await sleep(400); await o.evaluate(() => { BB.game.match.player.box.y = -60; }); await until(async () => !(await get(sO)).alive, 4000); await sleep(300);
    check((await get(sH)).cu === 4 && (await get(sO)).cu === 2, 'nobody is paid when you fall by yourself'); await until(async () => (await get(sO)).alive, 8000);
    // The host leaves in the middle of a sip: the tea is still there, and works.
    await set(sO, 5, { tea: 2 }); await sleep(200); await o.keyboard.press('t'); await sleep(500); await o.evaluate(() => { const m = BB.game.match, H = new BB.Host(m.room, m.info, m); window.took = [H.players[m.mySlot].inv.tea, H.players[m.mySlot].hp, H.players[m.mySlot].drink]; H.stop(); });
    check((await o.evaluate(() => took)).join() === '2,5,0', 'a new host keeps your teas');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // Gust orbs, and ores that grow back faster later, in a real duel.
  async gust(b) {
    const { pages, errors, all, stand, jump, same } = await endWindows(b, 2, 'duels'), h = await hostOf(pages), o = pages.find(p => p !== h);
    const sH = await h.evaluate(() => BB.game.match.mySlot), sO = 1 - sH;
    const set = (slot, hp, inv = {}) => h.evaluate(([slot, hp, inv]) => { const H = BB.game.host, p = H.players[slot]; p.hp = hp; p.lastDamageAt = Date.now(); Object.assign(p.inv, inv); H.pushInv(p); H.push(['hp', slot, hp]); H.flush(); }, [slot, hp, inv]);
    const get = slot => h.evaluate(s => { const p = BB.game.host.players[s]; return { hp: p.hp, gust: p.inv.gust, ag: p.inv.ag, cu: p.inv.cu, alive: p.alive, drink: !!p.drink, pos: p.pos.slice(0, 3) }; }, slot);
    await set(sO, 20, { ag: 9 }); await toShop(o); await sleep(250); await o.keyboard.press('e'); const item = o.locator('.item[data-id=gust]');
    for (let i = 1; i <= 4; i++) { await item.click(); await until(() => o.evaluate(i => BB.game.match.myInv().gust === i, i), 3000); }
    await item.scrollIntoViewIfNeeded(); await shot(o, 'shop-gust'); const full = await get(sO);
    check(full.gust === 4 && full.ag === 1 && await item.isDisabled() && /full/.test(await item.textContent()) && await o.textContent('#gustN') === '4', '4 Gust orbs for 8 Silver, and you cannot carry more'); await o.keyboard.press('e');
    // A flat, empty floor high above the map, only for this check. (Both screens get it from the host.)
    await h.evaluate(() => { const H = BB.game.host; for (let x = -3; x <= 3; x++) for (let z = -12; z <= 12; z++) { H.world.set(x, 24, z, BB.B.STONE); H.push(['b', x, 24, z, BB.B.STONE]); } H.flush(); }); await sleep(600);
    const at = (p, x, z, tx, tz) => p.evaluate(([x, z, tx, tz]) => { const P = BB.game.match.player; P.firstPerson = true; P.teleport(x + .5, 25, z + .5, 0); P.kb.set(0, 0, 0); P.camYaw = Math.atan2(-(tx - x), -(tz - z)); P.camPitch = 0; }, [x, z, tx, tz]);
    const watch = p => p.evaluate(() => { const m = BB.game.match; window.path = 0; window.rings = 0; window.far = 0; const x = m.player.box.x, z = m.player.box.z, u = m.gusts.update; m.gusts.update = function (dt) { u.call(this, dt); path = Math.max(path, this.fly.size); rings = Math.max(rings, this.rings.length); far = Math.max(far, Math.hypot(m.player.box.x - x, m.player.box.z - z)); }; });
    // A direct hit from 9 blocks away.
    await at(o, 0, 9, 0, 0); await at(h, 0, 0, 0, 9); await sleep(500); await set(sH, 20); await watch(h); await watch(o);
    await o.keyboard.press('x'); await sleep(230); await shot(h, 'gust-fly'); await until(() => o.evaluate(() => rings > 0), 3000); await shot(o, 'gust-burst'); await sleep(1100);
    const one = await get(sH), seen = await all(() => [path, rings, far]), mineFar = seen[pages.indexOf(h)][2];
    check(one.hp === 18 && (await get(sO)).gust === 3 && mineFar > 2 && one.pos[2] < 0, 'a direct hit from 9 blocks: 2 damage and pushed ' + mineFar.toFixed(1) + ' blocks away');
    check(seen.every(s => s[0] === 1 && s[1] === 3), 'both players see it fly and burst'); check(seen[pages.indexOf(o)][2] < .5, 'the thrower is not pushed');
    // A wall protects.
    const wall = on => h.evaluate(on => { const H = BB.game.host; for (let x = -3; x <= 3; x++) for (let y = 25; y < 29; y++) { const id = on ? BB.B.STONE : 0; H.world.set(x, y, 4, id); H.push(['b', x, y, 4, id]); } H.flush(); }, on);
    await wall(true); await at(o, 0, 9, 0, 0); await at(h, 0, 2, 0, 9); await sleep(500); await set(sH, 20); await o.keyboard.press('x'); await sleep(1300); const safe = await get(sH);
    check(safe.hp === 20 && Math.abs(safe.pos[2] - 2.5) < .2 && await h.evaluate(() => BB.game.host.world.get(0, 26, 4) === BB.B.STONE) && (await get(sO)).gust === 2, 'a wall protects you, and is not broken'); await wall(false);
    // Too fast, or without orbs.
    await at(h, 3, -11, 0, 0); await sleep(300); await o.evaluate(() => { for (let i = 0; i < 6; i++) BB.game.match.request('throw', 0, 1, 0); BB.game.match.request('throw', NaN, 'x', 1e999); }); await sleep(700); check((await get(sO)).gust === 1, 'throwing 6 at once throws one');
    // It stops somebody who drinks, and pushing somebody off counts as your knockout.
    // (This time in third person, over the empty void.)
    await h.evaluate(() => { const H = BB.game.host; for (let x = 24; x <= 32; x++) for (let z = -1; z <= 1; z++) { H.world.set(x, 24, z, BB.B.STONE); H.push(['b', x, 24, z, BB.B.STONE]); } H.flush(); }); await sleep(500); await at(o, 25, 0, 32, 0); await at(h, 32, 0, 25, 0); await sleep(500);
    const aimed = await o.evaluate(async () => { const m = BB.game.match, P = m.player, q = m.players[1 - m.mySlot].av.position; P.firstPerson = false; const V = new THREE.Vector3(); for (let k = 0; k < 40; k++) { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); m.ray.setFromCamera(new THREE.Vector2(0, 0), BB.game.camera); V.set(q.x, q.y + 1, q.z); if (m.ray.ray.distanceToPoint(V) < .2) return true; V.sub(BB.game.camera.position); P.camYaw = Math.atan2(-V.x, -V.z); P.camPitch = -Math.atan2(V.y, Math.hypot(V.x, V.z)); } return false; });
     await set(sH, 10, { tea: 1 }); await set(sO, 20, { cu: 0 }); await h.keyboard.press('t'); await sleep(350); const sip = (await get(sH)).drink; await o.keyboard.press('x'); await sleep(700); const after = await get(sH);
    check(aimed && sip && !after.drink && after.hp <= 8, 'it stops somebody who is drinking tea'); check(await until(async () => !(await get(sH)).alive, 9000) && (await get(sO)).cu === 2, 'pushed off the edge: a knockout, and you get the reward');
    await sleep(300); await o.keyboard.press('x'); await sleep(250); check(/No Gust orbs/.test(await o.textContent('#toast')), 'without orbs the game tells you');
    // Ores.
    const left = s => h.evaluate(async s => { const H = BB.game.host; H.startedAt = Date.now() - s * 1000; H.clockAt = 0; await new Promise(r => setTimeout(r, 350)); const out = {}; for (const id of [BB.B.CU, BB.B.LUM, BB.B.LOG]) { const name = BB.BLOCKS[id].name; H.scheduleRespawn(500, 500, id, id); const k = BB.util.key(500, 500, id); out[name] = Math.round((H.respawns.get(k).at - Date.now()) / 1000); H.respawns.delete(k); } return Object.values(out).join(); }, s);
    const steps = [await left(100), await left(181), await left(361)];
    check(steps.join(' ') === '60,180,60 40,120,60 30,90,60', 'copper, Lumite and wood come back after (seconds): ' + steps.join(' | '));
    const speeds = await h.evaluate(async () => { const H = BB.game.host; H.respawns.set('t', { x: 0, y: 60, z: 0, id: BB.B.CU, at: Date.now() + 30000 }); H.startedAt = Date.now() - 481000; await new Promise(r => setTimeout(r, 350)); const l = Math.round((H.respawns.get('t').at - Date.now()) / 1000); H.respawns.delete('t'); return l; });
    check(speeds === 20, 'an ore that is already growing speeds up too (30 s left becomes 20 s)');
    check(await until(async () => (await all(() => /Ores now grow back 3x as fast/.test(document.getElementById('feed').textContent))).every(Boolean), 8000), 'both players are told'); await shot(o, 'ore-speed');
    check(await o.evaluate(() => { const m = BB.game.match, H = new BB.Host(m.room, m.info, m), s = H.oreSp; H.stop(); return s; }) === 3, 'a new host goes on with the same speed');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // The original and the Arena build next to each other: every menu, practice, and a match in every mode.
  async parity(b) {
    for (const [view, touch, tag] of [[{ width: 1280, height: 720 }, false, 'desktop'], [{ width: 390, height: 844 }, true, 'phone']]) {
      const { o, a, O, errors, same, each, start } = await both(b, 1, view, touch), press = (p, sel) => touch ? p.tap(sel) : p.click(sel), two = sel => Promise.all([o, a].map(p => press(p, sel)));
      await same(tag + '-title'); await start(); await same(tag + '-help'); await two('#helpClose'); await sleep(400); await same(tag + '-lobby');
      if (!touch) { const [e1, e2] = [await engine(o), await engine(a)]; check(e1 === e2, 'the same 3D picture, rules, block pictures, maps and sounds ' + (e1 === e2 ? '' : e1 + ' ' + e2)); }
      await two('#statsBtn'); await same(tag + '-stats'); await two('#statsClose');
      const music = await each(() => BB.music.on); await two('#musicBtn'); check((await each(() => BB.music.on)).every((v, i) => v !== music[i]), 'the music button works on both (' + tag + ')'); await two('#musicBtn');
      await each(() => BB.game.lobby.joinQueue('doubles')); await same(tag + '-queue'); if (touch) check((await each(() => [!/Move the mouse/.test(document.getElementById('toast').textContent), document.getElementById('leaveQueue').offsetHeight < 50, document.getElementById('queue').getBoundingClientRect().left >= 0])).flat().every(Boolean), 'no mouse hint on a phone, and the queue box fits'); await two('#leaveQueue'); await two('#practiceBtn');
      check(await until(async () => (await each(() => !!(BB.game.match && BB.game.match.started && BB.game.match.players[0].alive))).every(Boolean), 9000), 'practice starts on both (' + tag + ')'); await sleep(900); await same(tag + '-practice');
      // Mine a real log with the real button, on both.
      const got = await Promise.all([o, a].map(async p => { await toTree(p); await sleep(200); if (touch) { await p.evaluate(() => { BB.game.match.player.firstPerson = true; }); await sleep(400); const r = await p.locator('[data-act=mine]').boundingBox(), c = await p.context().newCDPSession(p), at = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts }); await at('touchStart', [{ x: r.x + 20, y: r.y + 20 }]); await until(() => wood(p), 6000); await at('touchEnd', []); } else { await p.evaluate(() => { BB.game.match.player.firstPerson = true; }); const x = 640, y = 360; await p.mouse.move(x, y); await p.mouse.down(); await sleep(300); await p.mouse.up(); await toTree(p); await p.mouse.down(); await until(() => wood(p), 6000); await p.mouse.up(); } return wood(p); }));
      check(got.every(w => w > 0), 'mining a tree works on both (' + tag + '): ' + got.join(' and ')); await each(() => { const H = BB.game.host, q = H.players[0]; Object.assign(q.inv, { wood: 30, cu: 30, ag: 30, au: 30, cr: 30, lum: 30 }); H.pushInv(q); H.flush(); });
      check((await Promise.all([toShop(o), toShop(a)])).every(Boolean), 'the shop is in reach'); await sleep(500); if (touch) await two('[data-act=shop]'); else await Promise.all([o, a].map(p => p.keyboard.press('e'))); await same(tag + '-shop');
      const buy = async p => { await press(p, '#shop .item[data-id=sword]'); await sleep(400); return p.evaluate(() => BB.game.match.myInv().sword); }; check((await Promise.all([buy(o), buy(a)])).every(Boolean), 'buying works on both (' + tag + ')'); await same(tag + '-shop-bought'); await two('#shopClose'); await sleep(300);
      await two('#practiceBtn'); check(await until(async () => (await each(() => BB.game.current === BB.game.lobby && !BB.game.leaving)).every(Boolean), 6000), 'back in the lobby on both (' + tag + ')'); await sleep(500); await same(tag + '-lobby-again');
      check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 4).join(' | ')); await o.context().close(); await a.context().close();
    }
  },
  parity2: b => sameMode(b, 'duels', 2),
  parity3: b => sameMode(b, 'normal', 4),
  parity4: b => sameMode(b, 'doubles', 4),

  // Mouse look in the Arena build, and coming back to a page that was put away.
  // The small test browser cannot capture a mouse at all, not even on an empty page. We ask it first: if it cannot,
  // the capture checks are listed as NOT TESTED (try them by hand: click, turn far both ways, Esc, click again).
  async look(b) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message)); const ev = fn => page.evaluate(fn);
    await page.goto(process.env.SITE + 'arena/index.html'); await page.click('#go'); await page.click('#helpClose'); await sleep(1500);
    const blank = await ctx.newPage(); await blank.setContent('<canvas id="c" style="width:300px;height:300px"></canvas>'); const able = await blank.evaluate(() => { const c = document.getElementById('c'); c.onclick = () => { const r = c.requestPointerLock(); if (r && r.catch) r.catch(() => {}); }; }).then(async () => { await blank.mouse.click(100, 100); await sleep(500); return blank.evaluate(() => !!document.pointerLockElement); }); await blank.close(); await page.bringToFront();
    if (!able) console.log('  NOT TESTED  capturing the mouse: this browser cannot do it on any page');
    else {
    if (!await ev(() => !!document.pointerLockElement)) await page.mouse.click(640, 360); check(await until(() => ev(() => !!document.pointerLockElement), 4000), 'a click captures the mouse');
    // A captured mouse only tells how far it moved. We send 40 moves of 60 dots each way: twice as wide as the screen.
    const turn = async dx => { const a = await ev(() => BB.game.lobby.player.camYaw); let x = await ev(() => window.lastX || 640); for (let i = 0; i < 40; i++) await page.mouse.move(x += dx, 360); await page.evaluate(x => { window.lastX = x; }, x); await sleep(150); return await ev(() => BB.game.lobby.player.camYaw) - a; };
    const right = await turn(60), left = await turn(-60); check(Math.abs(right) > 3 && right * left < 0 && Math.abs(right + left) < .1, 'you can keep turning both ways, further than the screen is wide: ' + right.toFixed(1) + ' and ' + left.toFixed(1));
    const rest = await ev(() => BB.game.lobby.player.camYaw); await sleep(700); check(await ev(() => BB.game.lobby.player.camYaw) === rest, 'it stands still when the mouse stands still');
    await ev(() => document.exitPointerLock()); check(await until(() => ev(() => !document.pointerLockElement), 3000), 'the mouse is let go'); await sleep(1400);
    await page.mouse.click(640, 360); check(await until(() => ev(() => !!document.pointerLockElement), 4000), 'another click captures it again');
    }
    check(!errors.length, 'no errors ' + errors.join(' | ')); await ctx.close();
    const T = await table(b, ['a']), f = T.g.a; await enter(f); await sleep(500); await T.page.mouse.click(640, 360); await sleep(400);
    const yaw = () => f.evaluate(() => BB.game.lobby.player.camYaw), y0 = await yaw(); await T.page.mouse.move(640, 360); await T.page.mouse.down(); await T.page.mouse.move(800, 360, { steps: 8 }); await T.page.mouse.up(); await sleep(200); const y1 = await yaw(); await sleep(500);
    check(await f.evaluate(() => BB.game.input.lockFailed) && Math.abs(y1 - y0) > .2 && await yaw() === y1, 'if the browser refuses the mouse, dragging turns you, and nothing spins: ' + (y1 - y0).toFixed(1)); check(!T.errors.length, 'no errors in the frame ' + T.errors.join(' | '));
    // Put away and shown again: no loading, you walk on in the lobby, and others see you again.
    const { pages, errors: more, all } = await endWindows(b, 2, 'duels'), [p, q] = pages; await p.evaluate(() => { window.mark = 1; dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); }); await sleep(400);
    check(await q.evaluate(() => BB.game.lobby.room.peers().length) === 1, 'a page that is put away says goodbye'); await p.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    check(await until(() => p.evaluate(() => BB.game.current === BB.game.lobby && !BB.game.leaving && window.mark === 1), 6000) && await until(() => q.evaluate(() => BB.game.lobby.room.peers().length === 2), 4000), 'shown again: the same page goes on in the lobby, and the others see you'); check(!more.length, 'no errors ' + more.join(' | '));
  },

  // The recording mode for the IU Arena video: two full recordings must be the same, picture by picture.
  async demo(b) {
    const errors = [], open = async on => { const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errors.push(e.message)); if (on) await p.addInitScript('globalThis.IUArenaRecording = true'); await p.addInitScript(arenaRoom); await p.goto(process.env.SITE + 'arena/index.html'); return p; };
    const off = await open(false); await off.click('#go'); await off.waitForFunction(() => window.BB && BB.game); check(await off.evaluate(() => !('IUArenaDemo' in globalThis)), 'a normal start has no recording mode');
    const pair = [await open(true), await open(true)], t0 = Date.now(); await Promise.all(pair.map(p => p.waitForFunction('globalThis.IUArenaDemo', null, { timeout: 5000 }))); check(true, 'with the flag it is ready within 5 seconds');
    const why = await pair[0].evaluate(() => { const D = IUArenaDemo, E = 'engine pass boost switch ring jump hit finish skid lift block bridge blade'.split(' '), bad = []; const no = (c, t) => { if (!c) bad.push(t); };
      no(Number.isInteger(D.bpm) && D.bpm >= 96 && D.bpm <= 182, 'bpm'); no(typeof D.music === 'string' && D.music, 'music'); no(D.scenes.length >= 5 && D.scenes.length <= 32, 'scenes'); no(D.scenes.map(s => s.act).join('') === D.scenes.map(s => s.act).sort().join('') && [0, 1, 2, 3].every(a => D.scenes.some(s => s.act === a)), 'acts'); no(new Set(D.scenes.map(s => s.tag)).size === D.scenes.length, 'tags twice');
      for (const s of D.scenes) { no(/^[a-z0-9-]{1,28}$/.test(s.tag), s.tag); no(Number.isInteger(s.beats) && s.beats >= 1 && s.beats <= 24, s.tag + ' beats'); no(typeof s.action === 'string' && s.action, s.tag + ' action'); no(s.cues.length <= 15 && s.cues.every(([t, e], i) => t >= 0 && t < s.beats && E.includes(e) && (!i || t >= s.cues[i - 1][0])), s.tag + ' cues'); }
      const sec = D.scenes.reduce((t, s) => t + s.beats, 0) * 60 / D.bpm; no(sec >= 25 && sec <= 30, sec + ' s'); return bad.join() || sec; });
    check(typeof why === 'number', 'the plan of the film follows the rules: ' + why + (typeof why === 'number' ? ' seconds' : ''));
    // Every picture of the whole film, in order. We keep a number for each picture that changes when any dot changes.
    const film = p => p.evaluate(async () => { const D = IUArenaDemo, out = [], bad = new Set(); let beats = 0; const now = () => JSON.stringify([simulatedCalls, IUArena.storage.getItem('progress.v1'), BB.stats.load(), BB.store.get('bb-trophies')]), before = now();
      for (let s = 0; s < D.scenes.length; s++) { const a = Math.round(beats * 1800 / D.bpm); beats += D.scenes[s].beats; const n = Math.round(beats * 1800 / D.bpm) - a, list = [];
        for (let f = 0; f < n; f++) { const c = await D.draw(s, f, n); if (!(c instanceof HTMLCanvasElement) || c.width !== 1280 || c.height !== 720) bad.add('size'); const d = new Uint32Array(c.getContext('2d').getImageData(0, 0, 1280, 720).data.buffer); let h = 0, clear = 255; for (let i = 0; i < d.length; i++) { h = (Math.imul(h, 31) + d[i]) | 0; clear &= d[i] >>> 24; } if (clear !== 255) bad.add('see-through'); list.push(h); } out.push(list); }
      return { out, bad: [...bad], saved: before === now() ? '' : before + ' > ' + now() }; });
    const [x, y] = await Promise.all(pair.map(film)), all = x.out.flat(); let other = 0; x.out.forEach((l, s) => l.forEach((h, f) => { if (y.out[s][f] !== h) other++; }));
    check(all.length === 840 && !x.bad.length && !y.bad.length, all.length + ' pictures, each 1280 x 720 and not see-through ' + x.bad); check(!other, 'two recordings are the same, dot by dot (' + other + ' different pictures)');
    const still = x.out.map(l => { let run = 0, most = 0; l.forEach((h, i) => { run = i && h === l[i - 1] ? run + 1 : 0; most = Math.max(most, run); }); return most; }); check(Math.max(...still) < 5, 'something moves all the time (longest stand-still: ' + Math.max(...still) + ' pictures)');
    check(new Set(x.out.map(l => l[0])).size === 8, 'every scene starts with its own picture'); check(!x.saved && !y.saved, 'nothing is saved, sent or joined, and wins and trophies stay the same ' + x.saved);
    // The game after a recording: it still starts, and its clock and chance are its own again.
    const p = pair[0]; await p.click('#go'); await p.waitForFunction(() => window.BB && BB.game); await sleep(500); const real = await p.evaluate(() => [Math.abs(BB.today() - Date.now()) < 50, Math.abs(BB.now() - performance.now()) < 50, BB.random() !== BB.random()].every(Boolean)); check(real, 'the game has its own clock and chance back');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 4).join(' | ')); console.log('  (' + Math.round((Date.now() - t0) / 1000) + ' s)');
  },

  // Wins and stats: counting, the results table, the stats screen and saving.
  async stats(b) {
    const alone = (async () => {   // practice, saving and damaged data, in a window of its own
      const { ctx, p, errors } = await solo(b); await enterSolo(p);
      await p.evaluate(() => { const H = BB.game.host; H.hurt(H.players[0], H.players[0], 99, 0, 0, 0); H.flush(); }); await sleep(500);
      const practice = await p.evaluate(() => localStorage.getItem('bb-stats'));
      await p.evaluate(() => { BB.stats.win('normal', BB.stats.start('normal')); BB.stats.start('duels'); BB.stats.add('bk'); }); await p.reload();
      const kept = await p.evaluate(() => JSON.stringify(BB.stats.load())), bad = await p.evaluate(() => ['{oops', '7', 'null', '{"modes":{"duels":{"p":3,"w":8},"x":{"p":1}},"ko":-2,"best":"9"}'].map(t => { localStorage.setItem('bb-stats', t); return JSON.stringify(BB.stats.total()) + BB.stats.load().ko; }).join(' '));
      await ctx.close(); return { practice, kept, bad, errors };
    })();
    const { pages, errors, all } = await endWindows(b, 2, 'duels'), h = await hostOf(pages), load = () => all(() => BB.stats.load());
    const one = await alone;
    check(one.practice === null, 'practice does not count');
    check(one.kept === '{"modes":{"duels":{"p":1,"w":0},"normal":{"p":1,"w":1}},"ko":0,"down":0,"bk":1,"streak":0,"best":1}' || (JSON.parse(one.kept).best === 1 && JSON.parse(one.kept).bk === 1 && JSON.parse(one.kept).modes.normal.w === 1), 'they are still there after a reload: ' + one.kept);
    check(one.bad === '[0,0]0 [0,0]0 [0,0]0 [3,3]0', 'damaged data does no harm: ' + one.bad);
    check((await load()).every(s => s.modes.duels.p === 1 && s.modes.duels.w === 0), 'a match counts from its start');
    const ko = async i => { await h.evaluate(i => { const H = BB.game.host; H.hurt(H.players[i], H.players[1 - i], 99, 0, 0, 0); H.flush(); }, i); await sleep(400); };
    await ko(1); await ko(0); await until(() => h.evaluate(() => BB.game.host.players.every(p => p.alive)), 9000);
    await h.evaluate(() => { const H = BB.game.host, c = H.map.islands[1].beacon, p = H.players[0]; H.beacons[1].hp = 1; p.pos = [c[0] + .5, c[1] + 1, c[2] + .5, 0]; p.nextHit = 0; H.hitBeacon(p, 1); H.flush(); }); await sleep(300); await ko(1);
    check(await until(async () => (await all(() => BB.game.match.over)).every(Boolean), 5000), 'the match ends'); const [w, l] = await load();
    check(w.ko === 2 && w.down === 1 && w.bk === 1 && w.modes.duels.w === 1 && w.streak === 1 && w.best === 1, 'the winner: ' + JSON.stringify(w));
    check(l.ko === 1 && l.down === 2 && l.bk === 0 && l.modes.duels.w === 0 && l.streak === 0, 'the other player: ' + JSON.stringify(l));
    const rows = await all(() => [...document.querySelectorAll('#results tr')].slice(1).map(r => [...r.children].map(c => c.textContent).join(' ')).join(', '));
    check(rows.every(r => r === 'Player_0 2 1 1, Player_1 1 0 2'), 'both see the same results: ' + rows[0]); check(await pages[0].locator('#results p').textContent() === 'Win number 1' && !(await pages[1].locator('#results p').count()), 'the winner sees the number of wins');
    for (const [name, width, height] of [['desk', 900, 600], ['phone', 360, 740], ['side', 740, 360]]) { await pages[0].setViewportSize({ width, height }); await sleep(250); const r = await pages[0].evaluate(() => { const r = document.getElementById('banner').getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }); await shot(pages[0], 'results-' + name); check(r, 'the results fit on the screen (' + name + ')'); }
    await pages[0].setViewportSize({ width: 900, height: 600 }); await Promise.all(pages.map(p => p.locator('#toLobby').click())); check(await until(async () => (await all(() => BB.game.current === BB.game.lobby && !BB.game.leaving)).every(Boolean), 6000), 'back to the lobby'); await sleep(900);
    check(await pages[0].evaluate(() => getComputedStyle(document.getElementById('bottom')).display !== 'none' || document.body.dataset.scene === 'lobby') && !(await pages[0].evaluate(() => document.body.classList.contains('over'))), 'the results are gone');
    // The stats screen.
    const p = pages[0]; await pages[1].evaluate(() => BB.game.lobby.joinQueue('normal')); await p.evaluate(() => BB.game.lobby.joinQueue('normal')); await p.bringToFront(); await p.keyboard.press('g'); await sleep(300);
    const seen = await p.locator('#stats').innerText(); check(/1\s*Wins\s/i.test(seen) && /Duels \(1v1\)\s+1\s+1\s+100%/.test(seen) && /Player_0 \(you\)\s+1\s+1\s+Player_1\s+1\s+0/.test(seen), 'the stats screen shows your numbers, and the players in the lobby with the most wins first');
    for (const [name, width, height] of [['desk', 900, 600], ['phone', 360, 740], ['side', 740, 360]]) { await p.setViewportSize({ width, height }); await sleep(250); await shot(p, 'stats-' + name); check(await p.evaluate(() => { const d = document.querySelector('#stats>div'), r = d.getBoundingClientRect(); return d.scrollWidth <= d.clientWidth + 1 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), 'the stats screen fits (' + name + ')'); }
    await p.setViewportSize({ width: 900, height: 600 }); await p.keyboard.press('Escape'); await sleep(300);
    check(await p.evaluate(() => document.getElementById('stats').hidden && BB.game.lobby.queued && !document.body.classList.contains('menu')), 'Esc closes it and you stay in the queue');
    await p.locator('#statsBtn').click(); check(await p.evaluate(() => !document.getElementById('stats').hidden), 'the button opens it too');
    // The second match starts while it is open. Leaving in the middle counts as played, and ends the streak.
    for (const q of pages) await q.evaluate(() => BB.game.lobby.joinQueue('duels'));
    check(await until(async () => (await all(() => !!(BB.game.match && BB.game.match.started))).every(Boolean), 40000) && await p.evaluate(() => document.getElementById('stats').hidden && !document.body.classList.contains('menu')), 'a match starts while it is open: it closes by itself');
    await p.evaluate(() => BB.game.backToLobby({})); await sleep(1200); const quit = (await load())[0];
    check(quit.modes.duels.p === 2 && quit.modes.duels.w === 1 && quit.streak === 0 && quit.best === 1, 'leaving in the middle counts as a match without a win');
    errors.push(...one.errors); check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 4).join(' | '));
  },

  // 2v2 in 4 windows: partners share an island and a Beacon, cannot hurt each other, and win together.
  async doubles(b) {
    const { pages, errors, all } = await endWindows(b, 4, 'doubles', async (pages, all) => {
      check(await until(async () => (await all(() => !!BB.game.lobby.pending)).every(Boolean), 8000), 'the 4th player on the green pad starts the countdown');
      await until(async () => (await all(() => /Your partner is/.test(document.getElementById('bannerSub').textContent))).every(Boolean), 4000);
      const said = await all(() => (document.getElementById('bannerSub').textContent.match(/partner is (\w+)/) || [])[1]);
      check(said.join() === 'Player_1,Player_0,Player_3,Player_2', 'everybody is told who their partner is: ' + said.join(', '));
      await shot(pages[0], 'doubles-countdown');
    });
    const h = await hostOf(pages), wait = ms => sleep(ms);
    const order = await all(() => BB.game.match.mySlot); check(order.join() === '0,1,2,3', 'the first two on the pad are Blue, the next two Green');
    const at = await all(() => { const m = BB.game.match, P = m.player.box; return { n: m.beacons.length, team: m.myTeam, x: P.x, z: P.z, stuck: m.world.boxBlocked(P.x, P.y + .05, P.z, .3, 1.75), far: Math.hypot(P.x - m.map.islands[m.myTeam].cx, P.z - m.map.islands[m.myTeam].cz) }; });
    check(at.every(a => a.n === 2 && !a.stuck && a.far < 15) && [0, 2].every(i => { const d = Math.hypot(at[i].x - at[i + 1].x, at[i].z - at[i + 1].z); return d > 1 && d < 3; }), '2 islands with 2 Beacons, partners appear next to each other and nobody is stuck');
    check(await h.evaluate(() => BB.game.host.fair.ok), 'both islands are equal');
    const cards = await pages[1].evaluate(() => [...document.querySelectorAll('.bcn')].map(c => [...c.querySelectorAll('.bn span')].map(e => e.textContent).join('+') + (c.classList.contains('me') ? '*' : '')).join(' '));
    check(cards === 'Player_0+Player_1 (you)* Player_2+Player_3', 'one card for each Beacon, with both names: ' + cards); await shot(pages[1], 'doubles-start');
    // Put everybody close together on the middle island: 0 and 1 are partners, 2 is an enemy.
    const place = (i, x, z) => pages[i].evaluate(([x, z]) => { const m = BB.game.match; m.player.teleport(x + .5, 30, z + .5, 0); m.player.vel && (m.player.vel.y = 0); }, [x, z]);
    await h.evaluate(() => { const H = BB.game.host; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { H.world.set(x, 29, z, BB.B.STONE); H.push(['b', x, 29, z, BB.B.STONE]); } H.flush(); }); await wait(500);
    const meet = async () => { await place(0, 0, 0); await place(1, 1, 0); await place(2, 0, 1); await place(3, 3, 3); await wait(700); }, hp = () => h.evaluate(() => BB.game.host.players.map(p => p.hp)); await meet();
    await pages[0].evaluate(() => { BB.game.match.request('hitp', 1); }); await wait(700); const one = await hp(); await pages[0].evaluate(() => { BB.game.match.request('hitp', 2); }); await wait(500); const two = await hp();
    check(one[1] === 20 && two[1] === 20 && two[2] < 20, 'you cannot hurt your partner, but you can hurt the others: ' + two.join(' ')); await meet();
    const before = await all(() => [BB.game.match.player.box.x, BB.game.match.player.box.z]);
    await h.evaluate(() => { const H = BB.game.host, p = H.players[0]; H.burst({ nr: 9, by: p, p: [1, 31, 1], v: [0, -5, 0] }); H.flush(); }); await wait(900);
    const after = await all(() => [BB.game.match.player.box.x, BB.game.match.player.box.z]), moved = after.map((a, i) => +Math.hypot(a[0] - before[i][0], a[1] - before[i][1]).toFixed(1));
    check(moved[0] < .2 && moved[1] < .2 && moved[2] > .8, 'a Gust orb does not push you or your partner: ' + moved.join(' '));
    const aimAt = i => pages[0].evaluate(async i => { const m = BB.game.match, P = m.player, q = m.players[i].av.position; P.box.x = 0.5; P.box.z = 0.5; P.firstPerson = true; let hits = 0; for (let k = 0; k < 20; k++) { P.camYaw = Math.atan2(-(q.x - P.box.x), -(q.z - P.box.z)); P.camPitch = 0.1; await new Promise(r => requestAnimationFrame(r)); const t = m.aim(); if (t && t.kind === 'player') hits++; } return hits; }, i);
    await meet(); const aimed = await aimAt(1), foe = await aimAt(2);
    check(aimed === 0 && foe > 5, 'aiming at your partner does nothing, so you can hit through them');
    // The shop and the Beacon belong to both.
    await h.evaluate(() => { const H = BB.game.host; for (const i of [0, 1]) { H.players[i].inv.lum = 20; H.players[i].inv.ag = 20; H.pushInv(H.players[i]); } H.flush(); });
    await Promise.all([0, 1].map(i => pages[i].evaluate(() => { const m = BB.game.match, s = m.myIsland().shop; m.player.teleport(s[0], 1, s[2] + (m.myIsland().cz < 0 ? 1.5 : -1.5), 0); }))); await wait(600);
    await pages[1].evaluate(() => BB.game.match.buy('heal')); await pages[0].evaluate(() => BB.game.match.buy('sword')); await wait(700);
    check((await all(() => BB.game.match.beacons.map(b => !!b.up.heal).join())).every(v => v === 'true,false'), 'an upgrade one partner buys counts for both');
    const own = await pages[0].evaluate(async () => { const m = BB.game.match, c = m.myIsland().beacon; m.player.teleport(c[0] + .5, c[1] + 2, c[2] + .5, 0); await new Promise(r => setTimeout(r, 400)); m.request('mine', ...c); await new Promise(r => setTimeout(r, 500)); return m.beacons[0].hp === BB.CONFIG.BEACON_HP; });
    check(own, 'nobody can break the Beacon of their own team');
    // Green loses its Beacon, then its players one after the other.
    const ko = async i => { await h.evaluate(i => { const H = BB.game.host, p = H.players[i]; H.hurt(p, H.players[1], 99, 0, 0, 0); H.flush(); }, i); await wait(500); };
    await ko(3); check(await until(() => h.evaluate(() => BB.game.host.players[3].alive), 7000), 'with a Beacon you come back');
    await h.evaluate(() => { const H = BB.game.host, b = H.beacons[1], c = H.map.islands[1].beacon, p = H.players[1]; b.hp = 1; p.pos = [c[0] + .5, c[1] + 1, c[2] + .5, 0]; p.nextHit = 0; H.hitBeacon(p, 1); H.flush(); }); await wait(500);
    check((await all(() => BB.game.match.beacons[1].broken)).every(Boolean) && await pages[2].locator('#bannerTitle').textContent() === 'Your Beacon is broken!' && await pages[3].locator('#bannerTitle').textContent() === 'Your Beacon is broken!', 'when the Beacon breaks, both partners are told');
    await ko(2); check(!(await all(() => BB.game.match.over)).some(Boolean) && /Player_3 is still in/.test(await pages[2].locator('#bannerSub').textContent()), 'one partner out: the match goes on, and you are told to stay');
    await shot(pages[3], 'doubles-one-left');
    await ko(3); check(await until(async () => (await all(() => BB.game.match.over)).every(Boolean), 5000), 'both out: the match is over');
    const titles = await all(() => document.getElementById('bannerTitle').textContent); check(titles.join('|') === 'Your team wins!|Your team wins!|Blue team wins!|Blue team wins!', 'both winners win: ' + titles.join(' | ')); await shot(pages[0], 'doubles-win');
    const won = await all(() => JSON.stringify(BB.stats.load().modes.doubles)); check(won.join() === '{"p":1,"w":1},{"p":1,"w":1},{"p":1,"w":0},{"p":1,"w":0}', 'the win counts for both partners');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 4).join(' | '));
  },

  // 2v2: the host leaves in the middle, their partner plays on, and the endgame counts the health of both.
  async doubles2(b) {
    const { pages, errors, jump, stand } = await endWindows(b, 4, 'doubles'), h0 = await hostOf(pages), i0 = pages.indexOf(h0), mate = pages[i0 ^ 1];
    await h0.evaluate(() => { const H = BB.game.host; H.beacons[0].up.alarm = true; H.push(['up', 0, 'alarm']); H.beacons[1].hp = 77; H.push(['bcn', 1, 77, 0, 0, -1]); H.flush(); }); await sleep(500); await h0.close();
    const rest = pages.filter(p => p !== h0), all = fn => Promise.all(rest.map(p => p.evaluate(fn)));
    check(await until(async () => (await all(() => !!BB.game.host)).some(Boolean), 15000), 'somebody else takes over'); const h = await hostOf(rest);
    check(await h.evaluate(() => { const H = BB.game.host; return H.players.map(p => p.team).join() === '0,0,1,1' && H.beacons[0].up.alarm && H.beacons[1].hp === 77; }), 'the teams and Beacons stay as they were');
    check(await until(() => h.evaluate(i => BB.game.host.players[i].out, i0), 12000) && !(await all(() => BB.game.match.over)).some(Boolean) && await mate.evaluate(() => BB.game.match.players[BB.game.match.mySlot].alive), 'the partner of the one who left plays on alone');
    // The very last ground: one player with 15 against two with 9 and 8 together.
    await jump(720 + 50 * 4 + 20); await Promise.all(rest.map((p, i) => stand(p, i * 2 - 2, 3))); await sleep(500);
    const team = await mate.evaluate(() => BB.game.match.myTeam);
    await h.evaluate(t => { const H = BB.game.host; let k = 0; for (const p of H.players) if (!p.out) { p.hp = p.team === t ? 15 : [9, 8][k++]; p.lastDamageAt = Date.now() + 1e6; H.push(['hp', p.slot, p.hp]); } H.flush(); }, team);
    await jump(720 + 50 * 4 + 45 + 7 * 5 + 1);
    check(await until(async () => (await all(() => BB.game.match.over)).every(Boolean), 9000), 'the match ends on the last ground');
    const titles = await all(() => [BB.game.match.myTeam, document.getElementById('bannerTitle').textContent]); check(titles.every(([t, s]) => t === team ? /team wins!$/.test(s) && s !== 'Your team wins!' : s === 'Your team wins!'), 'partners count together: 9 + 8 beats 15 ' + JSON.stringify(titles));
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 4).join(' | '));
  },

  // Pages where nobody else can join: the pads say so, and you never wait in a queue.
  async offline(b) {
    const errors = [], open = async (url, before, size) => {
      const ctx = await b.newContext({ viewport: size || { width: 900, height: 600 } }), p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
      if (before) await p.addInitScript(before);
      await p.goto(process.env.SITE + url); if (!/arena/.test(url)) await p.fill('#name', 'Tester'); const note = await p.textContent('#titleNote');
      await p.click('#go'); await p.waitForFunction(() => window.BB && BB.game); await p.evaluate(() => BB.hud.help(false)); await sleep(300); return [p, note];
    };
    const pad = async (p, id) => { await p.evaluate(id => { const L = BB.game.lobby, d = L.map.pads.find(d => d.mode.id === id); document.getElementById('toast').textContent = ''; L.player.teleport(d.x, 1, d.z, 0); }, id); await sleep(500); return p.evaluate(() => ({ said: document.getElementById('toast').textContent, prompt: document.getElementById('prompt').textContent, waits: BB.game.lobby.queued || !document.getElementById('queue').hidden })); };
    const [a, note] = await open('arena/index.html');
    check(/Practice only: Matches can't start on this page, only on IU Arena\. You can practice alone/.test(note), 'the arena/ page says it before you enter: ' + note);
    for (const id of ['duels', 'normal']) { const r = await pad(a, id); check(/can't start on this page, only on IU Arena/.test(r.said) && /can't start/.test(r.prompt) && !r.waits, 'the ' + id + ' pad says that matches cannot start, and does not queue you'); }
    await shot(a, 'offline-pad'); await a.keyboard.press('p');
    check(await until(() => a.evaluate(() => !!(BB.game.match && BB.game.match.info.practice)), 8000), 'practice still works there');
    const [c] = await open('arena/index.html', null, { width: 390, height: 844 }); await pad(c, 'duels'); await shot(c, 'offline-pad-phone');
    const box = await c.evaluate(() => { const r = document.getElementById('toast').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width > 0; }); check(box, 'the message fits on a phone');
    const [n] = await open('index.html', () => { delete window.BroadcastChannel; }); const r = await pad(n, 'duels');
    check(/browser can't connect/.test(r.said) && !r.waits, 'the normal version says it too when the browser cannot connect windows');
    const [ok] = await open('index.html'); const w = await pad(ok, 'duels'); check(w.waits && !/can't/.test(w.said + w.prompt), 'where matches work, the pad still queues you');
    check(!errors.length, 'no errors ' + errors.join(' | '));
  },

  // Players leave at bad moments (normal version, 5 windows).
  async leavers(b) {
    const ctx = await b.newContext({ viewport: { width: 700, height: 500 } }), errors = [], pages = [];
    const all = (list, fn, a) => Promise.all(list.map(p => p.evaluate(fn, a)));
    for (let i = 0; i < 5; i++) {
      const p = await ctx.newPage(); pages.push(p); p.on('pageerror', e => errors.push(e.message));
      await p.goto(process.env.SITE + 'index.html'); await p.fill('#name', 'Player_' + i); await p.click('#go'); await p.waitForFunction(() => window.BB && BB.game); await p.evaluate(() => BB.hud.help(false));
    }
    for (const p of pages.slice(0, 4)) { await p.evaluate(() => BB.game.lobby.joinQueue()); await sleep(60); }
    await until(async () => (await all(pages.slice(0, 4), () => !!BB.game.lobby.pending)).every(Boolean));
    const hosts = await all(pages, () => !!BB.game.host), first = pages[hosts.indexOf(true)], rest = pages.filter(p => p !== first);
    await first.close();      // the host closes the game during the countdown
    await rest[3].evaluate(() => BB.game.lobby.joinQueue());
    check(await until(async () => (await all(rest, () => !!(BB.game.match && BB.game.match.started))).every(Boolean), 62000), 'the host leaves during the countdown: the others are not stuck, and a new match starts');
    // Now the new host leaves in the middle of the match, and one player had already heard more than the next host.
    const h2 = (await all(rest, () => !!BB.game.host)).indexOf(true); if (h2 < 0) return;
    const three = rest.filter((_, i) => i !== h2); await sleep(1500);
    await three[2].evaluate(() => { BB.game.match.nextSeq += 6; });
    await rest[h2].close();
    check(await until(async () => (await all(three, () => !!BB.game.host)).some(Boolean), 12000), 'the host leaves during the match: somebody else takes over');
    await sleep(700);
    const log = await three[0].evaluate(() => { const m = BB.game.match, i = m.map.islands[m.mySlot]; let l; m.world.forEach((x, y, z, id) => { if (id === BB.B.LOG && !l && Math.hypot(x - i.cx, z - i.cz) < i.R) l = [x, y, z]; }); const P = m.player; P.frozen = true; P.teleport(l[0] + 1.6, l[1], l[2] + .5); P.yaw = -Math.PI / 2; return l; });
    await sleep(300); await three[0].evaluate(l => BB.game.match.request('mine', ...l), log);
    check(await until(async () => (await all(three, l => BB.game.match.world.get(...l) === 0, log)).every(Boolean), 5000), 'and all three still see the same world');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // 1v1 from the pad to the win, in the normal version. A third player waits for another mode.
  async duel(b) {
    const ctx = await b.newContext({ viewport: { width: 900, height: 600 } }), errors = [], pages = [];
    for (let i = 0; i < 3; i++) {
      const p = await ctx.newPage(); pages.push(p); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/pointer lock|favicon|404/i.test(m.text())) errors.push(m.text()); });
      await p.goto(process.env.SITE + 'index.html'); await p.fill('#name', 'Player_' + i); await p.click('#go'); await p.waitForFunction(() => window.BB && BB.game); await p.evaluate(() => BB.hud.help(false));
    }
    const [a, c, other] = pages, two = [a, c], both = (fn, x) => Promise.all(two.map(p => p.evaluate(fn, x)));
    const pad = (p, id) => p.evaluate(id => { const L = BB.game.lobby, d = L.map.pads.find(d => d.mode.id === id); L.player.teleport(d.x, 1, d.z, 0); }, id);
    await pad(a, 'trios'); await sleep(400); check(await a.evaluate(() => !BB.game.lobby.queued), 'a closed portal does not queue you');
    await pad(other, 'normal'); await pad(a, 'normal'); await sleep(400); await pad(a, 'duels'); await sleep(600);
    check(/Duels \(1v1\).*1\/2/.test(await a.locator('#queueText').textContent()), 'the red pad joins the Duels queue, also when you were in another one: ' + await a.locator('#queueText').textContent());
    check(await other.evaluate(() => BB.game.lobby.queueList('normal').length === 1 && BB.game.lobby.queueList('duels').length === 1), 'every mode has its own queue');
    await pad(c, 'duels'); await until(async () => (await both(() => !!BB.game.lobby.pending)).every(Boolean), 5000); await sleep(300); await shot(a, 'duel-countdown');
    check(/Both players are in/.test(await a.locator('#bannerSub').textContent()), 'two players are enough: the countdown starts');
    check(await until(async () => (await both(() => !!(BB.game.match && BB.game.match.started && BB.game.match.players.every(p => p.alive)))).every(Boolean), 30000), 'the duel starts for both');
    check(await other.evaluate(() => BB.game.lobby.queued && !BB.game.lobby.pending && !BB.game.match), 'the player waiting for Normal stays in the lobby');
    const maps = await both(() => { const m = BB.game.match, w = []; m.world.forEach((x, y, z, id) => w.push([x, y, z, id].join())); let h = 0; for (const ch of w.sort().join(';')) h = (h * 31 + ch.charCodeAt(0)) | 0; const i = m.map.islands; return { h, n: i.length, sum: [i[0].cx + i[1].cx, i[0].cz + i[1].cz], fair: BB.fairnessCheck(m.world, m.map).ok, mid: m.world.get(0, 0, 0) === BB.B.LUM, cards: document.querySelectorAll('.bcn').length, side: !m.world.get(m.map.D, 0, 0) && !m.world.get(-m.map.D, 0, 0), face: Math.sign(-Math.cos(m.player.camYaw)) === Math.sign(-m.player.box.z), level: BB.music.level }; });
    check(maps[0].h === maps[1].h && maps.every(m => m.n === 2 && m.sum.join() === '0,0' && m.fair && m.mid && m.side), 'two equal islands face each other with the middle island between them, the same for both');
    check(maps.every(m => m.cards === 2 && m.face), 'two player cards, and both look toward the middle'); await sleep(2600); await shot(a, 'duel-start');
    // Fight: knockback and damage, then the Beacon, then the last knockout.
    const hostI = (await both(() => !!BB.game.host)).indexOf(true), host = two[hostI], foe = c;
    const s0 = await a.evaluate(() => BB.game.match.mySlot), s1 = 1 - s0;
    await a.evaluate(() => { const P = BB.game.match.player; P.teleport(6.5, 1, 1.5, 0); }); await foe.evaluate(() => BB.game.match.player.teleport(8.5, 1, 1.5, 0)); await sleep(300);
    await a.evaluate(s => BB.game.match.request('hitp', s), s1);
    check(await until(() => foe.evaluate(() => BB.game.match.players[BB.game.match.mySlot].hp === 18), 3000), 'a hit takes health from the other player');
    await foe.evaluate(() => { BB.game.match.player.box.y = -60; });
    check(await until(() => foe.evaluate(() => !BB.game.match.players[BB.game.match.mySlot].alive), 4000) && await until(() => foe.evaluate(() => BB.game.match.players[BB.game.match.mySlot].alive), 8000) && !(await a.evaluate(() => BB.game.match.over)), 'while your Beacon is lit you come back');
    await host.evaluate(s => { BB.game.host.beacons[s].hp = 1; }, s1);
    await a.evaluate(s => { const m = BB.game.match, i = m.map.islands[s].beacon, P = m.player; P.frozen = true; P.teleport(i[0] + .5, 2, i[2] + 2.2, Math.PI); P.yaw = Math.PI; m.request('mine', ...i); }, s1);
    check(await until(async () => (await both(s => BB.game.match.beacons[s].broken, s1)).every(Boolean), 4000), 'the Beacon breaks on both screens'); await sleep(100);
    await a.evaluate(() => { const m = BB.game.match; m.player.teleport(...m.myIsland().spawn, 0); m.player.frozen = false; }); await foe.evaluate(() => { BB.game.match.player.box.y = -60; });
    check(await until(async () => (await both(() => BB.game.match && BB.game.match.over)).every(Boolean), 5000) && await a.locator('#bannerTitle').textContent() === 'You win!' && /^Player_\d wins!$/.test(await foe.locator('#bannerTitle').textContent()), 'the next knockout ends the duel: one wins, the other loses');
    await shot(a, 'duel-win');
    check(await until(async () => (await both(() => !BB.game.match && document.body.dataset.scene === 'lobby')).every(Boolean), 16000), 'both are back in the lobby');
    check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
  },

  // 1v1 through the simulated Arena, where the host leaves in the middle.
  async duel2(b) {
    const t = await table(b, ['a', 'c'], { size: { width: 1200, height: 500 } }), { page, g } = t, all = ['a', 'c'];
    await page.evaluate(() => { S.twice = true; });
    for (const n of all) await hook(g[n], 'join');
    for (const n of all) await g[n].evaluate(() => { BB.hud.help(false); BB.game.lobby.joinQueue('duels'); });
    const on = () => until(async () => (await Promise.all(all.map(n => g[n].evaluate(() => !!(BB.game.match && BB.game.match.started && BB.game.match.map.islands.length === 2 && BB.game.match.players.every(p => p.alive)))))).every(Boolean), 30000);
    check(await on(), 'a duel starts on Arena with 2 players');
    const host = await g.a.evaluate(() => !!BB.game.host) ? 'a' : 'c', rest = all.find(n => n !== host);
    const log = await toTree(g[rest]); await sleep(300); await g[rest].evaluate(l => BB.game.match.request('mine', ...l), log);
    check(await until(async () => (await Promise.all(all.map(n => g[n].evaluate(l => BB.game.match.world.get(...l) === 0, log)))).every(Boolean)), 'both see the same block break');
    await page.evaluate(h => { S.blocked = h; S.drop(h); }, host);
    check(await until(async () => (await g[rest].locator('#bannerTitle').textContent()) === 'You win!', 20000), 'the other player leaves: you win, you are not stuck');
    check(await until(async () => (await hook(g[rest], 'state')).startsWith('lobby'), 16000), 'and you go back to the lobby');
    await finish(t);
  },
};

// Windows of the normal version, in a match of this mode, with helpers to skip time.
const hostOf = async pages => pages[(await Promise.all(pages.map(p => p.evaluate(() => !!BB.game.host)))).indexOf(true)];
async function endWindows(b, n, mode, waiting) {
  const ctx = await b.newContext({ viewport: { width: 900, height: 600 } }), errors = [], pages = [];
  for (let i = 0; i < n; i++) {
    const p = await ctx.newPage(); pages.push(p); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/pointer lock|favicon|404/i.test(m.text())) errors.push(m.text()); });
    await p.goto(process.env.SITE + 'index.html'); await p.fill('#name', 'Player_' + i); await p.click('#go'); await p.waitForFunction(() => window.BB && BB.game); await p.evaluate(() => BB.hud.help(false));
  }
  // All windows share one browser here. Real players each have their own, so give every window its own stats.
  for (const p of pages) await p.evaluate(() => { let mine = null; const { get, set } = BB.store; BB.store.get = k => k === 'bb-stats' ? mine : get.call(BB.store, k); BB.store.set = (k, v) => { if (k === 'bb-stats') mine = v; else set.call(BB.store, k, v); }; });
  for (const p of pages) { await p.evaluate(m => BB.game.lobby.joinQueue(m), mode); await sleep(60); }
  const all = fn => Promise.all(pages.map(p => p.evaluate(fn)));
  if (waiting) await waiting(pages, all);
  check(await until(async () => (await all(() => !!(BB.game.match && BB.game.match.started && BB.game.match.players.every(p => p.alive)))).every(Boolean), 40000), 'a match with ' + n + ' players starts');
  // Set the match clock of the host to s seconds; the other screens follow by themselves.
  const jump = async s => { const h = await hostOf(pages.filter(p => !p.isClosed())); await h.evaluate(s => { const H = BB.game.host; H.startedAt = Date.now() - s * 1000; H.clockAt = 0; }, s); await sleep(400); };
  // Stand still on top of the ground at x, z.
  const stand = (p, x, z) => p.evaluate(([x, z]) => { const m = BB.game.match; let y = 20; while (y > -20 && !m.world.get(x, y, z)) y--; m.player.teleport(x + .5, y + 1, z + .5, 0); }, [x, z]);
  const same = async () => new Set(await all(() => { let h = 0, n = 0; BB.game.match.world.forEach((x, y, z, id) => { h = (h + (x * 73 + y * 179 + z * 283 + id * 31) * 7919) | 0; n++; }); return h + ':' + n; })).size === 1;
  return { pages, errors, all, jump, stand, same };
}

// One window of the normal version, and a match with only you in it.
async function solo(b) {
  const ctx = await b.newContext({ viewport: { width: 900, height: 600 } }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/pointer lock|favicon|404/i.test(m.text())) errors.push(m.text()); });
  await p.goto(process.env.SITE + 'index.html'); await p.fill('#name', 'Tester'); await p.click('#go');
  await p.waitForFunction(() => window.BB && BB.game); await p.evaluate(() => BB.hud.help(false));
  return { ctx, p, errors };
}
async function enterSolo(p) {
  await p.evaluate(() => { const g = BB.game, me = BB.net.myPeer; g.prepareMatch({ id: 'solo' + BB.util.id(8), practice: true, seed: 12345, host: me, players: [{ peer: me, slot: 0, name: 'Tester', color: '#3a7bd5', body: 'blocky' }] }, true); g.enterMatch(); });
  await p.waitForFunction(() => BB.game.match && BB.game.match.started && BB.game.match.players[0].alive, null, { timeout: 15000 });
}

async function startMatch(b) {
  const all = ['a', 'c', 'd', 'e'], t = await table(b, all, { size: { width: 1200, height: 800 } });
  await t.page.evaluate(() => { S.twice = true; });
  for (const n of all) await hook(t.g[n], 'join');
  for (const n of all) { await t.g[n].evaluate(() => BB.hud.help(false)); await hook(t.g[n], 'send'); }
  check(await until(async () => (await Promise.all(all.map(n => t.g[n].evaluate(() => !!(BB.game.match && BB.game.match.started && BB.game.match.players.every(p => p.alive)))))).every(Boolean), 40000), '4 players queue, the countdown runs, the match starts');
  for (const n of all) if (await t.g[n].evaluate(() => !!BB.game.host)) t.host = n;
  check(await t.g[t.host].evaluate(() => BB.game.host.fair.ok), 'one player hosts, all islands are equal');
  return { ...t, all };
}
async function finish({ page, errors }) {
  const [most, big] = await page.evaluate(() => [S.most, S.biggest]);
  check(most <= 20 && big <= 4096, 'most messages in one second: ' + most + ', biggest: ' + big + ' bytes');
  check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
}

// One real practice round with real clicks, keys and taps.
async function practice(b, touch) {
  const { page, g, errors } = await table(b, ['a'], { touch }), f = g.a, kind = touch ? 'phone' : 'desktop';
  const press = async sel => touch ? f.locator(sel).tap() : f.locator(sel).click();
  await shot(page, 'title-' + kind);
  await press('#go'); await shot(page, 'help-' + kind); await press('#helpClose');
  await until(() => f.evaluate(() => document.getElementById('toast').hidden)); await shot(page, 'lobby-' + kind);
  const s0 = await hook(f, 'state'); await sleep(400);
  if (!touch) check(await f.evaluate(() => Math.abs(BB.game.lobby.player.camPitch - .35) < .3), 'closing the help does not swing the camera around');
  check(s0 === await hook(f, 'state') && !/NaN/.test(s0), 'state() is steady without input: ' + s0);
  check(await f.evaluate(() => { const P = BB.game.lobby.player, x = P.box.x, z = P.box.z; P.update(-0.01, BB.game.input, 'hand', () => false); P.update(0, BB.game.input, 'hand', () => false); return Math.abs(P.box.x - x) < .01 && Math.abs(P.box.z - z) < .01; }), 'a frame with a time before the start does not break your position');
  if (!touch) { await page.keyboard.down('w'); await sleep(500); await page.keyboard.up('w'); check(s0 !== await hook(f, 'state'), 'walking changes it'); }
  else {
    const c = await page.context().newCDPSession(page), at = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await at('touchStart', 80, 600); await at('touchMove', 80, 560); await sleep(500); await at('touchEnd'); check(s0 !== await hook(f, 'state'), 'the thumb stick walks');
  }
  // Jumping: count the jump sounds while the key (or button) is held or tapped.
  await f.evaluate(() => { window.heard = []; const A = BB.audio, play = A.play; A.play = function (n, ...r) { heard.push(n); return play.call(this, n, ...r); }; });
  const jumpBtn = touch ? await f.locator('[data-act=jump]').boundingBox() : null, cdp = touch ? await page.context().newCDPSession(page) : null;
  const hold = async ms => {
    if (touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jumpBtn.x + 20, y: jumpBtn.y + 20 }] }); else await page.keyboard.down(' ');
    await sleep(ms);
    if (touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await page.keyboard.up(' ');
  };
  const jumps = async (ms, sound = 'jump') => { await f.evaluate(() => { heard.length = 0; }); await hold(ms); await sleep(1000); return f.evaluate(s => heard.filter(n => n === s).length, sound); };
  const tapped = await jumps(60), held = await jumps(2600);
  check(tapped === 1 && held >= 3, 'one tap jumps once, holding keeps jumping (' + held + ' jumps in 2.6 s), letting go stops it');
  await press('#practiceBtn');
  check(await until(async () => /^practice at/.test(await hook(f, 'state'))), 'practice starts');
  await until(() => f.evaluate(() => BB.game.match.started && document.getElementById('banner').hidden)); await sleep(400); await shot(page, 'practice-' + kind);
  if (touch) await press('[data-act=view]'); else await page.keyboard.press('v');
  await f.evaluate(() => { const B = BB.game.match.bits, u = B.update; window.flew = 0; B.update = function (dt) { u.call(this, dt); flew = Math.max(flew, this.mesh.visible ? this.mesh.count : 0); }; });
  for (let i = 0; i < 4; i++) {
    const want = await wood(f) + 1; await toTree(f); await sleep(250);
    if (touch) { const r = await f.locator('[data-act=mine]').boundingBox(); const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + 20, y: r.y + 20 }] }); await until(async () => await wood(f) >= want, 8000); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { const s = await page.viewportSize(); await page.mouse.move(s.width / 2, s.height / 2); await f.evaluate(() => { BB.game.match.player.camPitch = 0; }); await toTree(f); await page.mouse.down(); if (!i) { await sleep(350); await shot(page, 'mining'); } await until(async () => await wood(f) >= want, 8000); await page.mouse.up(); }
  }
  check(await wood(f) >= 4, 'holding ' + (touch ? 'Hit' : 'the mouse button') + ' breaks logs: ' + await wood(f) + ' wood');
  await sleep(1100); check(await f.evaluate(() => flew >= 10 && !BB.game.match.bits.list.length), 'small pieces fly off a broken block, and disappear again');
  // Ore powers still work with a held jump (the ore is only given on this screen).
  const give = (id, slot) => f.evaluate(([id, slot]) => { const m = BB.game.match; m.myInv()[id] = 1; m.slot = slot; const i = m.map.islands[0]; m.player.teleport(i.spawn[0], i.spawn[1], i.spawn[2], 0); }, [id, slot]);
  await give('ag', 5); await sleep(500);
  const wasted = await jumps(1500, 'power');
  await f.evaluate(() => { heard.length = 0; }); await hold(60); await sleep(120); await hold(60); await sleep(900);
  check(wasted === 0 && await f.evaluate(() => heard.filter(n => n === 'power').length === 1), 'silver: holding never uses the double jump, a second press does');
  await give('cr', 7); await sleep(500);
  const g1 = await jumps(3200, 'glide'), g2 = await f.evaluate(() => heard.filter(n => n === 'jump').length);
  check(g1 >= 1 && g2 >= 2, 'crystal: holding glides down, then jumps again');
  await f.evaluate(() => { const m = BB.game.match; m.myInv().ag = m.myInv().cr = 0; m.slot = 0; });
  check(await toShop(f), 'at the shop'); await sleep(300);
  await f.evaluate(() => { window.stray = 0; document.getElementById('shop').addEventListener('click', () => stray++, true); });
  if (touch) await press('[data-act=shop]'); else await page.keyboard.press('e');
  await f.locator('.item[data-id=cube]').waitFor(); await shot(page, 'shop-' + kind);
  await sleep(400); check(await f.evaluate(() => stray === 0), 'the tap that opens the shop does not also press something in it');
  await press('.item[data-id=cube]');
  check(await until(() => f.evaluate(() => BB.game.match.myInv().blocks.cube === 8)), 'the shop sells 8 cubes for 4 wood');
  await press('#shopClose');
  if (touch) await press('.slot[data-i="3"]'); else await page.keyboard.press('4');
  await f.evaluate(() => { const P = BB.game.match.player; P.camPitch = .8; }); await sleep(300);
  if (touch) await press('[data-act=place]'); else await page.keyboard.press('g');
  check(await until(() => f.evaluate(() => BB.game.match.myInv().blocks.cube === 7), 4000), 'placing a cube uses one');
  await f.evaluate(() => { BB.game.match.player.box.y = -60; });
  check(await until(() => f.evaluate(() => !BB.game.match.players[0].alive), 5000) && await until(() => f.evaluate(() => BB.game.match.players[0].alive && !BB.game.match.over), 9000), 'falling into the void: you come back, items kept (' + await f.evaluate(() => BB.game.match.myInv().blocks.cube) + ' cubes)');
  const small = await f.evaluate(() => [...document.querySelectorAll('#hud button')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || (() => { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e !== b && !b.contains(e); })(); }).map(b => b.id || b.dataset.act || b.dataset.i));
  check(!small.length, 'every button on screen can be reached ' + small);
  const audio = await f.evaluate(async () => { const A = BB.audio, an = A.ctx.createAnalyser(); A.bus.connect(an); A.play('win'); let top = 0; const d = new Float32Array(an.fftSize); for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 50)); an.getFloatTimeDomainData(d); top = Math.max(top, ...d.map(Math.abs)); } return [A.ctx.state, top]; });
  check(audio[0] === 'running' && audio[1] > 0.001, 'sound plays (loudest ' + audio[1].toFixed(3) + ')');
  if (touch) await press('#practiceBtn'); else await page.keyboard.press('p');
  check(await until(async () => (await hook(f, 'state')).startsWith('lobby')), 'back to the lobby');
  await sleep(1600); await press('#practiceBtn');
  check(await until(async () => /^practice at/.test(await hook(f, 'state'))), 'and practice again');
  check(!errors.length, 'no errors ' + [...new Set(errors)].slice(0, 5).join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--autoplay-policy=user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  try { await suites[process.argv[2]](browser); } catch (e) { check(false, 'stopped: ' + e.stack.split('\n').slice(0, 4).join(' ')); }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
