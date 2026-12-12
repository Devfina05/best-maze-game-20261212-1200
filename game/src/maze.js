// maze.js — growing the hedge: recursive-backtracker carving, braiding
// dead ends into loops, placing star-seeds off the true path, and the
// breadth-first searches behind click-to-walk, hints and par.

import { makeRng, rngInt, shuffle } from './random.js';

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function cellKey(x, y) {
  return x + ',' + y;
}

function blankGrid(size) {
  const cells = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      row.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
    cells.push(row);
  }
  return cells;
}

function carve(cells, size, rng) {
  const stack = [{ x: 0, y: size - 1 }];
  cells[size - 1][0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < size && ny < size && !cells[ny][nx].seen;
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const dir = options[rngInt(rng, options.length)];
    const nx = cur.x + dir.dx;
    const ny = cur.y + dir.dy;
    cells[cur.y][cur.x].walls[dir.wall] = false;
    cells[ny][nx].walls[dir.opposite] = false;
    cells[ny][nx].seen = true;
    stack.push({ x: nx, y: ny });
  }
}

// Knock through a share of dead ends so a wrong turn can still loop home
// instead of always forcing a full backtrack.
function braid(cells, size, rng, share) {
  const deadEnds = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const open = DIRS.filter((d) => !cells[y][x].walls[d.wall]).length;
      if (open === 1) deadEnds.push({ x, y });
    }
  }
  shuffle(rng, deadEnds);
  const count = Math.floor(deadEnds.length * share);
  for (let i = 0; i < count; i++) {
    const { x, y } = deadEnds[i];
    const closed = DIRS.filter((d) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      return cells[y][x].walls[d.wall] && nx >= 0 && ny >= 0 && nx < size && ny < size;
    });
    if (!closed.length) continue;
    const dir = closed[rngInt(rng, closed.length)];
    cells[y][x].walls[dir.wall] = false;
    cells[y + dir.dy][x + dir.dx].walls[dir.opposite] = false;
  }
}

export function neighbours(maze, x, y) {
  const out = [];
  for (const dir of DIRS) {
    if (!maze.cells[y][x].walls[dir.wall]) {
      out.push({ x: x + dir.dx, y: y + dir.dy, dir });
    }
  }
  return out;
}

// Breadth-first path from a to b, inclusive of both ends, or null.
export function findPath(maze, from, to) {
  const prev = new Map();
  const queue = [{ x: from.x, y: from.y }];
  prev.set(cellKey(from.x, from.y), null);
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const next of neighbours(maze, cur.x, cur.y)) {
      const key = cellKey(next.x, next.y);
      if (!prev.has(key)) {
        prev.set(key, cur);
        queue.push(next);
      }
    }
  }
  if (!prev.has(cellKey(to.x, to.y))) return null;
  const path = [];
  let cur = { x: to.x, y: to.y };
  while (cur) {
    path.push(cur);
    cur = prev.get(cellKey(cur.x, cur.y));
  }
  return path.reverse();
}

export function distance(maze, from, to) {
  const path = findPath(maze, from, to);
  return path ? path.length - 1 : Infinity;
}

// Par: the shortest honest run — every star-seed, then the gate — found
// by trying each order of seeds (there are never more than four).
export function computePar(maze) {
  const stops = maze.seeds;
  const orders = permutations(stops.map((_, i) => i));
  let best = Infinity;
  for (const order of orders) {
    let total = 0;
    let at = maze.start;
    for (const i of order) {
      total += distance(maze, at, stops[i]);
      at = stops[i];
    }
    total += distance(maze, at, maze.exit);
    if (total < best) best = total;
  }
  return best;
}

function permutations(list) {
  if (list.length <= 1) return [list];
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const rest = [...list.slice(0, i), ...list.slice(i + 1)];
    for (const tail of permutations(rest)) out.push([list[i], ...tail]);
  }
  return out;
}

// Star-seeds hide in dead ends and far corners, away from the start, the
// gate and each other, so gathering them is a real route decision.
function placeSeeds(maze, rng, count) {
  const { size, cells, start, exit } = maze;
  const candidates = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
      const open = DIRS.filter((d) => !cells[y][x].walls[d.wall]).length;
      const far = distance(maze, start, { x, y });
      candidates.push({ x, y, score: -Math.abs(far - size * 2.1) * 0.8 + (open === 1 ? size * 0.5 : 0) + rng() * size * 0.5 });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const seeds = [];
  for (const cand of candidates) {
    if (seeds.length >= count) break;
    const spaced = seeds.every((s) => Math.abs(s.x - cand.x) + Math.abs(s.y - cand.y) >= size * 0.45);
    if (spaced) seeds.push({ x: cand.x, y: cand.y, taken: false });
  }
  // Relax spacing if the hedge is small and the seeds would not fit.
  for (const cand of candidates) {
    if (seeds.length >= count) break;
    if (!seeds.some((s) => s.x === cand.x && s.y === cand.y)) {
      seeds.push({ x: cand.x, y: cand.y, taken: false });
    }
  }
  return seeds;
}

export function generateMaze(spec, seed) {
  const rng = makeRng(seed);
  const size = spec.size;
  const cells = blankGrid(size);
  carve(cells, size, rng);
  braid(cells, size, rng, spec.braid);
  const maze = {
    size,
    cells,
    start: { x: 0, y: size - 1 },
    exit: { x: size - 1, y: 0 },
    seeds: [],
    par: 0,
  };
  maze.seeds = placeSeeds(maze, rng, spec.seeds);
  maze.par = computePar(maze);
  return maze;
}
