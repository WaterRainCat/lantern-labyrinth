// Deterministic screenshot scenes behind ?shot=start|play|end&seed=N.
// Each plays the real rules forward: play walks most of the true route to the
// exit (detouring for an ember), end walks it all, so the frames are honest.
import { findPath, startLevel, step } from './world.js';

function walk(game, cells) {
  for (const next of cells) {
    if (game.screen !== 'play') break;
    step(game, next.x - game.level.player.cell.x, next.y - game.level.player.cell.y);
    game.level.time += 1.4;
    game.totalTime += 1.4;
  }
  game.level.player.px = game.level.player.cell.x;
  game.level.player.py = game.level.player.cell.y;
}

export function applyShot(game, shot) {
  startLevel(game, 0);
  if (shot === 'start') {
    game.screen = 'title';
    return;
  }
  const level = game.level;
  const route = findPath(level.maze, level.player.cell, level.exit);
  if (shot === 'play') {
    // Detour to the nearest ember first, then head for the beacon.
    let best = null;
    for (const ember of level.embers) {
      const path = findPath(level.maze, level.player.cell, ember);
      if (!best || path.length < best.length) best = path;
    }
    if (best) walk(game, best);
    const onward = findPath(level.maze, game.level.player.cell, level.exit);
    walk(game, onward.slice(0, Math.floor(onward.length * 0.45)));
    game.message = 'Ember gathered. The beacon glows to the north-east…';
    return;
  }
  if (shot === 'end') {
    walk(game, route);
  }
}
