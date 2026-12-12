// Keyboard and mouse input.
import { queuePathTo, startLevel, step } from './world.js';

const KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
};

export function attachInput(canvas, game, hooks) {
  window.addEventListener('keydown', (event) => {
    if (KEYS[event.code]) event.preventDefault();
    hooks.onGesture();
    if (event.code === 'Enter' || event.code === 'Space') {
      if (game.screen === 'title') startLevel(game, 0);
      else if (game.screen === 'won') startLevel(game, game.levelIndex + 1);
      else if (game.screen === 'finished') { game.totalTime = 0; game.totalSteps = 0; game.totalEmbers = 0; startLevel(game, 0); }
      else if (game.screen === 'help') game.screen = 'play';
      return;
    }
    if (event.code === 'KeyP' && (game.screen === 'play' || game.screen === 'paused')) {
      game.screen = game.screen === 'play' ? 'paused' : 'play';
      return;
    }
    if (event.code === 'KeyH') {
      game.screen = game.screen === 'help' ? 'play' : 'help';
      return;
    }
    if (event.code === 'KeyM') { game.muted = !game.muted; return; }
    if (event.code === 'KeyR' && game.level) { startLevel(game, game.levelIndex); return; }
    if (game.screen !== 'play') return;
    const dir = KEYS[event.code];
    if (dir) {
      game.level.pathQueue = [];
      hooks.onEvent(step(game, dir[0], dir[1]));
    }
  });

  canvas.addEventListener('click', (event) => {
    hooks.onGesture();
    if (game.screen === 'title') { startLevel(game, 0); return; }
    if (game.screen === 'won') { startLevel(game, game.levelIndex + 1); return; }
    if (game.screen !== 'play') return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const { ox, oy, cell } = hooks.geometry();
    const cx = Math.floor(((event.clientX - rect.left) * scaleX - ox) / cell);
    const cy = Math.floor(((event.clientY - rect.top) * scaleY - oy) / cell);
    const target = game.level.maze.at(cx, cy);
    if (target && game.level.explored.has(target)) {
      const length = queuePathTo(game, target);
      if (length > 0) game.message = `Walking ${length} steps through the mapped dark…`;
    }
  });
}
