// config.js — Lanterndeep's board geometry, palette, difficulties and levels.

export const VIEW = { w: 1280, h: 800 };

// The hedge board (left) and the keeper's ledger (right sidebar).
export const BOARD = { x: 34, y: 34, size: 732 };
export const SIDE = { x: 798, w: 448 };

// Night-garden palette: indigo dark, teal hedges, amber lantern light,
// moon-pale exit. Explored ground warms up; unseen ground stays cool.
export const PALETTE = {
  nightTop: '#141c42',
  nightBottom: '#0a0f24',
  panel: '#111936',
  panelEdge: '#2b3a6e',
  ink: '#eef1ff',
  dim: '#9aa7d4',
  faint: '#64719f',
  floorSeenA: '#2b3460',
  floorSeenB: '#242d52',
  floorWarmA: '#6b5a8e',
  floorWarmB: '#5f4f80',
  hedgeDark: '#0e4d3f',
  hedge: '#177a5c',
  hedgeLight: '#2fae7d',
  hedgeTip: '#7fe3b0',
  amber: '#ffb84d',
  amberHot: '#ffd98a',
  seed: '#ffe066',
  moon: '#cfe8ff',
  moonGlow: '#7fc4ff',
  fox: '#ff8c42',
  foxCream: '#fff1dc',
  rose: '#ff7d9c',
  good: '#5eeaa0',
};

// Three ways in: board size, star-seeds the gate demands, firefly hints,
// and how many dead ends the gardener braids into loops.
export const DIFFICULTIES = {
  wanderer: { key: 'wanderer', name: 'Wanderer', sizeDelta: -2, seeds: 2, hints: 5, braid: 0.30 },
  keeper:   { key: 'keeper',   name: 'Keeper',   sizeDelta: 0,  seeds: 3, hints: 3, braid: 0.20 },
  deepwood: { key: 'deepwood', name: 'Deepwood', sizeDelta: 4,  seeds: 4, hints: 2, braid: 0.10 },
};

// Ten named hedges; each is two cells wider than the last, and the
// gardener braids fewer escape loops the deeper you go.
export const LEVELS = [
  { name: 'The First Hedge',   size: 13 },
  { name: 'Firefly Hollow',    size: 15 },
  { name: 'The Sunken Steps',  size: 15 },
  { name: 'Bramble Court',     size: 17 },
  { name: 'The Listening Wall', size: 17 },
  { name: 'Owlweather',        size: 19 },
  { name: 'The Long Dark Row', size: 19 },
  { name: 'Thornchapel',       size: 21 },
  { name: 'The Drowned Arcade', size: 23 },
  { name: 'Heart of the Deep', size: 25 },
];

// One cell of walking, in seconds; brisk enough to feel answered at once.
export const STEP_SECONDS = 0.13;
// A firefly hint lights the way for this long, and costs this much time.
export const HINT_SECONDS = 3.2;
export const HINT_PENALTY = 10;

export function levelSpec(levelIndex, difficultyKey) {
  const level = LEVELS[Math.min(levelIndex, LEVELS.length - 1)];
  const diff = DIFFICULTIES[difficultyKey];
  const size = Math.max(9, level.size + diff.sizeDelta);
  return {
    index: levelIndex,
    name: level.name,
    size,
    seeds: diff.seeds,
    hints: diff.hints,
    braid: Math.max(0.02, diff.braid - levelIndex * 0.008),
  };
}
