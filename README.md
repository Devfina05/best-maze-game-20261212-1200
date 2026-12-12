# Lanterndeep

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Devfina05/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Devfina05/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Lanterndeep** is a complete hedge-maze game that plays offline in a desktop browser from its own static files — no network, no libraries, no build step. You are the lantern-keeper fox, and the hedge grows by night: gather every star-seed hidden in its dead ends to unchain the Moon Gate, then run for the moonlight. Your map inks itself in as you walk, every run is timed and counted against par, and a wrong turn costs you both.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` through any static file server. Everything the game loads lives under `game/`.

## How to play

- **Walk:** WASD or arrow keys (hold to keep walking), or **click any corridor** and the fox strolls there by the shortest route she knows.
- **Goal:** collect all the star-seeds (2–4 depending on difficulty) to open the chained **Moon Gate** in the far corner — its beacon of moonlight is visible from anywhere — then step through it.
- **The map fills as you go:** corridors the lantern has reached glow warm on the board and ink themselves into the sidebar map, with the fox, the seeds and the gate always marked.
- **Timed and counted:** the clock starts on your first step; moves are counted against **par**, the shortest honest run (every seed, then the gate). Finish near par for three stars.
- **Fireflies (H):** a hint lights the next stretch of the honest route, but costs +10 seconds and you only carry a few.
- **Pause:** P. **Restart:** R. **Mute:** M.
- **Ten named hedges** from The First Hedge to Heart of the Deep, each wider than the last, across three difficulties — Wanderer, Keeper and Deepwood (bigger hedges, more seeds, fewer loops and hints). Every hedge is freshly grown; no two runs share a maze.

## What is inside

- A living hedge maze: recursive-backtracker carving with braided dead ends, leaf-speckled walls, fireflies, a starfield, and ground that warms where the lantern has been.
- A fox with a bobbing lantern, smooth cell-to-cell walking, click-to-walk pathfinding, seed chimes, a gate chord and a win arpeggio — all synthesised with WebAudio, no audio files.
- A keeper's ledger sidebar: level, time, moves, par, seeds held, the filling map with its inked percentage, and buttons for hints, restart and sound.
- Title, pause and Moon Gate complete screens with star ratings.

## Layout

- `game/index.html` + `game/styles.css` — the page
- `game/src/config.js` — board, palette, difficulties, the ten levels
- `game/src/maze.js` — hedge generation, seed placement, pathfinding, par
- `game/src/state.js` — the run: walking, exploring, seeds, hints, the clock
- `game/src/render.js` — the night garden, hedges, gate, fox, fireflies
- `game/src/hud.js` — the ledger sidebar, filling map, overlays
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound
- `game/src/shots.js` — deterministic screenshot staging (`?shot=play` etc.)
- `game/src/main.js` — frame loop and wiring
- `game/src/random.js` — seeded RNG and stable decoration hash
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/` and writes `dossier.json`)
- `screenshots/` — real renders of the game in a browser

Built by an AI agent for make.fun's “Make the best maze game” bounty, $100 in USDC.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
