// Maze generation and game state. Pure logic, no DOM: the same code the
// screenshot scenes drive headlessly.
import { LEVELS } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [
  { dx: 0, dy: -1, wall: 0, opposite: 2 },
  { dx: 1, dy: 0, wall: 1, opposite: 3 },
  { dx: 0, dy: 1, wall: 2, opposite: 0 },
  { dx: -1, dy: 0, wall: 3, opposite: 1 },
];
export { DIRS };

/** Recursive-backtracker maze with a little braiding (loops) so routes can be clever. */
export function generateMaze(cols, rows, braid, rng) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);
  const stack = [at(0, 0)];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: at(current.x + d.dx, current.y + d.dy) }))
      .filter(({ next }) => next && !next.visited);
    if (options.length === 0) { stack.pop(); continue; }
    const { d, next } = options[Math.floor(rng() * options.length)];
    current.walls[d.wall] = false;
    next.walls[d.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  // Braid: knock out a few extra walls to create loops and shortcuts.
  for (const cell of cells) {
    if (rng() >= braid) continue;
    const closed = DIRS.filter((d) => cell.walls[d.wall] && at(cell.x + d.dx, cell.y + d.dy));
    if (closed.length === 0) continue;
    const d = closed[Math.floor(rng() * closed.length)];
    cell.walls[d.wall] = false;
    at(cell.x + d.dx, cell.y + d.dy).walls[d.opposite] = false;
  }
  return { cols, rows, cells, at };
}

/** Breadth-first shortest path between two cells, as a list of cells after `from`. */
export function findPath(maze, from, to) {
  const key = (c) => c.y * maze.cols + c.x;
  const prev = new Map([[key(from), null]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === to) break;
    for (const d of DIRS) {
      if (current.walls[d.wall]) continue;
      const next = maze.at(current.x + d.dx, current.y + d.dy);
      if (next && !prev.has(key(next))) { prev.set(key(next), current); queue.push(next); }
    }
  }
  if (!prev.has(key(to))) return [];
  const path = [];
  let node = to;
  while (node && node !== from) { path.unshift(node); node = prev.get(key(node)); }
  return path;
}

export function createGame(seed = 1) {
  return {
    seed, levelIndex: 0, screen: 'title', // title | play | paused | help | won | finished
    totalTime: 0, totalSteps: 0, totalEmbers: 0, muted: false,
    level: null, message: '',
  };
}

export function startLevel(game, levelIndex) {
  const spec = LEVELS[Math.min(levelIndex, LEVELS.length - 1)];
  const rng = mulberry32(game.seed * 100003 + levelIndex * 9176 + 17);
  const maze = generateMaze(spec.cols, spec.rows, spec.braid, rng);
  const start = maze.at(0, spec.rows - 1);
  const exit = maze.at(spec.cols - 1, 0);
  // Embers sit on cells far from the start, spread by a greedy max-min pick.
  const dist = new Map();
  const queue = [start]; dist.set(start, 0);
  while (queue.length > 0) {
    const c = queue.shift();
    for (const d of DIRS) {
      if (c.walls[d.wall]) continue;
      const n = maze.at(c.x + d.dx, c.y + d.dy);
      if (n && !dist.has(n)) { dist.set(n, dist.get(c) + 1); queue.push(n); }
    }
  }
  const candidates = maze.cells
    .filter((c) => c !== start && c !== exit && dist.get(c) > spec.cols * 0.6)
    .sort((a, b) => dist.get(b) - dist.get(a));
  const embers = new Set();
  for (const c of candidates) {
    if (embers.size >= spec.embers) break;
    let far = true;
    for (const e of embers) {
      if (Math.abs(e.x - c.x) + Math.abs(e.y - c.y) < spec.cols / 3) { far = false; break; }
    }
    if (far) embers.add(c);
  }
  game.levelIndex = levelIndex;
  game.level = {
    spec, maze, start, exit, embers,
    player: { cell: start, px: start.x, py: start.y },
    explored: new Set(), pathQueue: [], steps: 0, time: 0,
    embersTaken: 0, par: findPath(maze, start, exit).length,
  };
  reveal(game);
  game.screen = 'play';
  game.message = `Level ${levelIndex + 1}: ${spec.name} — find the green beacon.`;
  return game;
}

/** Lantern light reveals cells within a small radius (through walls, it is a lantern). */
export function reveal(game) {
  const { maze, player, explored } = game.level;
  const radius = 3;
  for (let y = player.cell.y - radius; y <= player.cell.y + radius; y += 1) {
    for (let x = player.cell.x - radius; x <= player.cell.x + radius; x += 1) {
      const c = maze.at(x, y);
      if (c && Math.hypot(x - player.cell.x, y - player.cell.y) <= radius + 0.4) explored.add(c);
    }
  }
}

/** Try to step one cell. Returns an event name or null. */
export function step(game, dx, dy) {
  const level = game.level;
  const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
  if (!dir || level.player.cell.walls[dir.wall]) return 'bump';
  const next = level.maze.at(level.player.cell.x + dx, level.player.cell.y + dy);
  if (!next) return 'bump';
  level.player.cell = next;
  level.steps += 1;
  game.totalSteps += 1;
  reveal(game);
  if (level.embers.has(next)) {
    level.embers.delete(next);
    level.embersTaken += 1;
    game.totalEmbers += 1;
    game.message = `Ember gathered (${level.embersTaken}/${level.spec.embers}). The lantern burns brighter.`;
    return 'ember';
  }
  if (next === level.exit) {
    game.screen = game.levelIndex >= LEVELS.length - 1 ? 'finished' : 'won';
    return 'exit';
  }
  return 'move';
}

export function queuePathTo(game, target) {
  const path = findPath(game.level.maze, game.level.player.cell, target);
  game.level.pathQueue = path;
  return path.length;
}

export function tick(game, dt) {
  if (game.screen !== 'play' || !game.level) return null;
  game.level.time += dt;
  game.totalTime += dt;
  const level = game.level;
  // Smooth-glide the lantern toward its cell.
  const speed = 9;
  level.player.px += Math.sign(level.player.cell.x - level.player.px) *
    Math.min(Math.abs(level.player.cell.x - level.player.px), speed * dt);
  level.player.py += Math.sign(level.player.cell.y - level.player.py) *
    Math.min(Math.abs(level.player.cell.y - level.player.py), speed * dt);
  let event = null;
  if (level.pathQueue.length > 0 &&
      Math.abs(level.player.px - level.player.cell.x) < 0.05 &&
      Math.abs(level.player.py - level.player.cell.y) < 0.05) {
    const next = level.pathQueue.shift();
    event = step(game, next.x - level.player.cell.x, next.y - level.player.cell.y);
    if (event === 'bump') level.pathQueue = [];
  }
  return event;
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Score for a finished level: par, embers and speed all count. */
export function levelScore(game) {
  const level = game.level;
  const route = Math.max(0, 1000 - Math.max(0, level.steps - level.par) * 4);
  const embers = level.embersTaken * 150;
  const speed = Math.max(0, 600 - Math.floor(level.time) * 2);
  return route + embers + speed;
}
