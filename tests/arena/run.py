#!/usr/bin/env python3
"""Runs the IU Arena checks on the built game in arena/.

First time only:
    python3 -m venv .venv && .venv/bin/pip install playwright
    .venv/bin/playwright install --only-shell chromium
Every time:
    .venv/bin/python tests/arena/run.py            (all checks)
    .venv/bin/python tests/arena/run.py match4     (one check)

It uses its own clean copy of Chromium, not your Chrome. "original", "controls", "leavers" and "duel" also need the internet (they open the normal version).
"""
import base64, concurrent.futures, functools, http.server, json, os, pathlib, re, subprocess, sys, tempfile, threading
import playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
ARENA = ROOT / 'arena'
SUITES = ['launch', 'saves', 'play', 'touch', 'online2', 'match4', 'takeover', 'original', 'controls', 'leavers', 'duel', 'duel2', 'still', 'offline', 'endgame', 'endgame2', 'upgrades', 'healing', 'gust', 'doubles', 'doubles2', 'stats', 'look', 'parity', 'parity2', 'parity3', 'parity4', 'demo']
problems = []

def check(ok, text):
    print(('  ok    ' if ok else '  FAIL  ') + text)
    if not ok: problems.append(text)

def inline():
    """One HTML text with every file inside it, like Arena makes."""
    page = (ARENA / 'index.html').read_text('utf-8')
    def css(m):
        text = (ARENA / m.group(1)).read_text('utf-8')
        return '<style>' + re.sub(r'url\("([^"]+\.woff2)"\)', lambda f: 'url("data:font/woff2;base64,' + base64.b64encode((ARENA / f.group(1)).read_bytes()).decode() + '")', text) + '</style>'
    page = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, page)
    return re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>' + (ARENA / m.group(1)).read_text('utf-8') + '</script>', page)

def static():
    print('static')
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([sys.executable, str(ROOT / 'tools/arena/build.py'), tmp], check=True, stdout=subprocess.DEVNULL)
        fresh = {f.name: f.read_bytes() for f in pathlib.Path(tmp).iterdir()}
    files = {f.relative_to(ARENA).as_posix(): f.read_bytes() for f in ARENA.rglob('*') if f.is_file() and f.name != '.DS_Store'}
    check(files == fresh, 'arena/ is up to date with the game files')
    check(all(re.fullmatch(r'[a-zA-Z0-9._/-]+', n) for n in files), 'simple file names')
    html = inline(); total = sum(map(len, files.values()))
    check(len(files) <= 96 and total <= 16 << 20 and len(html.encode()) <= 16 << 20, f'{len(files)} files, {total >> 10} KB, {len(html.encode()) >> 10} KB as one page')
    refs = re.findall(r'(?:src|href)="([^"#]+)"', files['index.html'].decode()) + re.findall(r'url\("([^"]+)"\)', files['style.css'].decode())
    check(refs and all(r in files for r in refs), 'every linked file exists with the exact name: ' + ', '.join(refs))
    for name in ['index.html', 'style.css', 'game.js', 'three.min.js']:
        text = files[name].decode('utf-8')
        bad = [w for w in ['fetch', 'XMLHttpRequest', 'sessionStorage', 'localStorage', 'indexedDB', 'postMessage', 'BroadcastChannel', 'window.claude', 'window.parent', 'window.top', 'window.open', 'src="${', 'eval(', 'new Function', 'WebSocket', 'new Worker', '<iframe', '<form', 'import(', 'sendBeacon', 'RTCPeer', 'rel="manifest"', 'rel="icon"', 'preconnect', '@import'] if w in text]
        bad += re.findall(r'\blocation\s*[.=\[]|\.src\s*=(?!=)', text)
        if name != 'three.min.js': bad += re.findall(r'https?://[^\s"\')]+', text)
        check(not bad, f'{name}: nothing from outside, no forbidden features {bad or ""}')
    node = pathlib.Path(playwright.__file__).parent / 'driver' / 'node'
    broken = subprocess.run([str(node), '--check', str(ARENA / 'game.js')], capture_output=True, text=True).stderr
    check(not broken, 'the game code has no typing mistakes ' + broken[:200])
    if broken: sys.exit(1)      # nothing else can work
    code = files['game.js'].decode().lower()
    words = re.findall(r"'([a-z]+)'", (ROOT / 'js/wordfilter.js').read_text())
    check(len(words) > 5 and not any(re.search(r'\b' + w, code) for w in words), 'no blocked words in the game code')
    return html

def main():
    want = sys.argv[1:] or ['static'] + SUITES
    html = static()
    driver = pathlib.Path(playwright.__file__).parent / 'driver'
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.func.log_message = lambda *a: None
    http.server.ThreadingHTTPServer.request_queue_size = 128      # several browsers load many files at once
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with tempfile.TemporaryDirectory() as tmp:
        (pathlib.Path(tmp) / 'game.html').write_text(html, 'utf-8')
        env = {**os.environ, 'PW': str(driver / 'package'), 'GAME': tmp + '/game.html', 'SITE': f'http://127.0.0.1:{server.server_port}/', 'SHOTS': os.environ.get('SHOTS', '')}
        todo = [s for s in SUITES if s in want]
        def run(name):
            job = subprocess.Popen([str(driver / 'node'), str(pathlib.Path(__file__).with_name('suites.js')), name], env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            try: out, _ = job.communicate(timeout=150)
            except subprocess.TimeoutExpired: job.kill(); out, _ = job.communicate(); out += '  FAIL  time limit\n'
            return out, job.returncode
        # At most 4 browsers at a time (JOBS=2 for a slow or busy computer). The longest checks start first.
        order = sorted(todo, key=lambda n: n not in ('demo', 'parity', 'parity4', 'parity3', 'parity2', 'look', 'upgrades', 'healing', 'gust', 'doubles', 'doubles2', 'stats', 'endgame2', 'endgame', 'leavers', 'match4', 'duel', 'duel2', 'takeover', 'original'))
        with concurrent.futures.ThreadPoolExecutor(int(os.environ.get('JOBS', 4))) as pool:
            jobs = {name: pool.submit(run, name) for name in order}
            for name in todo:
                out, code = jobs[name].result()
                print(name + '\n' + out.rstrip(), flush=True)
                if code: problems.append(name)
    print('\nALL CHECKS PASSED' if not problems else '\nFAILED: ' + '; '.join(problems))
    sys.exit(bool(problems))

main()
