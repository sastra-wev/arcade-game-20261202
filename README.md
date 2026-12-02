# STARMAW

[![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/sastra-wev/arcade-game-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/sastra-wev/arcade-game-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Eat the light · pulse the dark.** STARMAW is an original one-screen arcade
game for a desktop browser. You are the Maw, a hungry little star-core adrift
in the dark. Gold motes of light drift past — eat them to build a chain
multiplier. Red wraiths hunt you in waves, faster every wave. Your only weapon
is the **pulse**: a shockwave ring that reaps every wraith it crosses. One
pulse that catches a crowd pays a combo, so the richest play is the bravest —
let the dark close in, then spend the pulse.

- **Move:** WASD or arrow keys, or hold the mouse and the Maw follows
- **Pulse:** Space or click (watch the charge arc around the Maw)
- **Lives:** 3, with a bonus life at 1,500 · 4,000 · 8,000 points
- Score across the top, lives in the corner, wave number opposite — and a
  game over that shows the final score, as an arcade game should

## Play it

The game is plain static files under `game/` — no build step, no network.
Serve the folder and open it in a desktop browser:

```sh
node serve.ts        # then open http://localhost:8080
```

Node.js 22.18 or later runs the TypeScript files as they are.

## How it is put together

| File | Job |
| --- | --- |
| `game/index.html` | The page shell: one canvas, one hidden status line |
| `game/src/config.js` | Every tuning number and the palette |
| `game/src/world.js` | The whole simulation: motes, wraiths, waves, pulses, scoring |
| `game/src/render.js` | Every pixel: starfield, entities, HUD, title and game-over screens |
| `game/src/input.js` | Keyboard and pointer state, read fresh each frame |
| `game/src/audio.js` | Synthesized WebAudio effects — no audio files |
| `game/src/random.js` | The seeded RNG that makes screenshot scenes reproducible |
| `game/src/shots.js` | The deterministic `?shot=` scenes behind the screenshots |
| `game/src/main.js` | Boot and the frame loop |
| `main.ts` | The hand-in: copies `game/` and `screenshots/` out and writes the dossier |

The screenshots in `screenshots/` are real renders of the game, taken from
the scenes listed in `shots.json`.

## Entry

An entry for the make.fun bounty
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).
`vendor/makefun-game.ts` is the kit's dossier library, copied unchanged.

## License

MIT — see `LICENSE`.
