// input.js — keyboard and mouse: WASD/arrows step the fox, clicking a
// corridor strolls her there along the shortest route, buttons and
// difficulty pills answer the mouse, H/P/R/M run the ledger.

import { VIEW, BOARD } from './config.js';
import { queueStep, queueWalkTo, useHint } from './state.js';
import { boardGeometry } from './render.js';
import { ensureAudio, startAmbience } from './audio.js';

const KEY_DIRS = {
  arrowup: [0, -1], w: [0, -1],
  arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0],
  arrowright: [1, 0], d: [1, 0],
};

export function attachInput(canvas, game, actions) {
  const held = new Set();

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.w / rect.width),
      y: (event.clientY - rect.top) * (VIEW.h / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    game.hover = toGameCoords(event);
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    startAmbience();
    const point = toGameCoords(event);
    for (const btn of [...game.buttons].reverse()) {
      if (btn.disabled) continue;
      if (point.x >= btn.x && point.x <= btn.x + btn.w &&
          point.y >= btn.y && point.y <= btn.y + btn.h) {
        actions.button(btn.id);
        return;
      }
    }
    if (game.phase !== 'playing') return;
    if (point.x < BOARD.x || point.x > BOARD.x + BOARD.size ||
        point.y < BOARD.y || point.y > BOARD.y + BOARD.size) return;
    const geo = boardGeometry(game.maze);
    const cx = Math.floor((point.x - geo.x) / geo.cell);
    const cy = Math.floor((point.y - geo.y) / geo.cell);
    if (cx < 0 || cy < 0 || cx >= game.maze.size || cy >= game.maze.size) return;
    queueWalkTo(game, { x: cx, y: cy });
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (KEY_DIRS[key] || key === ' ') event.preventDefault();
    ensureAudio();
    startAmbience();
    if (KEY_DIRS[key]) {
      held.add(key);
      const [dx, dy] = KEY_DIRS[key];
      queueStep(game, dx, dy);
      return;
    }
    if (key === 'h') useHint(game);
    else if (key === 'p' || key === 'escape') actions.togglePause();
    else if (key === 'r') actions.button('restart');
    else if (key === 'm') actions.button('mute');
    else if (key === 'enter') {
      if (game.phase === 'title') actions.button('begin');
      else if (game.phase === 'complete') actions.button('next');
    }
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.key.toLowerCase());
  });

  // Holding a direction keeps her walking, one hedge-cell at a time.
  return function pollHeld() {
    if (game.phase !== 'playing' || game.stepTo || game.walkQueue.length) return;
    for (const key of held) {
      const dir = KEY_DIRS[key];
      if (dir) {
        queueStep(game, dir[0], dir[1]);
        return;
      }
    }
  };
}
