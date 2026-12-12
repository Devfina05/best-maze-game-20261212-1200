// audio.js — every sound Lanterndeep makes, synthesised with WebAudio:
// soft hedge footsteps, seed chimes, the gate chord, the win arpeggio.
// No audio files, nothing loaded.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, { type = 'sine', at = 0, dur = 0.18, gain = 0.16, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A quiet night pad under the run, started on the first interaction.
let padStarted = false;
export function startAmbience() {
  if (!ctx || padStarted) return;
  padStarted = true;
  for (const freq of [196, 294, 392]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.012;
    lfo.frequency.value = 0.07 + freq / 4000;
    lfoGain.gain.value = 0.006;
    lfo.connect(lfoGain).connect(gain.gain);
    osc.connect(gain).connect(master);
    osc.start();
    lfo.start();
  }
}

const SEED_NOTES = [880, 1046.5, 1318.5, 1568];

export const sounds = {
  step(moves) {
    tone(moves % 2 ? 210 : 185, { type: 'triangle', dur: 0.07, gain: 0.05 });
  },
  bump() {
    tone(96, { type: 'sine', dur: 0.12, gain: 0.12, slide: -40 });
  },
  click() {
    tone(660, { type: 'triangle', dur: 0.06, gain: 0.06 });
  },
  seed(held) {
    const base = SEED_NOTES[Math.min(held - 1, SEED_NOTES.length - 1)];
    tone(base, { dur: 0.35, gain: 0.16 });
    tone(base * 1.5, { at: 0.07, dur: 0.4, gain: 0.1 });
  },
  gate() {
    for (const [i, freq] of [523.25, 659.25, 783.99, 1046.5].entries()) {
      tone(freq, { at: i * 0.09, dur: 0.7, gain: 0.13 });
    }
  },
  locked() {
    tone(220, { type: 'square', dur: 0.1, gain: 0.04 });
    tone(196, { type: 'square', at: 0.11, dur: 0.14, gain: 0.04 });
  },
  hint() {
    tone(1174.7, { dur: 0.25, gain: 0.08 });
    tone(1568, { at: 0.08, dur: 0.3, gain: 0.06 });
  },
  win() {
    for (const [i, freq] of [659.25, 783.99, 987.77, 1318.5, 1568].entries()) {
      tone(freq, { at: i * 0.11, dur: 0.8, gain: 0.14 });
    }
    tone(261.6, { dur: 1.1, gain: 0.08 });
  },
};
