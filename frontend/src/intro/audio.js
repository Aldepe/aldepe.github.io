// Sound, made in the browser with no audio files: key clicks, a small
// chiptune loop and the effects. It stays off until the visitor turns it on.

let ctx = null;
let master = null;
let musicGain = null;
let musicTimer = 0;
export const sound = { on: false };

function setup() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.11;
  musicGain.connect(master);
}

function tone(freq, start, length, { type = 'square', volume = 0.2, to = null, out = master } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (to) o.frequency.exponentialRampToValueAtTime(to, start + length);
  g.gain.setValueAtTime(volume, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  o.connect(g).connect(out);
  o.start(start);
  o.stop(start + length + 0.02);
}

let noiseBuffer = null;
function noise(start, length, { volume = 0.2, from = 2000, to = null, q = 1, type = 'bandpass' } = {}) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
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
  g.gain.setValueAtTime(volume, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  src.connect(f).connect(g).connect(master);
  src.start(start, Math.random() * 0.5);
  src.stop(start + length + 0.02);
}

const note = (n) => 440 * 2 ** ((n - 69) / 12);

// A short original loop: four chords, arpeggios on top and a bass line.
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const MELODY = [76, 0, 74, 72, 0, 72, 74, 76, 77, 0, 76, 74, 72, 0, 71, 72];
function startMusic() {
  const step = 60 / 112 / 2;
  let i = 0;
  let next = ctx.currentTime + 0.1;
  const plan = () => {
    while (next < ctx.currentTime + 0.3) {
      const chord = CHORDS[Math.floor(i / 8) % 4];
      tone(note(chord[i % 3] + 12), next, step * 0.9, { volume: 0.25, out: musicGain });
      if (i % 4 === 0) tone(note(chord[0] - 12), next, step * 3.5, { type: 'triangle', volume: 0.6, out: musicGain });
      const m = MELODY[(i >> 1) % 16];
      if (i % 2 === 0 && m && Math.floor(i / 32) % 2 === 1) tone(note(m), next, step * 1.6, { type: 'square', volume: 0.18, out: musicGain });
      next += step;
      i++;
    }
  };
  plan();
  musicTimer = setInterval(plan, 100);
}

/** Turns sound on or off. Must be called from a click or a key. */
export function toggleSound() {
  if (!ctx) setup();
  sound.on = !sound.on;
  if (sound.on) {
    ctx.resume();
    startMusic();
    play('coin');
  } else {
    clearInterval(musicTimer);
    ctx.suspend();
  }
  return sound.on;
}

export function play(name) {
  if (!sound.on || !ctx) return;
  const t = ctx.currentTime;
  switch (name) {
    case 'key':
      noise(t, 0.03, { volume: 0.25, from: 2500 + Math.random() * 1500, q: 2 });
      break;
    case 'coin':
      tone(988, t, 0.08);
      tone(1319, t + 0.08, 0.3);
      break;
    case 'roll':
      for (let i = 0; i < 6; i++) noise(t + i * 0.09 + Math.random() * 0.03, 0.04, { volume: 0.35 - i * 0.05, from: 1800, q: 4 });
      break;
    case 'crit':
      [72, 76, 79, 84, 88].forEach((n, i) => tone(note(n), t + i * 0.07, 0.35, { volume: 0.18 }));
      tone(note(96), t + 0.4, 0.6, { type: 'triangle', volume: 0.2 });
      break;
    case 'fail':
      tone(392, t, 0.35, { type: 'sawtooth', volume: 0.15, to: 370 });
      tone(370, t + 0.4, 0.35, { type: 'sawtooth', volume: 0.15, to: 349 });
      tone(349, t + 0.8, 0.8, { type: 'sawtooth', volume: 0.15, to: 260 });
      break;
    case 'sneeze':
      noise(t, 0.08, { volume: 0.2, from: 900, to: 3000, q: 3 });
      noise(t + 0.12, 0.35, { volume: 0.35, from: 3000, to: 600, q: 1 });
      break;
    case 'sip':
      noise(t, 0.5, { volume: 0.15, from: 500, to: 900, q: 6 });
      break;
    case 'whoosh':
      noise(t, 2.2, { volume: 0.3, from: 200, to: 4000, type: 'lowpass', q: 4 });
      break;
    case 'beep':
      tone(880, t, 0.07, { volume: 0.1 });
      break;
    case 'crt':
      tone(60, t, 0.4, { type: 'sine', volume: 0.6 });
      tone(7800, t, 1.2, { type: 'sine', volume: 0.02 });
      noise(t, 0.15, { volume: 0.3, from: 3000, q: 0.5 });
      break;
    case 'trophy':
      tone(note(79), t, 0.12, { volume: 0.15 });
      tone(note(84), t + 0.12, 0.4, { volume: 0.15 });
      break;
    case 'thunder':
      noise(t, 2.5, { volume: 0.8, from: 300, to: 60, type: 'lowpass', q: 0.7 });
      break;
    case 'pop':
      tone(600, t, 0.08, { type: 'sine', volume: 0.2, to: 1200 });
      break;
    default:
  }
}
