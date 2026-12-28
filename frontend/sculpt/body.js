import { ellipsoid, roundCone, roundBox, smin, smax, noise } from '../src/intro/sdf.js';
import { step, face, mask } from '../src/intro/headshape.js';
import { COLORS } from '../src/intro/colors.js';
import { JOINT, TO_ELBOW, TO_WRIST, HEAD, boneAt } from '../src/intro/skeleton.js';

// The hoodie, in one piece: body, hood and sleeves, with the folds that cloth makes at the elbows and
// under the arms. Units are metres. The waist is at the origin and he faces +z.

const { shoulder: S, elbow: E } = JOINT;
const dot = (x, y, z, v) => x * v.x + y * v.y + z * v.z;
const along = (p, v, t) => [p.x + v.x * t, p.y + v.y * t, p.z + v.z * t];

// --- Body and hood ---

const chest = ellipsoid(0, 0.275, -0.006, 0.157, 0.135, 0.105);
const belly = ellipsoid(0, 0.105, 0.014, 0.159, 0.145, 0.119);
// The cloth hangs a little over the hem.
const loose = ellipsoid(0, 0.012, 0.012, 0.164, 0.05, 0.123);
const shoulders = roundCone([-0.13, 0.364, -0.014], [0.13, 0.364, -0.014], 0.05, 0.05);
// Where the hood is sewn on, around the neck.
const collar = roundCone([0, 0.335, -0.006], [0, 0.418, -0.008], 0.1, 0.08);
// From the neck to the shoulders.
const slopes = [-1, 1].map((s) => roundCone([s * 0.14, 0.36, -0.018], [s * 0.05, 0.415, -0.024], 0.046, 0.04));
const sack = ellipsoid(0, 0.385, -0.108, 0.102, 0.078, 0.052);
const sackTip = ellipsoid(0, 0.32, -0.124, 0.066, 0.055, 0.034);
const inside = ellipsoid(0, 0.505, -0.024, 0.069, 0.102, 0.085);
const pocket = roundBox(0, 0.09, 0.13, 0.108, 0.054, 0.03, 0.025);

/** The edge of the hood: it goes around the neck, crosses low at the front and lies open on the back. */
function rim(x, y, z) {
  const dz = z + 0.006;
  const turn = Math.atan2(x, dz);
  const back = step(0.01, -0.09, z);
  const dip = Math.exp(-((turn / 0.3) ** 2));
  const h = 0.448 + back * 0.016 - step(0, 0.09, z) * 0.006 - dip * 0.022;
  const q = (Math.hypot(x / 0.089, dz / (dz > 0 ? 0.09 : 0.118)) - 1) * 0.089;
  // Folded cloth: it has a couple of soft creases around it.
  const crease = Math.sin(turn * 5 + 0.6) * 0.0018;
  return Math.hypot(q, (y - h) * 0.8) - (0.018 + back * 0.003) + dip * 0.004 + crease;
}

function body(x, y, z) {
  let d = smin(chest(x, y, z), belly(x, y, z), 0.07);
  d = smin(d, loose(x, y, z), 0.04);
  d = smin(d, shoulders(x, y, z), 0.055);
  d = smin(d, Math.min(slopes[0](x, y, z), slopes[1](x, y, z)), 0.05);
  d = smin(d, collar(x, y, z), 0.03);
  let hood = smin(sack(x, y, z), sackTip(x, y, z), 0.05);
  hood = smin(hood, rim(x, y, z), 0.028);
  // Where the hood falls on the back there is a crease all along its edge.
  d = smin(d, hood, 0.012);
  d = smax(d, -inside(x, y, z), 0.012);
  if (z > 0.05) d = smin(d, smax(pocket(x, y, z), d - 0.0045, 0.004), 0.002);
  // Soft folds that pull from the arms to the waist.
  const side = step(0.05, 0.15, Math.abs(x));
  d += (noise(x * 13 + y * 8, y * 15 - Math.abs(x) * 12, z * 13) - 0.5) * (0.006 + side * 0.006);
  d = smax(d, -0.026 - y, 0.014);
  const hem = smax((Math.hypot(x / 0.15, (z - 0.01) / 0.112) - 1) * 0.112, Math.abs(y + 0.036) - 0.027, 0.012);
  return smin(d, hem, 0.004);
}

// --- Sleeves, worked out for his left arm ---

const CUFF = 0.166;
const upper = roundCone(S.toArray(), E.toArray(), 0.055, 0.046);
const fore = roundCone(E.toArray(), along(E, TO_WRIST, CUFF), 0.046, 0.0405);
/** The knitted end of the sleeve, with a small hollow for the wrist. t is how far from the elbow. */
function cuff(x, y, z, t) {
  const q = Math.sqrt(Math.max(0, (x - E.x) ** 2 + (y - E.y) ** 2 + (z - E.z) ** 2 - t * t));
  const band = smax(q - 0.0345, Math.abs(t - 0.186) - 0.026, 0.009);
  return smax(band, -smax(q - 0.0262, 0.2 - t, 0.005), 0.005);
}
// The elbow bends around a crease on its inner side, and the folds open from there like a fan.
const INNER = TO_WRIST.clone().sub(TO_ELBOW).normalize();
const AHEAD = TO_WRIST.clone().add(TO_ELBOW).normalize();
const crease = along(E, INNER, 0.043);
const ARMPIT = [0.152, 0.283];

