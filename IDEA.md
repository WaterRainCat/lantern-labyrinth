# IDEA.md — Lantern Labyrinth

## The game

A maze game about *not* seeing the maze. The whole labyrinth exists from the
first step, but your lantern only lights a few cells around you; the side
panel's map fills in exactly what you have explored, and the green EXIT
beacon glows faintly through the dark so there is always a direction worth
finding. That one choice — fog of war plus a visible goal — turns "follow
the right-hand wall" into route planning: you remember dead ends from your
map, decide whether an ember detour is worth its steps, and click a mapped
cell to walk the known way back without re-treading it key by key.

## Design

- **Five seeded levels**, 15×15 up to 31×31, recursive-backtracker mazes
  braided with a few loops so shortcuts and alternate routes exist.
- **Embers** placed far from the start and spread apart (greedy max-min),
  150 points each: the risk/reward detour.
- **Timed and counted**: clock, steps against BFS par, embers, explored %,
  and a score combining route, embers and speed.
- **Keyboard and mouse**: arrows/WASD, or click an explored cell and the
  lantern pathfinds through the mapped maze (BFS over known cells).
- **Lantern feel**: radial glow with flicker, lit cells warm, explored cells
  cool, unexplored cells dark; synthesized WebAudio steps, bumps, ember
  chimes and a win arpeggio. No assets, no network, no library.
- **Honest screenshots**: `?shot=start|play|end&seed=N` plays the real rules
  forward (ember detour, partial route, full route) so each frame is a state
  a player can actually reach.

## Structure

`game/src/world.js` is pure logic (generation, BFS, state, scoring);
`render.js` draws; `input.js` handles keys/mouse; `shots.js` the screenshot
scenes; `main.js` the loop and sound. `main.ts` hands `game/` and
`screenshots/` to `/output` with the kit's dossier builder.
