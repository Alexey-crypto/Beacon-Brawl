# Beacon Brawl: browser prototype

A playable prototype of **Beacon Brawl**, built from the game's design documents.

The handoff recommends Godot for the real game. You chose to build a **browser prototype first** so the design can be tried right away. It runs in any modern browser with Three.js. A Godot version can follow later and reuse the same rules and numbers.

## How to play it on your computer (local test)

The game needs a small local web server, because browsers block some features when a page is opened straight from a file.

1. Open **Terminal**.
2. Go to the game folder:

   ```bash
   cd "path/to/Beacon Brawl"
   ```

3. Start a web server (Ruby comes with your Mac):

   ```bash
   ruby -run -e httpd . -p 8000
   ```

4. Open **http://localhost:8000** in your browser.
5. A **Duels** match (1v1, the red portal) needs **2 real players**, a **Normal** match (the blue portal) needs **4**, and so does **Doubles** (2v2, the green portal). To test alone, open the page in **2 or 4 separate browser windows** (windows, not tabs, so none of them is paused in the background). Each window is one player. Every window joins the same local room.
6. Press **Ctrl+C** in Terminal to stop the server.

## How to play it online

Published version: https://claude.ai/artifact/CXramVJ2MWugQX23PV6nw8

It runs as a Claude artifact, and everyone who has the page open at the same moment is in the same lobby. To invite people, share the artifact from its page on claude.ai.

- People must be signed in and invited to the artifact. Public-link visitors cannot connect to the live room.
- At least one player in each match must be allowed to **send** messages (Contributor access or higher), because that player runs the match as its host. The game picks that player automatically.

## The IU Arena version

