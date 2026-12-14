# First Ice — Blue-Hour Ice Fishing

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zetinhere/best-fishing-game-20261213-1200-v4/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zetinhere/best-fishing-game-20261213-1200-v4/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original ice-fishing game for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200),
played in a desktop browser from static files — no network, no build step.

Blue hour on a frozen lake. Read the ice sign — white cracks, bubbles frozen
mid-rise, reed stems, black ice — and pick where to drill. Lower a glowing jig
into the dark water, watch the flasher mark rise, and match the cadence the
fish's mood wants: a slow **pulse**, quick **flutter** trembles, or a patient
**deadstick**. Set the hook on the rod-tip dip, then fight the fish up through
the hole: reel while it's calm, ease off on the surge, and keep it centred so
the line doesn't saw through on the ice lip. Cold hands end the evening, so
duck into the hut to warm up, sell the creel at the market, and buy gear —
a power auger opens the Deep Basin where the King Under the Ice sleeps.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

- `1–5` / click — pick a drill spot · hold `SPACE` — drill
- `W`/`S` (or wheel) — jig depth · tap `SPACE` — jig cadence
- `SPACE` on the dip — set the hook · hold `SPACE` — reel · `A`/`D` — centre it
- `B` hut market · `T` warm up · `F` lake dex · `H` help · `M` mute
- `?seed=7` replays the same lake; `?shot=cover|jig|spot|market` stages scenes

## Layout

- `game/` — the game: `index.html` plus ES modules in `game/src/`
  (`sim.js` pure logic, `lake-data.js` spots/species/gear, `art.js` all
  code-drawn art, `panels.js` HUD/market/dex/help, `audio.js` synthesized
  sound, `main.js` input and loop, `rng.js` seeded random)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the kit's `vendor/makefun-game.ts`
- `tests/logic.test.mjs` — headless logic tests (`node tests/logic.test.mjs`)
- `screenshots/` — real headless-Chromium renders of the game

MIT licensed. All art, names, species and sounds are original and drawn /
synthesized in code.
