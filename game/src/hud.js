// hud.js — the keeper's ledger beside the hedge: title, level, the timed
// and counted run, star-seeds held, the map that fills as you walk,
// difficulty pills, buttons, and the title / pause / complete overlays.

import { VIEW, BOARD, SIDE, PALETTE, DIFFICULTIES, LEVELS } from './config.js';
import { cellKey } from './maze.js';
import { formatTime } from './state.js';
import { drawStar } from './render.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(17,25,54,0.94)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function button(ctx, game, id, x, y, w, h, label, { primary = false, active = false, disabled = false } = {}) {
  game.buttons.push({ id, x, y, w, h, disabled });
  const hovered = game.hover && game.hover.x >= x && game.hover.x <= x + w &&
    game.hover.y >= y && game.hover.y <= y + h;
  ctx.fillStyle = disabled ? '#232c52'
    : primary ? (hovered ? '#ffc266' : PALETTE.amber)
    : active ? '#2c4a7c'
    : hovered ? '#2a3868' : '#1c2750';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = active ? PALETTE.moonGlow : PALETTE.panelEdge;
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.stroke();
  ctx.fillStyle = disabled ? PALETTE.faint : primary ? '#3a2408' : PALETTE.ink;
  ctx.font = '700 17px ' + SANS;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function statCard(ctx, x, y, w, label, value, colour) {
  ctx.fillStyle = '#0d1533';
  roundRect(ctx, x, y, w, 74, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '700 13px ' + SANS;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 18);
  ctx.fillStyle = colour;
  ctx.font = '800 30px ' + SANS;
  ctx.fillText(value, x + w / 2, y + 50);
}

