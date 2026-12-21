# Beacon Brawl: the IU Arena video

This file is the plan for the trailer: 28 seconds, 16:9, 1280×720, 30 pictures a second.
Every shot is played by the real game (real map, real rules, real movement), not drawn for the video.

## Storyboard

The beat is 120 BPM, so 2 beats are 1 second. The shots change on the beat.

| # | Seconds | Shot | Visible goal | What the player does | What happens | Camera | Musical accent |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0–2 | `gust-hook` | Stop the Green player on the bridge | Throws a Gust orb | Green flies off the bridge into the void | Still, from the side, both players in view | Big hit when the orb bursts (0.5 s) |
| 2 | 2–6 | `mine-copper` | Collect copper and wood | Two partners mine with pickaxes | The blocks crack and break into pieces | Still, a little above, both partners in view | Light clicks on every broken block |
| 3 | 6–10 | `light-bridge` | Get across the void | Spends a crystal on a light bridge | The bridge appears and both partners run across | Still and wide, the whole gap in view | A rising sound when the bridge appears (6.5 s) |
| 4 | 10–14 | `sword-clash` | Hold the unfinished bridge | Swords, then a push tool | Green shoves the Blue player off the end | Still, side view of the bridge | Sword hits on the beat, deep hit on the push (13 s) |
| 5 | 14–18 | `beacon-respawn` | Come back | The Beacon is lit, so the player returns | Both partners run out again | Still, Beacon beam and spawn point in view | Quiet, then a warm chord when the player is back (15.5 s) |
| 6 | 18–22 | `duo-beacon` | Break the Green Beacon | One partner blows the guard away, the other breaks the Beacon | The green beam goes out | Still, both partners and the Beacon in view | Everything stops for a moment when the beam goes out |
| 7 | 22–26 | `last-stand` | Beat the last Green player before the ground is gone | Both partners fight together | The last Green player is pushed off the edge | Still, the empty sky where the world was | The loudest part, big hit on the push (25 s) |
| 8 | 26–28 | `team-win` | Win as a team | Both partners jump for joy | Blue is the last team standing | Still, both faces in view | One clear last chord |

The four parts of the story: **the hook and the start** (shots 1–2), **danger** (3–4), **the turn** (5–6), **the big finish** (7–8).

## Record the pictures on your computer

You need Python and Playwright (a free browser tool). Install it once:

```bash
python3 -m pip install playwright
```

```bash
python3 -m playwright install chromium
```

Then, in the project folder:

```bash
python3 tools/arena/record.py
```

This makes the folder `video/` with 840 pictures and, on a Mac, `video/beacon-brawl-silent.mp4` (H.264, no sound yet). The `video/` folder is not uploaded to GitHub. The recording always looks the same, saves nothing and connects to nobody.

On Windows or Linux, make the film from the pictures with the free program ffmpeg:

```bash
ffmpeg -framerate 30 -i video/frames/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 video/beacon-brawl-silent.mp4
```

## Edit the film

1. Open the silent film in a free editor, for example iMovie or CapCut.
2. Add the music. Put its first beat exactly on second 0. Then the cuts and hits are already on the beat.
3. Add the game's own sounds if you like (record them while you play): the orb, the swords, the breaking Beacon. Turn the music down a little there.
4. Leave every shot as long as it is. No extra zooms, no flashing.
5. Export: MP4, H.264, 1280×720 or larger, 30 pictures a second, stereo AAC sound, 25–30 seconds, at most 40 MB.

### Editing prompt to copy

```text
Edit a 28-second 16:9 game trailer at 1280x720, 30 fps, from my recorded film of the game Beacon Brawl. Use only these recorded pictures. Do not create new ones and do not add features the game does not have.
The film is cut to 120 BPM. Keep the eight shots in this order and at this length:
0-2 s: side view of a narrow bridge, a Gust orb blows a Green player into the void.
2-6 s: two Blue partners mine copper and wood, seen from a little above.
6-10 s: wide view of the gap, a light bridge appears and both partners run across.
10-14 s: side view of an unfinished bridge, a sword fight, Green shoves the Blue player off the end.
14-18 s: the Blue Beacon with its beam, the player comes back and both run out.
18-22 s: one partner blows the guard away, the other breaks the Green Beacon, the beam goes out.
22-26 s: the last fight on the crumbling middle island, both partners push the last Green player off the edge.
26-28 s: both partners jump for joy.
Hard cuts only, exactly on the beat. No zooms, shakes, flashes or transitions. Every result stays visible until the cut.
Put a short sound on each action: orb, block, bridge, sword, Beacon, win. Turn the music down by a third under these sounds.
Optional text, large and short, at the bottom: "Protect your Beacon" at 14 s, "Break theirs" at 18 s, "Beacon Brawl" at 26 s.
Export MP4, H.264, stereo AAC, under 40 MB.
```

### Music prompt to copy

```text
Original instrumental music for a colorful block game trailer, exactly 28 seconds, 120 BPM, 4/4, C minor turning to C major at the end. No voices, no samples and no melodies from existing songs or games.
Instruments: bright synth bells, warm round bass, light electronic drums, soft strings, a few deep hits.
0-2 s: start at once with one big hit and a fast bell run. No quiet intro.
2-6 s: playful, plucked bells and light drums.
6-10 s: rising, strings join, a sweep upwards at 6.5 s.
10-14 s: tense, stronger drums, a deep hit at 13 s.
14-18 s: drums drop out, warm chords, hopeful from 15.5 s.
18-22 s: drums come back, building up, everything stops for half a second when the Beacon breaks.
22-26 s: the full band, the loudest part, a big hit at 25 s.
26-28 s: one clear bright final chord that rings out.
Do not repeat the same short loop. Leave room for sound effects.
```

Check that you may use the music, and keep its license.

## Other videos: on camera or faceless

You can also record your own videos: tips, how the game was made, or a walkthrough, up to 3 minutes.

- **Faceless:** show only the game and explain it with written captions. No face, no voice, no personal details.
- **On camera:** if you show your face or speak, IU asks for permission through a parent's account after the review. The parent can allow just this one video, or your videos in IU Arena for 12 months.
- No other people in the video. No chats, addresses, school names, phone numbers or contacts.
- Never let a computer copy a child's face or voice.

Nothing here is uploaded or bought by itself: you make the film, look at it with an adult, and send it in yourself.

## For programmers

The recording mode is `tools/arena/demo.js`. It starts only if `globalThis.IUArenaRecording === true` before the page loads, and then offers `globalThis.IUArenaDemo` (`bpm`, `music`, `scenes`, `draw(sceneIndex, frameIndex, frameCount)`). In a normal game it does nothing.
