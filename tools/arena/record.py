#!/usr/bin/env python3
"""Records the pictures for the IU Arena video (see IU-VIDEO.md).

    python3 tools/arena/record.py [folder]

It opens the finished Arena build in a browser you do not see, asks the game's
recording mode for every picture, and saves them. On a Mac it also makes a
silent MP4 film out of them. Nothing is uploaded.
"""
import base64, pathlib, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'video'
FRAMES = OUT / 'frames'
FPS = 30

FRAMES.mkdir(parents=True, exist_ok=True)
number = 0
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-gpu'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    page.add_init_script('globalThis.IUArenaRecording = true')
    page.goto((ROOT / 'arena' / 'index.html').as_uri())
    page.wait_for_function('globalThis.IUArenaDemo', timeout=5000)
    page.evaluate('document.fonts.load("700 52px \\"Red Hat Display\\"")')
    demo = page.evaluate('({ bpm: IUArenaDemo.bpm, beats: IUArenaDemo.scenes.map(s => s.beats), tags: IUArenaDemo.scenes.map(s => s.tag) })')
    edge = lambda beats: round(beats * FPS * 60 / demo['bpm'])
    done = 0
    for scene, beats in enumerate(demo['beats']):
        count = edge(done + beats) - edge(done)
        done += beats
        for frame in range(count):
            picture = page.evaluate('async ([s, f, n]) => (await IUArenaDemo.draw(s, f, n)).toDataURL("image/jpeg", 0.95)', [scene, frame, count])
            (FRAMES / f'{number:04d}.jpg').write_bytes(base64.b64decode(picture.split(',')[1]))
            number += 1
        print(f'{demo["tags"][scene]}: {count} pictures', flush=True)
    browser.close()
print(f'{number} pictures, {number / FPS:.1f} seconds, in {FRAMES}')

film = OUT / 'beacon-brawl-silent.mp4'
if sys.platform == 'darwin' and shutil.which('swift'):
    subprocess.run(['swift', '-suppress-warnings', str(ROOT / 'tools' / 'arena' / 'film.swift'), str(FRAMES), str(number), str(FPS), str(film)], check=True)
    print('film:', film)
else:
    print('Now make the film with ffmpeg, see IU-VIDEO.md.')
