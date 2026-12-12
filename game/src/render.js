// Canvas rendering: fogged maze, lantern glow, HUD panel with the explored map.
import { BOARD, COLORS, LEVELS, PANEL, VIEW } from './config.js';
import { formatTime, levelScore } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMaze(ctx, game, now) {
  const level = game.level;
  const { maze } = level;
  const cell = BOARD.size / Math.max(maze.cols, maze.rows);
  const ox = BOARD.x + (BOARD.size - cell * maze.cols) / 2;
  const oy = BOARD.y + (BOARD.size - cell * maze.rows) / 2;
  ctx.fillStyle = COLORS.fog;
  roundRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.size + 12, BOARD.size + 12, 14);
  ctx.fill();
  for (const c of maze.cells) {
    const x = ox + c.x * cell;
    const y = oy + c.y * cell;
    const seen = level.explored.has(c);
    const d = Math.hypot(c.x - level.player.px, c.y - level.player.py);
    if (!seen) {
      ctx.fillStyle = COLORS.fog;
      ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
      continue;
    }
    const lit = Math.max(0, 1 - d / 4.2);
    ctx.fillStyle = lit > 0.25 ? COLORS.floor : COLORS.floorSeen;
    ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
    if (lit > 0) {
      ctx.fillStyle = `rgba(255, 190, 90, ${(lit * 0.16).toFixed(3)})`;
      ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
    }
    // Walls as thick strokes on the closed sides.
    ctx.strokeStyle = lit > 0.2 ? COLORS.wallTop : COLORS.wall;
    ctx.lineWidth = Math.max(2, cell * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (c.walls[0]) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
    if (c.walls[1]) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
    if (c.walls[2]) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
    if (c.walls[3]) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
    ctx.stroke();
  }
  // Exit beacon (always faintly visible: it is worth finding).
  const ex = ox + (level.exit.x + 0.5) * cell;
  const ey = oy + (level.exit.y + 0.5) * cell;
  const pulse = 0.65 + 0.35 * Math.sin(now / 320);
  const glow = ctx.createRadialGradient(ex, ey, 0, ex, ey, cell * 1.6);
  glow.addColorStop(0, `rgba(123, 241, 168, ${0.55 * pulse})`);
  glow.addColorStop(1, 'rgba(123, 241, 168, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(ex, ey, cell * 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.exit;
  ctx.beginPath(); ctx.arc(ex, ey, cell * 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#06281a';
  ctx.font = `bold ${Math.max(10, cell * 0.34)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', ex, ey + (level.exit.y === 0 ? cell * 0.62 : -cell * 0.55));
  // Embers.
  for (const c of level.embers) {
    if (!level.explored.has(c)) continue;
    const x = ox + (c.x + 0.5) * cell;
    const y = oy + (c.y + 0.5) * cell + Math.sin(now / 260 + c.x) * cell * 0.05;
    const g = ctx.createRadialGradient(x, y, 0, x, y, cell * 0.55);
    g.addColorStop(0, 'rgba(255, 159, 90, 0.85)');
    g.addColorStop(1, 'rgba(255, 159, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, cell * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath(); ctx.arc(x, y, cell * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  // Player lantern.
  const px = ox + (level.player.px + 0.5) * cell;
  const py = oy + (level.player.py + 0.5) * cell;
  const flicker = 1 + 0.06 * Math.sin(now / 90) * Math.sin(now / 37);
  const halo = ctx.createRadialGradient(px, py, 0, px, py, cell * 3.4 * flicker);
  halo.addColorStop(0, 'rgba(255, 209, 102, 0.38)');
  halo.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py, cell * 3.4 * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.player;
  ctx.beginPath(); ctx.arc(px, py, cell * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath(); ctx.arc(px, py, cell * 0.16, 0, Math.PI * 2); ctx.fill();
  return { ox, oy, cell };
}

function drawPanel(ctx, game) {
  const level = game.level;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
  const x = PANEL.x + 24;
  let y = PANEL.y + 44;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Lantern', x, y); y += 34;
  ctx.fillText('Labyrinth', x, y); y += 26;
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Level ${game.levelIndex + 1} of ${LEVELS.length} · ${level.spec.name}`, x, y); y += 34;
  const rows = [
    ['Time', formatTime(level.time)],
    ['Steps', `${level.steps}  (par ${level.par})`],
    ['Embers', `${level.embersTaken} / ${level.spec.embers}`],
    ['Explored', `${Math.round((level.explored.size / level.maze.cells.length) * 100)}%`],
    ['Score', `${levelScore(game)}`],
  ];
  for (const [label, value] of rows) {
    ctx.fillStyle = COLORS.dim; ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(label.toUpperCase(), x, y);
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, PANEL.x + PANEL.width - 24, y + 2);
    ctx.textAlign = 'left';
    y += 36;
  }
  y += 6;
  // Minimap: only what the lantern has revealed.
  ctx.fillStyle = COLORS.dim; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('YOUR MAP', x, y); y += 10;
  const mapSize = PANEL.width - 84;
  const cell = mapSize / Math.max(level.maze.cols, level.maze.rows);
  ctx.fillStyle = COLORS.fog;
  roundRect(ctx, x - 4, y - 4, mapSize + 8, mapSize + 8, 8); ctx.fill();
  for (const c of level.maze.cells) {
    if (!level.explored.has(c)) continue;
    ctx.fillStyle = '#2c3866';
    ctx.fillRect(x + c.x * cell, y + c.y * cell, cell - 0.5, cell - 0.5);
  }
  ctx.fillStyle = COLORS.exit;
  ctx.fillRect(x + level.exit.x * cell - 1, y + level.exit.y * cell - 1, cell + 2, cell + 2);
  ctx.fillStyle = COLORS.ember;
  for (const c of level.embers) {
    if (level.explored.has(c)) ctx.fillRect(x + c.x * cell, y + c.y * cell, cell, cell);
  }
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(x + (level.player.px + 0.5) * cell, y + (level.player.py + 0.5) * cell,
    Math.max(3, cell * 0.45), 0, Math.PI * 2);
  ctx.fill();
  y += mapSize + 34;
  ctx.fillStyle = COLORS.accent; ctx.font = '15px system-ui, sans-serif';
  wrapText(ctx, game.message, x, y, PANEL.width - 48, 20);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y); y += lineHeight; line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, y);
  return y;
}

