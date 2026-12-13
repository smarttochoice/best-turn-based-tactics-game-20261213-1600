# best-turn-based-tactics-game-20261213-1600

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/smarttochoice/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/smarttochoice/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics** — a complete turn-based tactics game in vanilla canvas.
Five heroes (Knight, Archer, Mage, Cleric, Scout) fight raiders, hexers,
brutes, lancers and Warlord Vex across three maps. Initiative turn order
interleaves allies and enemies; terrain (forest, hill, river, bridge, fort,
road, crags) changes cover, range, healing and movement; every attack shows
a damage forecast with hit %, counterattack and the terrain reasons before
you commit. Abilities combine — Mark feeds Pierce and Ember Nova, Shield Wall
covers the Cleric's Mend — and the enemy AI hunts your healer, finishes the
wounded, takes cover and refuses suicidal counters.

## Run it

```sh
# play: serve the static game (no network requests, no build step)
python3 -m http.server 8000 --directory game
# then open http://localhost:8000

# hand in: copy game/ + screenshots/ to the output dir and write dossier.json
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Keyboard + mouse: click to move/attack, hover for path preview and forecast,
arrows/WASD cursor, Enter confirm, Tab inspect, Space wait, Esc cancel,
1 ability, H help, M mute. Sound is WebAudio synth; art is vector-drawn;
no external libraries or assets.

Source layout (one job per file): `game/src/config.js` balance data,
`maps.js` campaign, `rules.js` pathfinding + forecast, `ai.js` enemy planner,
`render.js` canvas drawing, `main.js` turn flow + combat, `input.js`
keyboard/mouse, `audio.js` synth SFX.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