`arena/index.html` is a second build of the **same game** for [IU Arena](https://iuarena.org). It has everything inside the `arena/` folder and loads nothing from other sites. Do not edit the files in `arena/`: change the normal game, then build again.

```bash
python3 tools/arena/build.py
```

It is the same game: the same pictures, rules, rewards and modes. Only these things around it are different:

- **Names** are picked from a ready-made list ("New name" button), because children see each other's names.
- **Online play** goes through Arena's room (up to 8 players). If your connection drops for a moment, you come back into the match.
- **Progress** (trophies, wins and stats, visits, look, view, music) is saved in Arena under `progress.v1`. This version does not use the browser's own storage.
- **Outside IU Arena** (for example the `arena/` page on GitHub Pages) it is practice only, and it forgets everything when you close it. Play the normal page there: it keeps your saves.

Good to know: one player's browser still runs each match and checks every request, so a cheating host is possible. Trophies, wins and stats are each player's own claim. They are for fun and prove nothing: real protection needs match rules on a server, and Arena does not have those for this game yet.

The storyboard and the instructions for the game's video are in [IU-VIDEO.md](IU-VIDEO.md).

### Testing it

First time only:

```bash
python3 -m venv .venv && .venv/bin/pip install playwright && .venv/bin/playwright install --only-shell chromium
```

Every time (a few minutes; it opens at most 4 invisible browsers at once, `JOBS=2` before the command makes it 2):

```bash
.venv/bin/python tests/arena/run.py
```

To run only some checks, add their names, for example `parity demo`. The tests use a simulated Arena room, not the real one. The `parity` checks put the normal game and the Arena version next to each other in every menu and mode. The test browser cannot capture a mouse, so try that by hand: click the game, turn far to both sides, press Esc, click again.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | W A S D or arrows | Left thumb stick |
| Look | Click the game to capture the mouse, then move it (Esc frees it). If capture is blocked, just move the mouse; ← and → turn you further. The view never turns by itself | Drag on the right side |
| Jump (~1.25 blocks; hold to keep jumping) | Space | Jump |
| Sprint (40% faster, forward only) | Double-tap W and keep holding, or hold R | Sprint (tap to switch on/off) |
| Crouch (slower, won't walk off edges) | Hold Shift or C | Crouch (tap to switch on/off) |
| Swim up / dive | Hold Space / hold Shift in water | Jump / Crouch |
| Mine, hit players and Beacons | Hold left button | Hold Hit |
| Place a block | Right click (or G) | Place |
| Choose item | 1–9 or wheel | Tap the hotbar |
| Change block shape | Q | Shape |
| Shop (at your counter) | E | Shop |
| Throw a Gust orb | X | Throw |
| Drink Ember tea | T | Drink |
| Light bridge | B | Bridge |
| Copper speed burst | F | Power |
| Help | H | ? button |

**Ore powers** work while you hold the ore (slots 5–8) and own at least one:

- Copper: speed burst (F).
- Silver: double jump.
- Gold: your hits push harder.
- Crystal: hold Space to glide.

## What is in this build (1.0 scope)

- **3D lobby hub** (52 blocks wide) with:
  - a stone-brick plaza, a climbable center Beacon with a teal beam, and a parkour course ending at a gold trophy. Touch the trophy to claim it: it bursts into sparkles, your count is saved on this device, and it shows on your name tag (🏆) for everyone. Climb down and back up to claim another.
  - a second, harder parkour course (the Sky course): single colored pillars with gaps to jump across, climbing to a teal trophy. It counts toward the same trophy total.
  - a fountain, lamp posts that glow at night, and trees
  - a border wall around the edge (stone bricks, a glass rail and lantern posts) with an invisible barrier above it, so nobody falls off the lobby
  - five mode portals with labels and spinning mini islands. Duels (1v1), Normal and Doubles (2v2) are open; the others say they open later.
- **Music:** background music made by code while you play, in 5 original songs (Drift, Ember, Skyline, Glow, Crystal), each with its own key, chords and speed. About every 2 minutes it moves on to another song. It is calm in the lobby (soft chords, bass, bells, a light shaker), adds a soft kick drum and an arpeggio during a match, and a light snare and brighter sound when only two players are left (with two teams: when a Beacon breaks). It fades out when the game is hidden. Press M or the music-note button to turn it off or on; your choice is remembered.
- **Sounds:** everything has a sound, made by code: footsteps by surface (yours and other players' nearby), jumping, landing, bumping your head, sprinting, crouching, gliding, swimming, splashing, falling into the void; mining cracks and breaking by material (wood, stone, leaves, sand, glass and crystal, ore, placed blocks), hitting unbreakable blocks, placing, trees and ores growing back, light bridges appearing and fading; picking up wood and ore, buying, armor, the shop opening and closing, hotbar and block-shape changes; hits, healing, a heartbeat when you are low on health, knockouts, eliminations, respawning, Beacon hits, shields and breaking; teleports, the countdown, winning, losing, a cancelled match; the lobby queue, trophies and menus; and nature: birds by day, crickets at night, the campfire crackling, water and wind. Sounds far away are quieter.
- **Breaking blocks:** while you hold the mine button, dark cracks spread across the block from the middle out in 8 steps until it breaks. Small pieces in the block's own colors fly off.
- **Physics:** you need a short moment to speed up but stop at once when you let go (no sliding, also in the air), little steering in the air, a top falling speed, and a camera dip when you land hard. In water you float chest-deep, sink and swim slowly, and can climb out at an edge.
- **Sounds:** footsteps that differ on grass, sand, wood and stone, jumps, landings, splashes, swim strokes and dripping when you leave water.
- **Water:** its surface sits a little below the block top, rises and falls in waves, and its pattern flows. The lobby fountain is 4 blocks deep for swimming.
- **Night lighting:** lanterns and campfires light up the blocks around them in warm light, Lumite in teal light and glow crystals in violet light. The light spreads through open air and stops at walls, and is strongest at night. Player islands have lantern posts at the landing and along the path, crystals around the Beacon and on the outcrop, a lantern inside the trading tent, the campfire, and a lantern hanging over the dig site. Fireflies drift over every island at night, and over the lobby.
- **Graphics:** our own 16x16 pixel-art texture pack (a few hand-picked shades per material, painted by code), soft corner shadows where blocks meet (ambient occlusion), and two views: press V to switch between first person (see through your own eyes; your body faces where you look) and third person, which is remembered on your computer. The third-person camera never goes inside blocks: when a wall is behind you it rises over you. It never swings around you; only your mouse turns the view.
- **Practice alone** (P, or the button in the lobby): your own island without opponents, while you wait. Nothing in it counts for your stats.
- **Matchmaking:** step on the Duels, Normal or Doubles pad. Each mode has its own queue; stepping on another pad switches. When 2 (Duels) or 4 (Normal, Doubles) players are in, a 15 s countdown runs, then everyone teleports to their island. Extra players wait for the next match.
- **Strong blocks:** Copper, Silver and Crystal blocks take 0.7, 1.5 and 3 seconds to break with a pickaxe (twice as long by hand); a cube takes 0.3. `MINE_TIME` in `config.js` makes all blocks faster or slower. The host measures the time, so nobody can break them faster.
- **Beacon upgrades** cost Lumite, which only grows on the middle island: Beacon repair (+20 health, until the Beacons fade), healing light (you heal faster near your Beacon), alarm light (warns you when somebody comes near it) and growth light (trees and ores on your island grow back twice as fast). They work until your Beacon breaks. Small colored lights around a Beacon show which upgrades it has. Numbers: `UPGRADES` and `SHOP` in `config.js`.
- **Gust orb** is the ranged item: 2 Silver at the shop, and you can carry 4. It flies in an arc and bursts on the first block or player it meets. Everyone within 3 blocks (not you) is pushed away and loses 2 health (less with armor); a direct hit pushes hardest. Walls protect you, and blocks and Beacons are not harmed. Numbers: `GUST` in `config.js`.
- **Faster ores:** ores and Lumite grow back 1.5x as fast after 3 minutes, 2x after 6 and 3x after 8 (`ORE_SPEEDUP` in `config.js`). Not in practice.
- **Ember tea** is the healing item: 2 Copper at the shop, +8 health, and you can carry 3. Drinking takes 1.5 seconds; you walk slowly and cannot hit, mine or build meanwhile. A hit stops you, but you keep the tea. Numbers: `TEA` in `config.js`.
- **Knockout reward:** knocking somebody out gives you 2 Copper, also when you pushed them into the void (`KO_REWARD` in `config.js`).
- **Endgame:** every match ends. After 10 minutes all Beacons fade, equally fast (a warning comes 1 minute before). Two minutes later the map crumbles from the outside toward the middle island, 1 block every 4 seconds. The edge stops around the middle for 45 seconds, then the rest goes too. The last one standing wins; if several players are still standing when the very last ground goes, the most health wins, and equal health is a draw. A match lasts at most about 17 minutes. All times are in `ENDGAME` in `config.js`; practice has no endgame.
- **Teams (Doubles, 2v2):** the first two players in the queue are one team, the next two the other. Partners share one island, one shop and one Beacon, cannot hurt or push each other, and see each other's health. The match ends when both players of a team are out; a partner who is already out wins too. If the match goes to the very last ground, the health of both counts together.
- **Wins and stats:** the bars button in the lobby (or G) shows your matches and wins in every mode, wins in a row, knockouts and broken Beacons, and the wins of everybody in the lobby. They are saved in your browser (on IU Arena: in your progress). A match counts from the moment it starts, practice does not count. After every match a table shows what each player did.
- **Map:** 4 equal player islands (30 wide), or 2 that face each other in Duels and Doubles, around a middle island (24 wide), all at the same height.
- **Middle island (the Lumite Crater):** exactly the same from all 4 sides. A cobblestone path with two lantern gate posts faces each player island. In the center is a crater, two steps deep, with a Lumite spire, Lumite crystals and a floating teal crystal; grabbing Lumite puts you below anyone on the brick rim. Ruined walls on the diagonals give cover. Underneath: 8 gold, 8 Lumite, and the single bottom tip is Lumite.
  - Islands are solid, with a bowl-shaped underside that ends in one single block and bumpy edges.
  - Ores show in the rock underneath.
  - A new seed every match gives new islands each time.
  - A **fairness check** runs each match and reports equal resource counts in the match feed.
- **Player islands (the Crystal camp):** a stone-tiled path runs from a plank landing at the front (where you bridge to the middle) back to the Beacon, which stands on a tiled plaza with a glowing crystal at each corner. Beside the path: the cream-and-rust striped trading tent with the shop counter in front of it, a campfire with benches next to where you spawn, a small tent, the dig site (a pit two steps deep with the surface ores in its stone walls, the Crystal on its floor and a wooden crane with a lantern over it), a violet rock outcrop with big glowing crystals, and a grove of 7 trees (two with dusk-purple leaves). Each match the layout may be flipped left to right, and the outline, hills and ore spots are new; all 4 islands are always identical copies.
- **Mining by hand:**
  - Wood, Copper, Silver, Gold and Crystal come from player islands; Lumite only from the middle island.
  - Wood and ores grow back (60 s; Lumite 180 s), but only when no player stands in or touches the spot.
  - Terrain and player blocks never grow back.
- **Building:** cube, rounded cube, capsule, ramp and half block, snapped to the grid. You walk up half blocks and ramps without jumping.
- **Shop:** blocks, strong blocks, Gust orbs, Ember tea, sword, pickaxe, push tool, armor tiers (Copper 10, Silver 8, Gold 6, Crystal 4, Lumite 3), a Beacon shield and Beacon upgrades. All prices live in `js/config.js`.
- **Beacons:** health, shield bubble, flicker when damaged, and a sky beam that goes dark when broken. While your Beacon stands you respawn after 4 s. After it breaks, your next knockout eliminates you. The last player standing wins, and everyone returns to the lobby.
- **Light bridges:** 1 Crystal or Lumite makes a 14-block bridge of light that fades after 20 s.
- **Ore powers:** see the list under Controls.
- **10-minute day and night cycle** with sun, moon and stars above and below. It is the same in the lobby and in matches, and everyone sees the same time.
- **Items are never lost:** your inventory is kept when you respawn.
- **Players:** a blocky or round body, your own color, a glowing outline in your team color, and a name tag.
- **Server-authoritative:** one player's browser runs the match host, which decides mining, placing, hits, Beacon damage, purchases, knockouts, respawns and the winner. If the host leaves, the next player takes over automatically.
- **No bots anywhere.** Every player is a real person.

## How the code is organized

Everything is plain JavaScript in `js/`, loaded in order by `index.html`. Every file starts with a comment explaining what it does.

| File | What it does |
| --- | --- |
| `config.js` | **All the numbers**: timers, sizes, damage, prices, armor. Tweak the game here. |
| `util.js` | Small helpers: seeded random numbers, name checks, safe text. |
| `blocks.js` | Block registry (what each block id means) and the 16x16 pixel-art textures, painted by code. |
| `world.js` | The block world as data: chunks of 16x16x16, raycasting (what you aim at), collisions. |
| `worldview.js` | Turns block data into meshes, drawing only faces that touch air. |
| `islands.js` | Island generator: bowl shape, tents, shop, Beacon, dig site, crystals, trees, ores, the map layout and the fairness check. |
| `lobbymap.js` | Builds the lobby hub and its portals. |
| `stats.js` | Your wins, matches and other numbers: counting, saving and checking them. |
| `sky.js` | Day and night cycle. |
| `avatars.js` | Character models, name tags and Beacon visuals. |
| `input.js` | Keyboard, mouse and touch controls. |
| `player.js` | Your movement physics, jumping, sprinting, crouching, swimming, ore powers and the first- and third-person cameras. |
| `audio.js` | Small sound effects made with code. |
| `store.js` | What the browser remembers between visits (not in the Arena version). |
| `room.js` | A room of players: who is there, what they share, and messages. |
| `net.js` | The connections of the normal version: the online room, or browser windows on one computer. |
| `practice.js` | Practice alone. |
| `host.js` | The match server: checks every request and sends numbered events. |
| `match.js` | A match as one player sees it: applies host events and sends your requests. |
| `lobby.js` | Lobby walking, the queue and matchmaking. |
| `hud.js` | Health, hotbar, Beacon list, messages, shop and help screens. |
| `main.js` | Title screen, main loop, switching between the lobby and a match. |

### How multiplayer works

1. **Your moves** (position, held item) are shared about 15 times a second through *presence*: a small piece of shared state per player.
2. **Your requests** ("mine this block", "buy a sword") also go into your presence, numbered.
3. **The host** reads the requests, checks they are allowed (close enough, enough resources, not your own Beacon), and sends the results as numbered **events**.
4. **Every screen** applies the events in order. If a player misses one, they ask again and the host resends it.

## Decisions taken on open questions (easy to change)

| Open question | Choice in this build | Where to change |
| --- | --- | --- |
| Wood respawn time | 60 s | `WOOD_RESPAWN_S` in `config.js` |
| Can grass, dirt, stone and sand be broken? | Yes, and they never respawn | `TERRAIN_BREAKABLE` |
| Unique islands or copies? | New islands each match; the 4 player islands are turned copies of one generated island, so they are exactly fair | `buildMatchMap` in `islands.js` |
| Keep Items | Always on | `KEEP_ITEMS` |
| Lumite armor cost | 3 Lumite | `SHOP` in `config.js` |

## Not in this build

- **Later updates:** beam reveal, void events, island cores, crews, allies, slash commands, and the bigger team modes (Trios, Squads).
- **Godot and Android:** this is a browser prototype. It works in a phone's browser with touch controls, but there is no Android app yet.
- **Movement checks:** movement is calculated on each player's own computer and not yet checked by the host (hits, mining and everything else are). A cheat-proof version would check movement on the server.

## Files

- `index.html`: the page, HUD and styles
- `js/`: game code
- `arena/`: the built IU Arena version (made by `tools/arena/build.py`)
- `tools/arena/`: the Arena-only code, the build script, and the tools that record the video
- `IU-VIDEO.md`: the plan for the game's video
- `tests/arena/`: checks for the Arena version
