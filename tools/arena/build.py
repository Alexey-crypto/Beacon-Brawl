#!/usr/bin/env python3
"""Builds the IU Arena version of the game into arena/.

    python3 tools/arena/build.py

It starts from the normal index.html and js/ files, so there is only one game
to look after. Everything it needs is copied next to arena/index.html: no
outside links, no build tools, only Python (it comes with the Mac).
"""
import pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
TOOLS = ROOT / 'tools' / 'arena'
OUT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'arena'
LEAVE_OUT = {
    'js/wordfilter.js',     # names are ready-made in this version
    'js/store.js',          # browser storage: Arena keeps the progress
    'js/net.js',            # connections of the normal version: Arena has its own rooms
}

page = (ROOT / 'index.html').read_text('utf-8')

def once(pattern, text, new, flags=re.S):
    result, n = re.subn(pattern, lambda m: new, text, flags=flags)
    if n != 1:
        sys.exit(f'build: expected one match for {pattern!r}, found {n}')
    return result

# ---- styles: the page's own styles, the fonts and the Arena extras ----
css = re.search(r'<style>\n(.*?)</style>', page, re.S).group(1)
fonts = '/* Red Hat Display and Red Hat Text, SIL Open Font License 1.1 (see LICENSES.txt) */\n' + ''.join(
    f'@font-face{{font-family:"{name}";font-weight:{weights};font-display:swap;src:url("{file}") format("woff2")}}\n'
    for name, weights, file in [('Red Hat Display', '300 900', 'red-hat-display.woff2'), ('Red Hat Text', '300 700', 'red-hat-text.woff2')])
css = fonts + css + (TOOLS / 'arena.css').read_text('utf-8')

# ---- scripts: the ones in index.html, in the same order, then joined ----
code = []
tail = page[page.index('<script src="https://'):]
for src, inline in re.findall(r'<script(?: src="([^"]+)")?>(.*?)</script>', tail, re.S):
    if src.startswith('https://') or src in LEAVE_OUT:
        continue
    if src == 'js/main.js':
        code.append((TOOLS / 'arena.js').read_text('utf-8'))
        code.append((TOOLS / 'demo.js').read_text('utf-8'))   # the recording mode, asleep in a normal game
    code.append((ROOT / src).read_text('utf-8') if src else inline.strip() + '\n')
game = '\n'.join(code)

# ---- the 3D library, without the parts that load files from outside ----
# The game paints every picture itself, so it never uses the library's three
# loaders. Their code is taken out completely; asking for one would be an error.
def without_loader(text, marker):
    """Empty the load(...){...} function around the marker."""
    if text.count(marker) != 1:
        sys.exit(f'build: three.min.js changed, {marker!r} not found once')
    start = text.rindex('load(t,e,n,i){', 0, text.index(marker)) + len('load(t,e,n,i){')
    depth, end = 1, start
    while depth:
        depth += {'{': 1, '}': -1}.get(text[end], 0)
        end += 1
    if marker not in text[start:end]:
        sys.exit(f'build: three.min.js changed, {marker!r} is not where it was')
    return text[:start] + 'throw Error("this build loads nothing from outside")' + text[end - 1:]

three = (TOOLS / 'vendor' / 'three.min.js').read_text('utf-8')
for marker in ['new XMLHttpRequest', 'a.src=t', 'fetch(t,a)']:
    three = without_loader(three, marker)
notice = ',"undefined"==typeof fetch&&console.warn("THREE.ImageBitmapLoader: fetch() not supported.")'
if three.count(notice) != 1:
    sys.exit('build: three.min.js changed, the loader notice was not found once')
three = three.replace(notice, '')

# ---- the page ----
page = once(r'<link rel="stylesheet" href="https://[^>]*>\n<style>.*?</style>', page, '<link rel="stylesheet" href="style.css">')
page = page[:page.index('<!-- The 3D library')] + '<script src="three.min.js"></script>\n<script src="game.js"></script>\n</body>\n</html>\n'

OUT.mkdir(parents=True, exist_ok=True)
for name, text in {'index.html': page, 'style.css': css, 'game.js': game, 'three.min.js': three}.items():
    (OUT / name).write_text(text, 'utf-8')
for name in ['red-hat-display.woff2', 'red-hat-text.woff2', 'LICENSES.txt']:
    shutil.copyfile(TOOLS / 'vendor' / name, OUT / name)
print('built', OUT, sum(f.stat().st_size for f in OUT.iterdir() if f.is_file()) // 1024, 'KB')
