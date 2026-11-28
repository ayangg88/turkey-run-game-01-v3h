# Save the Flock — A Turkey's Great Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/competitions/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ayangg88/turkey-run-game-01-v3h/reward.svg)](https://make.fun/competitions/turkey-run-game-01)

A side-scroll rescue runner for the make.fun bounty
[turkey-run-game-01](https://make.fun/competitions/turkey-run-game-01).
Gobble the turkey must run 3,000 metres — farmyard (day), barn (dusk),
kitchen (night) — and out the kitchen window into the dawn woods, freeing
every penned turkey on the way while Farmer Bram chases him with a net.

## The twist: the flock is your health bar

Pens along the way hold fellow turkeys. Run past a pen (or press **E**
near it) to free them — they join a springy snake-style line behind you.
More followers means more points (score per follower per metre, plus a
rescue bonus), but the line is a bigger target: when Bram catches up he
grabs the **last** turkey in line, and a hazard hit costs you a follower
instead of a heart while you have followers. With zero followers, a hit
costs a heart (3 hearts). Lose the whole line and Bram catches *you*.

## How to play

- **← → / A D** — nudge speed (slower / faster)
- **↑ / W / Space** — jump, again mid-air for a double-jump
- **↓ / S** — slide under hay carts and low beams
- **Shift** — dash (drains the sprint meter, refills over time)
- **E** — free a pen up close
- **P / Esc** — pause, **M** — mute, **R** — run again, click the buttons

Dodge fences and hay bales (jump), hay carts and low beams (slide),
rolling pumpkins (jump or slide), mud patches (slow you — Bram closes
in), swinging carving knives, oven doors bursting fire on a timer, and
boiling pots with steam jets. Every hazard is telegraphed with a flash,
a label and a wind-up. Corn feeds the flock, feathers shield the whole
line, pie slices restore a heart. Chain rescues and clean dodges to grow
the combo multiplier; a hit resets it.

The HUD always shows the flock count big, score, combo, metres left,
hearts, sprint meter, the farmer gap meter with Bram's face, and the
zone name. All sound is synthesized WebAudio — no audio files.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests, vanilla JS + 2D canvas. Screenshots
are real renders of the game's own code in headless Chrome
(`?shot=title|play-farmyard|play-kitchen|escaped&seed=7`).

## Files

- `game/src/config.js` — tuning numbers, zones, palettes
- `game/src/input.js` — keyboard + pointer
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/player.js` — Gobble: jump, slide, dash, sprint
- `game/src/flock.js` — the follower line
- `game/src/farmer.js` — Bram: gap meter, chase, lunge, grab
- `game/src/hazards.js` — fences, carts, pumpkins, mud, knives, ovens, steam
- `game/src/world.js` — rules, scoring, pens, pickups
- `game/src/render.js` — hand-drawn canvas art
- `game/src/hud.js` — the HUD
- `game/src/screens.js` — title, pause and end screens
- `game/src/main.js` — boot and the game loop
- `game/src/shots.js` — screenshot scenes

## Credits

Built by [@ayangg88](https://github.com/ayangg88) for make.fun. Play code:
`ye9vf8mj`. Original art, sounds and names — Gobble, Farmer Bram and the
flock are ours. Referral code: `ye9vf8mj`.

## License

MIT — see [LICENSE](LICENSE).