function overlay(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(6, 9, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(title, VIEW.width / 2, 210);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 272 + i * 32));
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(footer, VIEW.width / 2, 272 + lines.length * 32 + 44);
}

export function render(ctx, game, now) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const geometry = drawMaze(ctx, game, now);
  drawPanel(ctx, game);
  if (game.screen === 'title') {
    overlay(ctx, 'Lantern Labyrinth', [
      'Five dark mazes. One lantern. A green beacon somewhere ahead.',
      'Gather the embers, map the dark, and reach the exit —',
      'in as few steps and seconds as you can.',
      '',
      'Move: arrow keys / WASD, or click a cell to walk there',
      'P pause · R restart level · M mute · H help',
    ], 'Press ENTER or click to begin');
  } else if (game.screen === 'paused') {
    overlay(ctx, 'Paused', ['The lantern waits.'], 'Press P to continue');
  } else if (game.screen === 'help') {
    overlay(ctx, 'How to play', [
      'Your lantern reveals the maze around you; the map fills as you go.',
      'The green EXIT beacon glows through the dark — reach it to advance.',
      'Orange embers are worth 150 points each and love a detour.',
      'Score rewards a short route (par is shown), embers and speed.',
      'Click any explored cell and the lantern walks the known way there.',
    ], 'Press H or ENTER to return');
  } else if (game.screen === 'won') {
    overlay(ctx, 'Beacon reached!', [
      `${game.level.spec.name} cleared in ${formatTime(game.level.time)}`,
      `${game.level.steps} steps (par ${game.level.par}) · ` +
        `${game.level.embersTaken}/${game.level.spec.embers} embers · score ${levelScore(game)}`,
    ], 'Press ENTER for the next maze');
  } else if (game.screen === 'finished') {
    overlay(ctx, 'The Labyrinth is lit', [
      `All five mazes cleared in ${formatTime(game.totalTime)}.`,
      `${game.totalSteps} steps · ${game.totalEmbers} embers gathered.`,
      'The dark keeps no more secrets from you.',
    ], 'Press ENTER to play again');
  }
  return geometry;
}
