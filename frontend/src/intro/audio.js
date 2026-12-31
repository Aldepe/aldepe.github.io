// Sound, made in the browser with no audio files: a slow lo-fi jazz loop and
// soft effects. It is on by default; browsers only let it start after the
// visitor's first click, touch or key. Turning it off is remembered.

import { readSaved, save } from '../saved.js';

const KEY = 'aldepe.sound';
let ctx = null;
let master = null;
let musicGain = null;
let musicTimer = 0;
export const sound = { on: readSaved(KEY) !== 'off' };

/** Gets it ready, which can take a third of a second. The intro does it while it loads, so the first press does not stop. */
export function prepareSound() {
  if (sound.on && !ctx) setup();
}

function setup() {
  ctx = new AudioContext();
  // Everything goes through a warm low-pass and a gentle compressor, so nothing sounds sharp.
  const warm = ctx.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 3200;
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -24;
  glue.ratio.value = 3;
  master = ctx.createGain();
  master.gain.value = 0.6;
  master.connect(warm).connect(glue).connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.0001;
  musicGain.connect(master);
}

/** A soft note: rounded attack and a long fade. */
function tone(freq, start, length, { type = 'sine', volume = 0.1, to = null, attack = 0.015, out = master } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (to) o.frequency.exponentialRampToValueAtTime(to, start + length);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(volume, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  o.connect(g).connect(out);
  o.start(start);
  o.stop(start + length + 0.05);
}

let noiseBuffer = null;
function noise(start, length, { volume = 0.05, from = 1200, to = null, q = 0.7, type = 'lowpass', out = master } = {}) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, start);
  if (to) f.frequency.exponentialRampToValueAtTime(to, start + length);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(volume, start + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  src.connect(f).connect(g).connect(out);
  src.start(start, Math.random() * 1.5);
  src.stop(start + length + 0.05);
}

const note = (n) => 440 * 2 ** ((n - 69) / 12);

// An original loop in F: Gm9, C13, Fmaj9, Dm9, the usual jazz turn.
const CHORDS = [
  { bass: 43, keys: [58, 62, 65, 69] },
  { bass: 36, keys: [58, 64, 67, 69] },
  { bass: 41, keys: [57, 60, 64, 67] },
  { bass: 38, keys: [60, 64, 65, 69] },
];
// A few lazy notes on top, from the F major pentatonic. 0 is a rest.
const MELODY = [0, 72, 0, 74, 0, 0, 77, 0, 76, 0, 74, 0, 0, 72, 0, 0];

/** Soft electric piano: two sines, a little apart, with a slow wobble. */
function piano(n, start, length, volume) {
  tone(note(n), start, length, { volume, attack: 0.03, out: musicGain });
  tone(note(n) * 2.002, start, length * 0.5, { volume: volume * 0.25, attack: 0.03, out: musicGain });
}

function startMusic() {
  const beat = 60 / 74;
  const swing = beat * 0.16;
  let i = 0; // eighth notes
  let next = ctx.currentTime + 0.1;
  const plan = () => {
    while (next < ctx.currentTime + 0.4) {
      const bar = Math.floor(i / 8);
      const chord = CHORDS[bar % 4];
      const inBar = i % 8;
      const at = next + (i % 2 ? swing : 0);
      // Chords, gently strummed on the first beat and touched again later.
      if (inBar === 0) chord.keys.forEach((k, j) => piano(k, at + j * 0.025, beat * 3.6, 0.05));
      if (inBar === 5) chord.keys.slice(1).forEach((k, j) => piano(k, at + j * 0.02, beat * 1.4, 0.025));
      // Round bass.
      if (inBar === 0) tone(note(chord.bass), at, beat * 1.8, { volume: 0.16, attack: 0.02, out: musicGain });
      if (inBar === 6) tone(note(chord.bass + 7), at, beat * 0.9, { volume: 0.1, attack: 0.02, out: musicGain });
      // Dusty drums: soft kick, brushed snare, quiet hats.
      if (inBar === 0 || inBar === 5) tone(110, at, 0.35, { volume: 0.22, to: 42, attack: 0.004, out: musicGain });
      if (inBar === 2 || inBar === 6) noise(at, 0.18, { volume: 0.05, from: 1800, q: 0.6, out: musicGain });
      noise(at, 0.05, { volume: inBar % 2 ? 0.008 : 0.014, from: 6000, type: 'highpass', out: musicGain });
      // The melody plays every other time round.
      const m = MELODY[(i >> 1) % 16];
      if (i % 2 === 0 && m && bar % 8 >= 4) tone(note(m), at, beat * 1.5, { volume: 0.035, attack: 0.04, out: musicGain });
      // Crackle of an old record.
      if (Math.random() < 0.35) noise(at + Math.random() * beat * 0.5, 0.01, { volume: 0.01 + Math.random() * 0.012, from: 3000, type: 'bandpass', q: 1.5, out: musicGain });
      next += beat / 2;
      i++;
    }
  };
  plan();
  musicTimer = setInterval(plan, 120);
  musicGain.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5);
}

function start() {
  if (!ctx) setup();
  ctx.resume();
  if (!musicTimer) startMusic();
}

/** Starts the sound on the first click, touch or key, if it is on. */
export function armSound() {
  const first = () => {
    window.removeEventListener('pointerdown', first, true);
    window.removeEventListener('keydown', first, true);
    if (sound.on) start();
  };
  window.addEventListener('pointerdown', first, true);
  window.addEventListener('keydown', first, true);
}

/** Turns sound on or off. Must be called from a click or a key. */
export function toggleSound() {
  sound.on = !sound.on;
  save(KEY, sound.on ? 'on' : 'off');
  if (sound.on) {
    start();
    play('chime');
  } else if (ctx) {
    clearInterval(musicTimer);
    musicTimer = 0;
    musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    setTimeout(() => !sound.on && ctx.suspend(), 300);
  }
  return sound.on;
}

/** The effects, all soft: round notes and muffled noises. */
export function play(name) {
  if (!sound.on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  switch (name) {
    case 'key':
      noise(t, 0.025, { volume: 0.025, from: 1400 + Math.random() * 400 });
      break;
    case 'chime':
      tone(note(81), t, 0.6, { volume: 0.05 });
      tone(note(88), t + 0.09, 0.9, { volume: 0.04 });
      break;
    case 'roll':
      for (let i = 0; i < 5; i++) tone(320 + Math.random() * 80, t + i * 0.1 + Math.random() * 0.03, 0.06, { type: 'triangle', volume: 0.04 - i * 0.006, attack: 0.003 });
      break;
    case 'crit':
      [65, 69, 72, 76, 79].forEach((n, i) => tone(note(n), t + i * 0.09, 1.2, { volume: 0.045 }));
      break;
    case 'fail':
      tone(note(64), t, 0.6, { volume: 0.05 });
      tone(note(60), t + 0.3, 0.9, { volume: 0.05 });
      break;
    case 'sneeze':
      noise(t, 0.25, { volume: 0.04, from: 700, to: 1500 });
      break;
    case 'sip':
      noise(t, 0.5, { volume: 0.03, from: 400, to: 700, type: 'bandpass', q: 3 });
      break;
    case 'splash':
      noise(t, 1.5, { volume: 0.09, from: 2400, to: 260 });
      // Bubbles that go up, each one a bit higher.
      for (let i = 0; i < 9; i++) {
        const f = 300 + i * 70 + Math.random() * 160;
        tone(f, t + 0.08 + i * 0.12 + Math.random() * 0.05, 0.09, { volume: 0.035, to: f * 1.7, attack: 0.004 });
      }
      break;
    default:
  }
}
