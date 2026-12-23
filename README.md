# drift-bank-gp-cup

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Baozhahuangjinlian/drift-bank-gp-cup/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Baozhahuangjinlian/drift-bank-gp-cup/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**DRIFT BANK GP** — slide sideways to bank boost: **every metre of drift pays +1 km/h when you straighten**, bank cap +18 km/h. Hold a brave, long slide through a named corner and the bank meter fills; release, straighten, and the whole bank is spent at once as boost speed. Drift is not style here, it is currency.

## The cup

- **12 tracks** — Sunset Bank Circuit to the Golden Vault Final, each with its own theme, scenery and racing line
- **8 drivers** — Mira the grip queen, Pip the tiny bank-maximiser, Boulder, Vex, Old Tom… each with a top-speed / grip / bank-rate trade-off, and AI rivals who drift-bank exactly like you
- **6 items** — Turbo Pepper, Bubble Shield, Banana Peel, Homing Acorn, Star Sprinkles, Coin Magnet (leaders draw defence, trailers draw comebacks)
- **12-round cup** — points 15-12-10-8-6-4-2-1, standings carried across every round
- **36 named corners** — Amber Hairpin, The Big Bank, Insert-Coin Curve… signed on track
- **12 dirt shortcuts** — one chord per track that cuts a bend at reduced drag
- **3 laps** a race, item-box rows, a starting grid, a finish you can cross first

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then http://localhost:8080). No network, no build step.

- **Drive:** WASD / arrow keys
- **Drift:** hold SHIFT (or Space) + steer — watch the DRIFT BANK meter fill, release to spend it
- **Item:** E · **Pause:** P · **Restart:** R · **Mute:** M

Sound is a tiny WebAudio synth (engine, drift, bank chime) — no audio files. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. MIT licensed.
