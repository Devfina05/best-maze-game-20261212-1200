// shots.js — deterministic staging for the entry screenshots (?shot=…).
// Each scene walks the fox along the honest route so the map, the trail,
// the seeds and the clock all show a real run in progress.

import { startLevel, reveal } from './state.js';
import { findPath } from './maze.js';

// Walk a route cell by cell without animation, collecting seeds on the way.
function walkRoute(game, route) {
  for (const step of route) {
    game.fox.x = step.x;
    game.fox.y = step.y;
    game.fox.px = step.x;
    game.fox.py = step.y;
    game.moves += 1;
    game.trail.push({ x: step.x, y: step.y });
    reveal(game, step.x, step.y);
    for (const seed of game.maze.seeds) {
      if (!seed.taken && seed.x === step.x && seed.y === step.y) {
        seed.taken = true;
        game.seedsHeld += 1;
      }
    }
  }
  game.gateOpen = game.seedsHeld >= game.spec.seeds;
  game.started = true;
}

function routeThrough(game, stops) {
  const route = [];
  let at = game.maze.start;
  for (const stop of stops) {
    const leg = findPath(game.maze, at, stop);
    if (leg) route.push(...leg.slice(1));
    at = stop;
  }
  return route;
}

export function stageShot(game, name) {
  game.now = 12.4; // fixed twinkle, fixed fireflies
  if (name === 'title') {
    game.difficulty = 'keeper';
    startLevel(game, 0, 20261212);
    game.phase = 'title';
    game.message = '';
    return true;
  }
  if (name === 'play') {
    // Mid-run on level 3: two seeds held, map half inked, clock running.
    game.difficulty = 'keeper';
    startLevel(game, 2, 20261212);
    const seeds = [...game.maze.seeds];
    const route = routeThrough(game, [seeds[0], seeds[1]]);
    const extra = findPath(game.maze, seeds[1], seeds[2]) ?? [];
    walkRoute(game, [...route, ...extra.slice(1, Math.max(1, Math.min(14, extra.length - 2)))]);
    game.seconds = 83.4;
    game.hintsLeft = 2;
    game.hintPath = findPath(game.maze, game.fox, seeds[2]);
    game.hintUntil = game.now + 3;
    game.message = 'Star-seed gathered: ' + game.seedsHeld + ' of 3.';
    game.messageUntil = game.now + 4;
    return true;
  }
  if (name === 'deep') {
    // Deepwood, level 8: a vast hedge, one seed held, long way home.
    game.difficulty = 'deepwood';
    startLevel(game, 7, 20261212);
    const seeds = [...game.maze.seeds];
    const route = routeThrough(game, [seeds[0], seeds[1], seeds[2]]);
    const extra = findPath(game.maze, seeds[2], seeds[3]) ?? [];
    walkRoute(game, [...route, ...extra.slice(1, Math.max(1, Math.min(6, extra.length - 2)))]);
    game.seconds = 167.8;
    game.hintsLeft = 1;
    game.message = 'The gate is chained — ' + game.seedsHeld + ' of 4 seeds.';
    game.messageUntil = game.now + 4;
    return true;
  }
  if (name === 'complete') {
    game.difficulty = 'keeper';
    startLevel(game, 1, 20261212);
    const route = routeThrough(game, [...game.maze.seeds, game.maze.exit]);
    walkRoute(game, route);
    game.seconds = 64.2;
    game.moves = Math.round(game.maze.par * 1.08);
    game.stars = 3;
    game.phase = 'complete';
    game.message = '';
    return true;
  }
  return false;
}
