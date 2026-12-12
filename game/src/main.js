// main.js — wiring Lanterndeep together: the frame loop, button actions,
// sound on game events, and the ?shot= staging for screenshots.

import { createGame, startLevel, update, useHint } from './state.js';
import { LEVELS } from './config.js';
import { drawBackdrop, drawBoard } from './render.js';
import { drawSidebar, drawMessage, drawTitle, drawPaused, drawComplete } from './hud.js';
import { attachInput } from './input.js';
import { sounds, setMuted, ensureAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const game = createGame();
window.__lanterndeep = game; // play-test hook

game.onEvent = (kind, detail) => {
  if (kind === 'say') {
    status.textContent = detail;
    return;
  }
  if (sounds[kind]) sounds[kind](detail);
};

function freshSeed() {
  return Math.floor(Math.random() * 2 ** 31);
}

const actions = {
  button(id) {
    ensureAudio();
    if (id.startsWith('diff:')) {
      game.difficulty = id.slice(5);
      sounds.click();
      if (game.phase === 'title') startLevel(game, 0, game.seed), game.phase = 'title';
      return;
    }
    if (id === 'begin') {
      game.totalSeconds = 0;
      game.totalMoves = 0;
      startLevel(game, 0, freshSeed());
      sounds.gate();
    } else if (id === 'hint') {
      useHint(game);
    } else if (id === 'restart' || id === 'replay') {
      startLevel(game, game.levelIndex, freshSeed());
      sounds.click();
    } else if (id === 'next') {
      const next = game.levelIndex + 1;
      startLevel(game, next >= LEVELS.length ? 0 : next, freshSeed());
      sounds.gate();
    } else if (id === 'resume') {
      game.phase = 'playing';
      sounds.click();
    } else if (id === 'mute') {
      game.muted = !game.muted;
      setMuted(game.muted);
    }
  },
  togglePause() {
    if (game.phase === 'playing') game.phase = 'paused';
    else if (game.phase === 'paused') game.phase = 'playing';
  },
};

const pollHeld = attachInput(canvas, game, actions);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const staged = shot ? stageShot(game, shot) : false;
if (!staged) {
  startLevel(game, 0, 20261212);
  game.phase = 'title';
  game.message = '';
}

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!staged) {
    pollHeld();
    update(game, dt);
  }
  game.buttons = [];
  drawBackdrop(ctx, game.now);
  drawBoard(ctx, game);
  drawSidebar(ctx, game);
  if (game.phase === 'playing') drawMessage(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  else if (game.phase === 'paused') drawPaused(ctx, game);
  else if (game.phase === 'complete') drawComplete(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
