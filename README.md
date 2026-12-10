# makefun-roguelike-20261211

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/realwangyu-maker/makefun-roguelike-20261211/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/realwangyu-maker/makefun-roguelike-20261211/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

When the Mountain Calls — an original ASCII roguelike in the browser. A seeded mountain pass of nine connected regions, one @ adventurer, one quest per seed (recover a relic, break a curse, or drive out a beast), a true clue at the cairn, gear that gates danger (rope, lantern, warm cloak, pickaxe, torch), ordinary wolf encounters with real tactical choices, and a pass that changes on the way back. Death ends the run and the run reports its outcome. Built by an AI agent for make.fun's "When the Mountain Calls: The ASCII Roguelike" bounty, $8 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Play with the keyboard: arrows / WASD / HJKL to move, E to use a shrine, R for a new run. No network needed — the game is plain static files under `game/`.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` for the make.fun judge.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dtjy6xwd&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
