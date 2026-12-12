// state.js — one run of Lanterndeep: where the fox stands, what the map
// has filled in, the clock, the move count, and walking itself.

import { STEP_SECONDS, HINT_SECONDS, HINT_PENALTY, levelSpec } from './config.js';
import { generateMaze, findPath, cellKey, neighbours } from './maze.js';

export function createGame() {
  return {
    phase: 'title', // title | playing | paused | complete
    difficulty: 'keeper',
    levelIndex: 0,
    seed: 20261212,
    spec: null,
    maze: null,
    fox: { x: 0, y: 0, px: 0, py: 0, facing: 1, bob: 0 },
    walkQueue: [],
    stepFrom: null,
    stepTo: null,
    stepT: 1,
    explored: new Set(),
    trail: [],
    seedsHeld: 0,
    gateOpen: false,
    moves: 0,
    seconds: 0,
    started: false,
    hintsLeft: 0,
    hintPath: null,
    hintUntil: 0,
    message: '',
    messageUntil: 0,
    now: 0,
    buttons: [],
    hover: null,
    stars: 0,
    muted: false,
    totalSeconds: 0,
    totalMoves: 0,
    onEvent: null, // main.js hooks sound + status announcements here
  };
}

export function startLevel(game, levelIndex, seed) {
  game.levelIndex = levelIndex;
  game.seed = seed;
  game.spec = levelSpec(levelIndex, game.difficulty);
  game.maze = generateMaze(game.spec, seed + levelIndex * 7919);
  const start = game.maze.start;
  game.fox = { x: start.x, y: start.y, px: start.x, py: start.y, facing: 1, bob: 0 };
  game.walkQueue = [];
  game.stepFrom = null;
  game.stepTo = null;
  game.stepT = 1;
  game.explored = new Set();
  game.trail = [{ x: start.x, y: start.y }];
  game.seedsHeld = 0;
  game.gateOpen = false;
  game.moves = 0;
  game.seconds = 0;
  game.started = false;
  game.hintsLeft = game.spec.hints;
  game.hintPath = null;
  game.stars = 0;
  reveal(game, start.x, start.y);
  say(game, 'Gather ' + game.spec.seeds + ' star-seeds, then open the Moon Gate.');
  game.phase = 'playing';
}

// The map fills as you go: a cell and the corridors touching it are inked
// in the moment the lantern reaches them.
export function reveal(game, x, y) {
  game.explored.add(cellKey(x, y));
  for (const next of neighbours(game.maze, x, y)) {
    game.explored.add(cellKey(next.x, next.y));
  }
}

export function say(game, text, seconds = 4) {
  game.message = text;
  game.messageUntil = game.now + seconds;
  if (game.onEvent) game.onEvent('say', text);
}

function emit(game, kind, detail) {
  if (game.onEvent) game.onEvent(kind, detail);
}

// Queue a walk: a single step for the keys, a whole route for a click.
export function queueStep(game, dx, dy) {
  if (game.phase !== 'playing') return;
  const at = game.stepTo ?? game.fox;
  const cell = game.maze.cells[at.y][at.x];
  const wall = dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : 'n';
  if (cell.walls[wall]) {
    emit(game, 'bump');
    return;
  }
  game.walkQueue = [{ x: at.x + dx, y: at.y + dy }];
}

export function queueWalkTo(game, target) {
  if (game.phase !== 'playing') return;
  const at = game.stepTo ?? game.fox;
  const path = findPath(game.maze, at, target);
  if (!path || path.length < 2) return;
  game.walkQueue = path.slice(1);
  emit(game, 'click');
}

// A firefly shows the next stretch of the honest route — to the nearest
// ungathered seed, or to the gate once the seeds are held — for a price.
export function useHint(game) {
  if (game.phase !== 'playing' || game.hintsLeft <= 0) return;
  const targets = game.gateOpen
    ? [game.maze.exit]
    : game.maze.seeds.filter((s) => !s.taken);
  let best = null;
  for (const target of targets) {
    const path = findPath(game.maze, game.fox, target);
    if (path && (!best || path.length < best.length)) best = path;
  }
  if (!best) return;
  game.hintsLeft -= 1;
  game.seconds += HINT_PENALTY;
  game.hintPath = best;
  game.hintUntil = game.now + HINT_SECONDS;
  say(game, 'The fireflies show the way. (+' + HINT_PENALTY + 's)');
  emit(game, 'hint');
}

function arrive(game, x, y) {
  game.fox.x = x;
  game.fox.y = y;
  game.moves += 1;
  game.started = true;
  game.trail.push({ x, y });
  reveal(game, x, y);
  emit(game, 'step', game.moves);

  for (const seed of game.maze.seeds) {
    if (!seed.taken && seed.x === x && seed.y === y) {
      seed.taken = true;
      game.seedsHeld += 1;
      emit(game, 'seed', game.seedsHeld);
      if (game.seedsHeld >= game.spec.seeds && !game.gateOpen) {
        game.gateOpen = true;
        say(game, 'The Moon Gate swings open — run for the moonlight!');
        emit(game, 'gate');
      } else {
        say(game, 'Star-seed gathered: ' + game.seedsHeld + ' of ' + game.spec.seeds + '.');
      }
    }
  }

  if (x === game.maze.exit.x && y === game.maze.exit.y) {
    if (game.gateOpen) {
      finishLevel(game);
    } else {
      say(game, 'The Moon Gate is chained. It wants ' + game.spec.seeds + ' star-seeds.');
      emit(game, 'locked');
    }
  }
}

function finishLevel(game) {
  game.phase = 'complete';
  game.walkQueue = [];
  const par = game.maze.par;
  game.stars = game.moves <= par * 1.15 ? 3 : game.moves <= par * 1.6 ? 2 : 1;
  game.totalSeconds += game.seconds;
  game.totalMoves += game.moves;
  emit(game, 'win', game.stars);
}

export function update(game, dt) {
  game.now += dt;
  if (game.phase !== 'playing') return;
  if (game.started) game.seconds += dt;

  if (!game.stepTo && game.walkQueue.length) {
    game.stepFrom = { x: game.fox.x, y: game.fox.y };
    game.stepTo = game.walkQueue.shift();
    game.stepT = 0;
    if (game.stepTo.x !== game.stepFrom.x) {
      game.fox.facing = game.stepTo.x > game.stepFrom.x ? 1 : -1;
    }
  }
  if (game.stepTo) {
    game.stepT = Math.min(1, game.stepT + dt / STEP_SECONDS);
    const t = game.stepT;
    const ease = t * t * (3 - 2 * t);
    game.fox.px = game.stepFrom.x + (game.stepTo.x - game.stepFrom.x) * ease;
    game.fox.py = game.stepFrom.y + (game.stepTo.y - game.stepFrom.y) * ease;
    game.fox.bob = Math.sin(t * Math.PI);
    if (game.stepT >= 1) {
      const { x, y } = game.stepTo;
      game.stepFrom = null;
      game.stepTo = null;
      game.fox.bob = 0;
      arrive(game, x, y);
    }
  } else {
    game.fox.px = game.fox.x;
    game.fox.py = game.fox.y;
  }
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const tenths = Math.floor((seconds - whole) * 10);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + tenths;
}
