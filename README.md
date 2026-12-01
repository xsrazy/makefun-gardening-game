# Petal & Spade — a four-season garden game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/xsrazy/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/xsrazy/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Plant. Water. Harvest. Four seasons, one little plot.

**Petal & Spade** is an original 2D gardening game written for make.fun's "Make the best gardening game" bounty. You are the gardener of twenty soil plots across a year of four seasons: pick a seed, plant it, keep it watered with your can, pull the weeds, and harvest when it shines gold. Sell the harvest to earn coins — reach **600 coins before Day 28** ends the year.

## The garden

- **6 crops, 5 growth stages each** — Lettuce, Carrot, Strawberry, Tomato, Pumpkin and Winter Kale, each drawn stage by stage from seed dots to ripe fruit. Crops only grow on watered days, and only in the seasons they love: out-of-season crops grow half speed, and in winter only kale grows at all.
- **4 seasons, 7 days each** — a season calendar with day dots tracks the year; the grass, sky and light repaint themselves every season.
- **Weather** — sunny days, cloudy days, and rain that waters every plot for free.
- **Weeds** — they sprout on empty plots overnight; pull them out with the trowel.
- **Seed + harvest inventory** — six seed packets with counts and prices, and a harvest basket with a sell-all button.
- **The gardener** — a straw-hat gardener who walks to the plot you click, watering can in hand (tilted, droplets and all, while watering).
- **Sound, no files** — plant blips, water noise, harvest chimes and coin dings, all synthesized with WebAudio. `M` mutes.
- **A real game, not a toy** — coins, a 600-coin goal, a year-end summary, and a best-earnings record kept between visits.

## How to play

| Key / click | Does |
| --- | --- |
| `1`–`6` or click a seed packet | Select a seed |
| Click a plot (Harvest Hand) | Plant the selected seed, or harvest a ripe crop |
| `C` then click a plot | Water it with the can |
| `H` / `T` | Harvest Hand / Trowel (pull weeds) |
| `B` | Buy one more of the selected seed |
| `S` or Sell all | Sell everything in the basket |
| `N` | Skip to the next day |
| `P` / `M` | Pause / mute |
| `Enter` / click | Start, or play again |
| Arrow keys / `W` `A` `D` | Walk the gardener around |

A day lasts 12 seconds. Crops grow when the day ends, but only if they were watered (or rained on) that day.

## Run it

No build step, no network request: every file the game loads lives under `game/`.

```sh
# serve the game however you like, e.g. from the kit:
node serve.ts        # then open http://localhost:8080
# or
python3 -m http.server --directory game
```

`main.ts` (Node 22+) hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

The four images in `screenshots/` are real renders of this game's own code, taken in headless Chromium from the staged scenes behind `?shot=start|play|water|end` (see `game/src/shots.js`): the title over a young spring garden, a busy summer garden at Day 10, the gardener mid-watering with the can in hand, and the year-end summary after a full tended year.

## Files

```
main.ts            hands the entry in (copies game/ + screenshots/, writes dossier.json)
vendor/
  makefun-game.ts  make.fun's dossier library, copied from the kit unchanged
game/
  index.html       the page (canvas + status line, no external requests)
  src/
    config.js      tuning, crops, seasons, layout
    random.js      seeded random (mulberry32)
    world.js       plots, growth, water, weeds, weather, seasons, coins
    input.js       mouse + keyboard
    render.js      every pixel: garden, gardener, panels, calendar, screens
    sound.js       WebAudio synth, no audio files
    shots.js       the four staged screenshot scenes
    main.js        boot, fixed-step loop, screens
screenshots/      1-start.jpg, 2-play.jpg, 3-water.jpg, 4-end.jpg
LICENSE            MIT
```

## Credits

An original game: its own idea, art, sounds and names, built for the make.fun bounty "Make the best gardening game". No assets are borrowed from any commercial game.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vt8phga2&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