// The map inks itself in as the lantern travels: explored corridors glow
// warm, the rest is blank night, the fox and the gate always marked.
function drawMinimap(ctx, game, x, y, size) {
  const maze = game.maze;
  const cell = size / maze.size;
  ctx.fillStyle = '#0a1128';
  roundRect(ctx, x - 8, y - 8, size + 16, size + 16, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let cy = 0; cy < maze.size; cy++) {
    for (let cx = 0; cx < maze.size; cx++) {
      if (!game.explored.has(cellKey(cx, cy))) continue;
      ctx.fillStyle = (cx + cy) % 2 ? '#8a6fb8' : '#7a5fa8';
      ctx.fillRect(x + cx * cell, y + cy * cell, cell + 0.5, cell + 0.5);
    }
  }
  // Walls of the inked part, so the map reads as corridors.
  ctx.strokeStyle = 'rgba(20,28,66,0.85)';
  ctx.lineWidth = Math.max(1, cell * 0.22);
  ctx.lineCap = 'round';
  for (let cy = 0; cy < maze.size; cy++) {
    for (let cx = 0; cx < maze.size; cx++) {
      if (!game.explored.has(cellKey(cx, cy))) continue;
      const walls = maze.cells[cy][cx].walls;
      const left = x + cx * cell;
      const top = y + cy * cell;
      ctx.beginPath();
      if (walls.n) { ctx.moveTo(left, top); ctx.lineTo(left + cell, top); }
      if (walls.w) { ctx.moveTo(left, top); ctx.lineTo(left, top + cell); }
      if (cx === maze.size - 1 && walls.e) { ctx.moveTo(left + cell, top); ctx.lineTo(left + cell, top + cell); }
      if (cy === maze.size - 1 && walls.s) { ctx.moveTo(left, top + cell); ctx.lineTo(left + cell, top + cell); }
      ctx.stroke();
    }
  }
  for (const seed of maze.seeds) {
    if (seed.taken) continue;
    drawStar(ctx, x + (seed.x + 0.5) * cell, y + (seed.y + 0.5) * cell,
      Math.max(4, cell * 0.42), 0, PALETTE.seed);
  }
  const exit = maze.exit;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(x + (exit.x + 0.5) * cell, y + (exit.y + 0.5) * cell, Math.max(4, cell * 0.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.moonGlow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + (exit.x + 0.5) * cell, y + (exit.y + 0.5) * cell,
    Math.max(6, cell * (0.62 + 0.1 * Math.sin(game.now * 3))), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + (game.fox.px + 0.5) * cell, y + (game.fox.py + 0.5) * cell,
    Math.max(4.5, cell * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function drawSidebar(ctx, game) {
  const x = SIDE.x;
  const w = SIDE.w;
  panel(ctx, x, BOARD.y, w, BOARD.size);
  const cx = x + w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amberHot;
  ctx.font = '700 40px ' + SERIF;
  ctx.fillText('Lanterndeep', cx, BOARD.y + 42);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'italic 16px ' + SERIF;
  ctx.fillText('a hedge-maze run by lantern light', cx, BOARD.y + 74);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 20px ' + SANS;
  ctx.fillText('Level ' + (game.levelIndex + 1) + ' of ' + LEVELS.length +
    ' — ' + game.spec.name, cx, BOARD.y + 106);

  const cardW = (w - 48) / 3;
  statCard(ctx, x + 16, BOARD.y + 128, cardW, 'TIME', formatTime(game.seconds), PALETTE.amberHot);
  statCard(ctx, x + 24 + cardW, BOARD.y + 128, cardW, 'MOVES', String(game.moves), PALETTE.ink);
  statCard(ctx, x + 32 + cardW * 2, BOARD.y + 128, cardW, 'PAR', String(game.maze.par), PALETTE.moon);

  // Star-seeds held, and whether the gate stands open.
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '700 14px ' + SANS;
  ctx.fillText('STAR-SEEDS FOR THE MOON GATE', cx, BOARD.y + 228);
  for (let i = 0; i < game.spec.seeds; i++) {
    const sx = cx + (i - (game.spec.seeds - 1) / 2) * 52;
    const held = i < game.seedsHeld;
    drawStar(ctx, sx, BOARD.y + 262, 19, held ? game.now * 0.8 : 0,
      held ? PALETTE.seed : '#3a4674');
  }
  ctx.fillStyle = game.gateOpen ? PALETTE.good : PALETTE.dim;
  ctx.font = '700 17px ' + SANS;
  ctx.fillText(game.gateOpen ? 'The Moon Gate stands OPEN' :
    'The gate is chained — ' + game.seedsHeld + ' of ' + game.spec.seeds + ' seeds',
    cx, BOARD.y + 296);

  const exploredShare = Math.round(100 * game.explored.size / (game.maze.size * game.maze.size));
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '700 14px ' + SANS;
  ctx.fillText('YOUR MAP — FILLS AS YOU WALK · ' + exploredShare + '% INKED', cx, BOARD.y + 328);
  const mapSize = 252;
  drawMinimap(ctx, game, cx - mapSize / 2, BOARD.y + 344, mapSize);

  const btnY = BOARD.y + 624;
  const btnW = (w - 48) / 3;
  button(ctx, game, 'hint', x + 16, btnY, btnW, 44,
    'Fireflies ×' + game.hintsLeft, { disabled: game.hintsLeft <= 0 });
  button(ctx, game, 'restart', x + 24 + btnW, btnY, btnW, 44, 'Restart');
  button(ctx, game, 'mute', x + 32 + btnW * 2, btnY, btnW, 44,
    game.muted ? 'Sound off' : 'Sound on');

  ctx.fillStyle = PALETTE.faint;
  ctx.font = '15px ' + SANS;
  ctx.fillText('WASD / arrows walk · click a corridor to stroll there', cx, BOARD.y + 692);
  ctx.fillText('H fireflies (+10s) · P pause · R restart · M mute', cx, BOARD.y + 714);
}

export function drawMessage(ctx, game) {
  if (!game.message || game.now > game.messageUntil) return;
  ctx.font = '700 19px ' + SANS;
  const w = ctx.measureText(game.message).width + 44;
  const x = BOARD.x + BOARD.size / 2 - w / 2;
  const y = BOARD.y + BOARD.size - 58;
  ctx.fillStyle = 'rgba(10,15,36,0.92)';
  roundRect(ctx, x, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.amberHot;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.message, BOARD.x + BOARD.size / 2, y + 22);
}

function difficultyPills(ctx, game, cx, y) {
  const keys = Object.keys(DIFFICULTIES);
  keys.forEach((key, i) => {
    button(ctx, game, 'diff:' + key, cx + (i - 1) * 176 - 82, y, 164, 46,
      DIFFICULTIES[key].name, { active: game.difficulty === key });
  });
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6,9,24,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 780;
  const h = 596;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  panel(ctx, x, y, w, h);
  const cx = VIEW.w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawStar(ctx, cx - 252, y + 84, 20, game.now * 0.7, PALETTE.seed);
  drawStar(ctx, cx + 252, y + 84, 20, -game.now * 0.7, PALETTE.seed);
  ctx.fillStyle = PALETTE.amberHot;
  ctx.font = '700 76px ' + SERIF;
  ctx.fillText('Lanterndeep', cx, y + 88);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'italic 21px ' + SERIF;
  ctx.fillText('The hedge grows by night. You carry the only light.', cx, y + 142);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '20px ' + SANS;
  const lines = [
    'Guide the lantern-keeper fox through ten living hedges.',
    'Gather every star-seed to unchain the Moon Gate, then run',
    'for the moonlight. Your map inks itself in as you walk —',
    'every wrong turn costs time, and the clock is always counting.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, y + 196 + i * 30));
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '700 15px ' + SANS;
  ctx.fillText('CHOOSE YOUR HEDGE', cx, y + 348);
  difficultyPills(ctx, game, cx, y + 368);
  ctx.fillStyle = PALETTE.faint;
  ctx.font = '16px ' + SANS;
  const diff = DIFFICULTIES[game.difficulty];
  ctx.fillText(diff.name + ': ' + diff.seeds + ' star-seeds a gate · ' +
    diff.hints + ' firefly hints · ' +
    (diff.key === 'wanderer' ? 'smaller hedges, more loops' :
     diff.key === 'keeper' ? 'the honest run' : 'vast hedges, few loops'),
    cx, y + 442);
  button(ctx, game, 'begin', cx - 150, y + 468, 300, 60, 'Begin the run', { primary: true });
  ctx.fillStyle = PALETTE.faint;
  ctx.font = '15px ' + SANS;
  ctx.fillText('WASD / arrows or click to walk · H fireflies · P pause · M mute', cx, y + 560);
}

export function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(6,9,24,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cx = VIEW.w / 2;
  panel(ctx, cx - 260, 286, 520, 228);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 44px ' + SERIF;
  ctx.fillText('The lantern rests', cx, 348);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '18px ' + SANS;
  ctx.fillText('Paused at ' + formatTime(game.seconds) + ' · ' + game.moves + ' moves', cx, 392);
  button(ctx, game, 'resume', cx - 220, 424, 200, 52, 'Keep walking', { primary: true });
  button(ctx, game, 'restart', cx + 20, 424, 200, 52, 'Restart level');
}

export function drawComplete(ctx, game) {
  ctx.fillStyle = 'rgba(6,9,24,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cx = VIEW.w / 2;
  panel(ctx, cx - 330, 150, 660, 500);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.moon;
  ctx.font = '700 52px ' + SERIF;
  ctx.fillText('Through the Moon Gate!', cx, 222);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'italic 20px ' + SERIF;
  ctx.fillText(game.spec.name + ' is behind you, ' + game.difficulty + '.', cx, 264);
  for (let i = 0; i < 3; i++) {
    const sx = cx + (i - 1) * 96;
    const lit = i < game.stars;
    drawStar(ctx, sx, 336, i === 1 ? 42 : 34, lit ? Math.sin(game.now * 2 + i) * 0.15 : 0,
      lit ? PALETTE.seed : '#3a4674');
  }
  const cardW = 176;
  statCard(ctx, cx - cardW * 1.5 - 16, 398, cardW, 'TIME', formatTime(game.seconds), PALETTE.amberHot);
  statCard(ctx, cx - cardW / 2, 398, cardW, 'MOVES', String(game.moves), PALETTE.ink);
  statCard(ctx, cx + cardW / 2 + 16, 398, cardW, 'PAR', String(game.maze.par), PALETTE.moon);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '17px ' + SANS;
  const verdict = game.stars === 3 ? 'A keeper’s run — barely a wasted step.'
    : game.stars === 2 ? 'Swift paws. The hedge barely noticed you.'
    : 'Out, if a little scratched by brambles.';
  ctx.fillText(verdict, cx, 506);
  const last = game.levelIndex >= LEVELS.length - 1;
  button(ctx, game, 'next', cx - 272, 540, 256, 58,
    last ? 'Begin again' : 'Next hedge →', { primary: true });
  button(ctx, game, 'replay', cx + 16, 540, 256, 58, 'Replay this hedge');
}
