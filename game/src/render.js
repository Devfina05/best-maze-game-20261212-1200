// render.js — painting the night garden: starfield, hedge walls with leaf
// speckle, warm explored ground, the Moon Gate, star-seeds, fireflies,
// and the lantern-keeper fox herself.

import { VIEW, BOARD, PALETTE } from './config.js';
import { hash01 } from './random.js';
import { cellKey } from './maze.js';

export function boardGeometry(maze) {
  const pad = 20;
  const inner = BOARD.size - pad * 2;
  const cell = inner / maze.size;
  return { x: BOARD.x + pad, y: BOARD.y + pad, cell, inner };
}

export function cellCenter(geo, cx, cy) {
  return { x: geo.x + (cx + 0.5) * geo.cell, y: geo.y + (cy + 0.5) * geo.cell };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, PALETTE.nightTop);
  grad.addColorStop(1, PALETTE.nightBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (let i = 0; i < 130; i++) {
    const x = hash01(i, 7) * VIEW.w;
    const y = hash01(i, 13) * VIEW.h;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.7 + i * 1.7));
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillStyle = '#dbe7ff';
    ctx.beginPath();
    ctx.arc(x, y, hash01(i, 21) * 1.5 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloor(ctx, game, geo) {
  const { maze } = game;
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < maze.size; x++) {
      const seen = game.explored.has(cellKey(x, y));
      const checker = (x + y) % 2 === 0;
      ctx.fillStyle = seen
        ? (checker ? PALETTE.floorWarmA : PALETTE.floorWarmB)
        : (checker ? PALETTE.floorSeenA : PALETTE.floorSeenB);
      ctx.fillRect(geo.x + x * geo.cell, geo.y + y * geo.cell, geo.cell + 0.5, geo.cell + 0.5);
      // A few pale petals where the lantern has been.
      if (seen && hash01(x * 3, y * 5) > 0.72) {
        const c = cellCenter(geo, x, y);
        ctx.fillStyle = 'rgba(255,214,170,0.5)';
        ctx.beginPath();
        ctx.arc(c.x + (hash01(x, y) - 0.5) * geo.cell * 0.5,
                c.y + (hash01(y, x) - 0.5) * geo.cell * 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function hedgeSegment(ctx, x1, y1, x2, y2, cell, seedA, seedB) {
  const w = Math.max(5, cell * 0.34);
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.hedgeDark;
  ctx.lineWidth = w + 3;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = PALETTE.hedge;
  ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = PALETTE.hedgeLight;
  ctx.lineWidth = w * 0.45;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - w * 0.14); ctx.lineTo(x2, y2 - w * 0.14);
  ctx.stroke();
  // Leaf speckle: fixed dots so the hedge never shimmers.
  const steps = 3;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const lx = x1 + (x2 - x1) * t + (hash01(seedA + i, seedB) - 0.5) * w * 0.7;
    const ly = y1 + (y2 - y1) * t + (hash01(seedB + i, seedA) - 0.5) * w * 0.7;
    ctx.fillStyle = hash01(seedA, seedB + i) > 0.5 ? PALETTE.hedgeTip : PALETTE.hedgeLight;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(lx, ly, Math.max(1.4, w * 0.13), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawHedges(ctx, game, geo) {
  const { maze } = game;
  const { cell } = geo;
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < maze.size; x++) {
      const walls = maze.cells[y][x].walls;
      const left = geo.x + x * cell;
      const top = geo.y + y * cell;
      if (walls.n) hedgeSegment(ctx, left, top, left + cell, top, cell, x * 7, y * 11);
      if (walls.w) hedgeSegment(ctx, left, top, left, top + cell, cell, x * 13, y * 3);
      if (x === maze.size - 1 && walls.e) {
        hedgeSegment(ctx, left + cell, top, left + cell, top + cell, cell, x * 17, y * 5);
      }
      if (y === maze.size - 1 && walls.s) {
        hedgeSegment(ctx, left, top + cell, left + cell, top + cell, cell, x * 19, y * 23);
      }
    }
  }
}

function drawTrail(ctx, game, geo) {
  const trail = game.trail.slice(-90);
  ctx.fillStyle = 'rgba(255,184,77,0.42)';
  for (let i = 1; i < trail.length; i++) {
    const c = cellCenter(geo, trail[i].x, trail[i].y);
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(2, geo.cell * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHintPath(ctx, game, geo) {
  if (!game.hintPath || game.now > game.hintUntil) return;
  const fade = Math.min(1, (game.hintUntil - game.now) / 0.6);
  game.hintPath.forEach((step, i) => {
    const c = cellCenter(geo, step.x, step.y);
    const pulse = 0.6 + 0.4 * Math.sin(game.now * 6 - i * 0.7);
    ctx.globalAlpha = fade * pulse;
    ctx.fillStyle = PALETTE.seed;
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(2.5, geo.cell * 0.11), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

export function drawStar(ctx, x, y, r, rot, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSeeds(ctx, game, geo) {
  for (const seed of game.maze.seeds) {
    if (seed.taken) continue;
    const c = cellCenter(geo, seed.x, seed.y);
    const bob = Math.sin(game.now * 2.4 + seed.x) * geo.cell * 0.06;
    const glow = ctx.createRadialGradient(c.x, c.y + bob, 0, c.x, c.y + bob, geo.cell * 0.85);
    glow.addColorStop(0, 'rgba(255,224,102,0.55)');
    glow.addColorStop(1, 'rgba(255,224,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, geo.cell * 0.85, 0, Math.PI * 2);
    ctx.fill();
    drawStar(ctx, c.x, c.y + bob, geo.cell * 0.34, game.now * 0.9, PALETTE.seed);
    ctx.strokeStyle = 'rgba(255,224,102,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, geo.cell * (0.42 + 0.05 * Math.sin(game.now * 3)), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function tag(ctx, x, y, text, bg, fg) {
  ctx.font = '700 13px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = bg;
  roundRect(ctx, x - w / 2, y - 11, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

function drawGate(ctx, game, geo) {
  const exit = game.maze.exit;
  const c = cellCenter(geo, exit.x, exit.y);
  const cell = geo.cell;
  const open = game.gateOpen;
  // Beacon of moonlight so the way out is findable from anywhere.
  const beam = ctx.createLinearGradient(0, c.y - cell * 3.2, 0, c.y);
  beam.addColorStop(0, 'rgba(127,196,255,0)');
  beam.addColorStop(1, open ? 'rgba(127,196,255,0.5)' : 'rgba(127,196,255,0.28)');
  ctx.fillStyle = beam;
  ctx.fillRect(c.x - cell * 0.34, c.y - cell * 3.2, cell * 0.68, cell * 3.2);
  const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, cell * 1.5);
  glow.addColorStop(0, open ? 'rgba(207,232,255,0.75)' : 'rgba(127,196,255,0.4)');
  glow.addColorStop(1, 'rgba(127,196,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, cell * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Stone arch with a crescent moon.
  ctx.strokeStyle = '#8fa3d9';
  ctx.lineWidth = Math.max(4, cell * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x - cell * 0.34, c.y + cell * 0.42);
  ctx.lineTo(c.x - cell * 0.34, c.y - cell * 0.1);
  ctx.arc(c.x, c.y - cell * 0.1, cell * 0.34, Math.PI, 0);
  ctx.lineTo(c.x + cell * 0.34, c.y + cell * 0.42);
  ctx.stroke();
  ctx.fillStyle = open ? '#ffffff' : PALETTE.moon;
  ctx.beginPath();
  ctx.arc(c.x, c.y - cell * 0.08, cell * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(53,66,113,0.9)';
  ctx.beginPath();
  ctx.arc(c.x + cell * 0.1, c.y - cell * 0.15, cell * 0.16, 0, Math.PI * 2);
  ctx.fill();
  if (!open) {
    // Chains across the arch until the star-seeds are gathered.
    ctx.strokeStyle = '#c8d2f2';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(c.x - cell * 0.36, c.y + cell * 0.05);
    ctx.lineTo(c.x + cell * 0.36, c.y + cell * 0.32);
    ctx.moveTo(c.x + cell * 0.36, c.y + cell * 0.05);
    ctx.lineTo(c.x - cell * 0.36, c.y + cell * 0.32);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  tag(ctx, c.x - cell * 0.35, c.y + cell * 0.98, open ? 'EXIT — OPEN' : 'EXIT', '#1d3a6e', PALETTE.moon);
}

function drawStart(ctx, game, geo) {
  const start = game.maze.start;
  const c = cellCenter(geo, start.x, start.y);
  ctx.fillStyle = 'rgba(255,184,77,0.25)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + geo.cell * 0.22, geo.cell * 0.36, geo.cell * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  tag(ctx, c.x + geo.cell * 1.08, c.y - geo.cell * 0.58, 'START', 'rgba(90,58,20,0.92)', PALETTE.amberHot);
}

export function drawFox(ctx, game, geo) {
  const fox = game.fox;
  const c = cellCenter(geo, fox.px, fox.py);
  const s = geo.cell;
  const bobY = -fox.bob * s * 0.09;
  // Lantern light pooling around her.
  const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, s * 2.1);
  glow.addColorStop(0, 'rgba(255,184,77,0.42)');
  glow.addColorStop(1, 'rgba(255,184,77,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, s * 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(c.x, c.y + bobY);
  ctx.scale(fox.facing, 1);
  const u = s / 33; // unit so the fox scales with the hedge
  // Tail, cream-tipped.
  ctx.fillStyle = PALETTE.fox;
  ctx.beginPath();
  ctx.ellipse(-13 * u, 9 * u, 10 * u, 5.5 * u, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.foxCream;
  ctx.beginPath();
  ctx.ellipse(-19 * u, 5 * u, 5 * u, 3.6 * u, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body.
  ctx.fillStyle = '#e56b2d';
  ctx.beginPath();
  ctx.moveTo(-9 * u, 15 * u);
  ctx.quadraticCurveTo(-11 * u, -4 * u, 0, -6 * u);
  ctx.quadraticCurveTo(11 * u, -4 * u, 9 * u, 15 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.foxCream;
  ctx.beginPath();
  ctx.ellipse(1 * u, 8 * u, 5.5 * u, 7 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears with dark tips.
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.moveTo(side * 3 * u, -15 * u);
    ctx.lineTo(side * 8 * u, -25 * u);
    ctx.lineTo(side * 10 * u, -12 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a3b1e';
    ctx.beginPath();
    ctx.moveTo(side * 6.4 * u, -20.5 * u);
    ctx.lineTo(side * 8 * u, -25 * u);
    ctx.lineTo(side * 9.2 * u, -17 * u);
    ctx.closePath();
    ctx.fill();
  }
  // Head and muzzle.
  ctx.fillStyle = PALETTE.fox;
  ctx.beginPath();
  ctx.arc(0, -11 * u, 10 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.foxCream;
  ctx.beginPath();
  ctx.ellipse(4 * u, -6.5 * u, 6.5 * u, 4.6 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33241c';
  ctx.beginPath();
  ctx.arc(9.5 * u, -8 * u, 1.9 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3.5 * u, -13 * u, 1.8 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(4.1 * u, -13.7 * u, 0.7 * u, 0, Math.PI * 2);
  ctx.fill();
  // The lantern, held out ahead.
  const lx = 15 * u;
  const ly = 4 * u + Math.sin(game.now * 3.1) * 1.2 * u;
  const lampGlow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 15 * u);
  lampGlow.addColorStop(0, 'rgba(255,217,138,0.9)');
  lampGlow.addColorStop(1, 'rgba(255,184,77,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(lx, ly, 15 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a3a14';
  ctx.lineWidth = 1.8 * u;
  ctx.strokeRect(lx - 4 * u, ly - 5 * u, 8 * u, 10 * u);
  ctx.fillStyle = PALETTE.amberHot;
  ctx.fillRect(lx - 2.8 * u, ly - 3.6 * u, 5.6 * u, 7.2 * u);
  ctx.restore();
}

function drawFireflies(ctx, game, geo) {
  for (let i = 0; i < 42; i++) {
    const baseX = geo.x + hash01(i, 31) * geo.inner;
    const baseY = geo.y + hash01(i, 37) * geo.inner;
    const x = baseX + Math.sin(game.now * 0.6 + i * 2.3) * 16;
    const y = baseY + Math.cos(game.now * 0.5 + i * 1.9) * 12;
    const glow = 0.25 + 0.75 * Math.abs(Math.sin(game.now * 1.4 + i));
    ctx.globalAlpha = glow * 0.85;
    ctx.fillStyle = PALETTE.seed;
    ctx.beginPath();
    ctx.arc(x, y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawBoard(ctx, game) {
  const geo = boardGeometry(game.maze);
  // Panel behind the hedge.
  ctx.fillStyle = 'rgba(13,20,48,0.92)';
  roundRect(ctx, BOARD.x, BOARD.y, BOARD.size, BOARD.size, 22);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  roundRect(ctx, BOARD.x + 6, BOARD.y + 6, BOARD.size - 12, BOARD.size - 12, 18);
  ctx.clip();
  drawFloor(ctx, game, geo);
  drawTrail(ctx, game, geo);
  drawHintPath(ctx, game, geo);
  drawSeeds(ctx, game, geo);
  drawHedges(ctx, game, geo);
  drawStart(ctx, game, geo);
  drawGate(ctx, game, geo);
  drawFox(ctx, game, geo);
  drawFireflies(ctx, game, geo);
  ctx.restore();
  return geo;
}
