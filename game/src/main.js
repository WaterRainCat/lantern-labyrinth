// Lantern Labyrinth entry point: canvas loop, tiny WebAudio sounds, shot mode.
import { VIEW } from './config.js';
import { createGame, startLevel, tick } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const game = createGame(seed);
startLevel(game, 0);
game.screen = 'title';
const shot = params.get('shot');
if (shot) applyShot(game, shot);

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
let geometry = { ox: 0, oy: 0, cell: 1 };

// Sounds are synthesized; the context only starts after a user gesture.
let audio = null;
function ensureAudio() {
  if (!audio && !shot) {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
  }
  if (audio && audio.state === 'suspended') audio.resume();
}
function tone(freq, seconds, type = 'sine', gain = 0.05, delay = 0) {
  if (!audio || game.muted) return;
  const t = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(amp).connect(audio.destination);
  osc.start(t);
  osc.stop(t + seconds);
}
function onEvent(event) {
  if (event === 'move') tone(220 + Math.random() * 40, 0.06, 'triangle', 0.015);
  else if (event === 'bump') tone(90, 0.09, 'square', 0.02);
  else if (event === 'ember') { tone(880, 0.16); tone(1318, 0.22, 'sine', 0.045, 0.09); }
  else if (event === 'exit') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'sine', 0.05, i * 0.12));
}

attachInput(canvas, game, {
  onGesture: ensureAudio,
  onEvent,
  geometry: () => geometry,
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const event = tick(game, dt);
  if (event) onEvent(event);
  geometry = render(ctx, game, shot ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
