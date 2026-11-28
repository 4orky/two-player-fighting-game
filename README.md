# Ember Fists: Lantern Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/4orky/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/4orky/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game for the [make.fun best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Kiko the Ember Fox faces Moss the Stone Toad under paper lanterns: best of three rounds, 60 seconds on the clock, first to two round wins takes the lantern.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No build step, no network requests — every script and sound is a file under `game/` or synthesised in code.

- **Pick a mode** — press `1` (or click) for two players on one keyboard, `2` for a match against the CPU.
- **P1 — Kiko** (fast, lighter hits): `A`/`D` move, `W` jump, hold `S` to crouch and block, `F` punch, `G` kick, `S`+`G` sweep, `H` Ember Bolt (costs 50 meter).
- **P2 — Moss** (slow, heavier hits): `←`/`→` move, `↑` jump, hold `↓` to crouch and block, `,` punch, `.` kick, `↓`+`.` sweep, `/` Spore Burst (costs 50 meter).
- **The rules** — punches are quick and short, kicks reach further and hit harder, sweeps knock down a standing guard, and specials fly the full width of the ring. Blocking eats only chip damage. Meter builds as you deal and take hits. A round ends on a K.O. or the timer — higher health takes a timed round. `P` pauses, `M` mutes.

## Layout

- `game/` — the playable game as static files (`index.html` plus `src/`: `config.js` tuning and fighter definitions, `fighters.js` the fight simulation and rounds, `ai.js` the CPU opponent, `input.js` two-player keyboard input, `render.js` the lantern arena and vector fighters, `audio.js` synthesised sounds, `shots.js` staged screenshot scenes, `main.js` boot and loop)
- `screenshots/` — 4 real renders of the game's own code: the title screen, a mid-fight exchange with both health bars, both specials colliding mid-air, and the K.O. finish
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library
- `serve.ts` — a tiny static server for local play-testing
- `shots.json` — the four screenshot scenes and their URLs
- `vendor/makefun-game.ts` — the kit's library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=farrisblake-55155&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