function sleeve(x, y, z, s) {
  let d = smin(upper(x, y, z), fore(x, y, z), 0.022);
  const t = dot(x - E.x, y - E.y, z - E.z, TO_WRIST);
  d -= 0.0035 * Math.exp(-(((t - 0.142) / 0.017) ** 2));
  const [cx, cy, cz] = [x - crease[0], y - crease[1], z - crease[2]];
  const [out, forward] = [-dot(cx, cy, cz, INNER), dot(cx, cy, cz, AHEAD)];
  const r = Math.hypot(out, forward);
  const fan = Math.cos(Math.atan2(forward, out) * 6.3 + s * 0.6 + (z - E.z) * 14);
  d += fan * 0.0072 * Math.exp(-r / 0.05) * step(0.006, 0.05, r);
  // Rings where the sleeve gathers before the cuff.
  d += Math.sin(t * 260 + Math.sin(x * 60 + s) * 1.4) * 0.0016 * step(0.085, 0.13, t);
  d += (noise(x * 21 + s * 9, y * 21, z * 17) - 0.5) * 0.0055;
  d = smax(d, t - CUFF, 0.015);
  return smin(d, cuff(x, y, z, t), 0.004);
}

/** All the cloth together. */
export function hoodie(x, y, z) {
  const d = body(x, y, z);
  const ax = Math.abs(x);
  if (ax < 0.05) return d;
  const s = Math.sign(x);
  // On top the sleeve goes on from the shoulder; under the arm there is a crease.
  let all = smin(d, sleeve(ax, y, z, s), 0.012 + 0.04 * step(0.305, 0.36, y));
  const [px, py] = [ax - ARMPIT[0], y - ARMPIT[1]];
  const r = Math.hypot(px, py);
  all += Math.cos(Math.atan2(py, px) * 6 + s * 0.8 + (z > 0 ? 0 : 1.5)) * 0.0042 * Math.exp(-r / 0.05) * step(0.004, 0.03, r) * step(0.01, 0.035, Math.abs(z));
  return all;
}

/** Its colour, where it is knitted in ribs (hem and cuffs), and the creases where a line would look broken. */
export function cloth(x, y, z) {
  const ax = Math.abs(x);
  const t = dot(ax - E.x, y - E.y, z - E.z, TO_WRIST);
  const ribs = ax > 0.2 ? step(CUFF - 0.004, CUFF, t) : step(-0.01, -0.014, y);
  const bend = Math.hypot(ax - crease[0], y - crease[1], z - crease[2]);
  const pit = Math.hypot(ax - ARMPIT[0], y - ARMPIT[1]);
  return { color: COLORS.hoodie.clone().lerp(COLORS.cuff, ribs * 0.45).toArray(), beard: ribs, quiet: Math.max(step(0.05, 0.02, bend), step(0.075, 0.03, pit)) };
}

/** The hoodie and the head, for the shade that one leaves on the other. */
const { centre: C, scale } = HEAD;
export const headAt = (x, y, z) => (y < 0.36 ? 1 : face((x - C.x) / scale, (y - C.y) / scale, (z - C.z) / scale) * scale);
export const dressed = (x, y, z) => Math.min(hoodie(x, y, z), headAt(x, y, z));

/** Splits a soft step between two bones and the one half way: list gets [bone, weight]. */
function between(list, from, middle, to, t, amount) {
  list.push([from, Math.max(0, 1 - 2 * t) * amount], [middle, (1 - Math.abs(2 * t - 1)) * amount], [to, Math.max(0, 2 * t - 1) * amount]);
}

/** Which bones move each point of the hoodie, and how much. */
export function hoodieBones(x, y, z) {
  const side = x < 0 ? '-' : '+';
  const ax = Math.abs(x);
  const list = [];
  const down = dot(ax - S.x, y - S.y, z - S.z, TO_ELBOW);
  // A point goes with the cloth it is closer to. On the shoulder the change is slow, at the armpit it is
  // short, and below it they are two separate cloths.
  const soft = 0.036 - 0.024 * step(-0.03, 0.035, down) - 0.0105 * step(0.04, 0.07, down);
  const arm = ax < 0.05 ? 0 : step(-soft, soft, body(x, y, z) - sleeve(ax, y, z, Math.sign(x)));
  const bent = step(-0.048, 0.048, dot(ax - E.x, y - E.y, z - E.z, AHEAD));
  between(list, null, `shoulder${side}`, `upper${side}`, arm, 1);
  const [, , onArm] = list;
  if (bent > 0) {
    list.pop();
    between(list, `upper${side}`, `elbow${side}`, `fore${side}`, bent, onArm[1]);
  }
  let rest = list.shift()[1];
  const top = step(0.04, 0.13, ax) * step(0.24, 0.34, y);
  list.push([`collar${side}`, top * rest]);
  rest *= 1 - top;
  const neck = 0.4 * step(0.41, 0.455, y) * (1 - step(0.1, 0.13, Math.hypot(x, z)));
  list.push(['neck', neck * rest]);
  between(list, 'hips', 'spine', 'chest', step(-0.03, 0.25, y), rest * (1 - neck));
  return list.map(([name, w]) => [boneAt[name], w]);
}

/**
 * The neck bends between the head and the chest, in the units of the head. The jaw goes whole with the
 * head, like the beard that grows on it.
 */
export function headBones(x, y, z) {
  const h = y * scale + C.y + z * 0.3;
  const list = [];
  between(list, 'chest', 'neck', 'head', Math.max(step(0.4, 0.575, h), step(0.055, 0.006, mask(x, y, z))), 1);
  return list.map(([name, w]) => [boneAt[name], w]);
}
