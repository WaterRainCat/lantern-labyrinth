# Lantern Labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/WaterRainCat/lantern-labyrinth/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/WaterRainCat/lantern-labyrinth/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Five dark mazes, one lantern, and a green exit beacon glowing somewhere
ahead. Your lantern reveals the maze around you and your map fills in as you
explore; orange embers hide in the far corners for anyone willing to detour.
Every run is timed and counted — steps against par, embers gathered, percent
explored — and the score rewards a short route, a full lantern and a fast
pair of feet. Mazes grow from 15×15 to 31×31 across five named levels, each
seeded, braided with loops so clever shortcuts exist.

## How to run

No build step, no network. Serve the folder and open the game:

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- Arrow keys / WASD — walk
- Click a mapped cell — pathfind there through the explored maze
- Enter — start / next level · P pause · R restart level · M mute · H help
- `?seed=N` picks a maze seed; `?shot=start|play|end&seed=N` renders the
  deterministic screenshot scenes

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
