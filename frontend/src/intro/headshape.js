import { Vector3 } from 'three';
import { sphere, ellipsoid, roundCone, smin, smax } from './sdf.js';

// The shape of his head after the photo: wide face, full cheeks, round jaw, thick eyebrows and a
// friendly closed mouth. In its own units: metres, with the middle of the head at 0 and the face to +z.
// The build sculpts it, and the page uses it to lay the hair, the eyebrows and the beard on top.

export const EYE = { x: 0.0318, y: 0.003, z: 0.0668, r: 0.0152 };
/** Half sizes of the opening of the eye. */
const OPEN = { w: 0.0158, up: 0.0082, down: 0.0066 };

export const step = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const both = (make) => {
  const list = [make(-1), make(1)];
  return (x, y, z, k) => (k ? smin(list[0](x, y, z), list[1](x, y, z), k) : Math.min(list[0](x, y, z), list[1](x, y, z)));
};

const cranium = ellipsoid(0, 0.034, -0.014, 0.0745, 0.082, 0.0925);
const front = ellipsoid(0, -0.012, 0.016, 0.0698, 0.084, 0.071);
const forehead = ellipsoid(0, 0.046, 0.022, 0.06, 0.05, 0.066);

/** The head without face: what the hair grows from. */
export function scalp(x, y, z) {
  return smin(smin(cranium(x, y, z), front(x, y, z), 0.03), forehead(x, y, z), 0.02);
}

const jaw = both((s) => roundCone([s * 0.0535, -0.05, 0.0], [s * 0.014, -0.089, 0.05], 0.0245, 0.026));
const cheeks = both((s) => sphere(s * 0.0395, -0.021, 0.0535, 0.0305));
const brow = roundCone([-0.037, 0.0275, 0.0735], [0.037, 0.0275, 0.0735], 0.0135, 0.0135);
const muzzle = ellipsoid(0, -0.06, 0.0655, 0.034, 0.0265, 0.031);
const chin = sphere(0, -0.0925, 0.0635, 0.0265);
const noseBridge = roundCone([0, 0.016, 0.0795], [0, -0.022, 0.0985], 0.0072, 0.0102);
const noseTip = ellipsoid(0, -0.0265, 0.1005, 0.0106, 0.0108, 0.0122);
const noseWings = both((s) => ellipsoid(s * 0.0118, -0.031, 0.0915, 0.0072, 0.0072, 0.009));
const nostrils = both((s) => ellipsoid(s * 0.0066, -0.0402, 0.098, 0.0032, 0.0042, 0.0048));
const neck = roundCone([0, -0.05, -0.016], [0, -0.19, -0.034], 0.049, 0.054);

// The mouth: two soft lips and the line between them, with the corners a bit up.
const CORNER = [0.0285, -0.0572, 0.0825];
/** One lip, from corner to corner. Each end is [x, y, z, radius]. */
const lip = ([x0, y0, z0, r0], [x1, y1, z1, r1]) => {
  const middle = roundCone([-x0, y0, z0], [x0, y0, z0], r0, r0);
  const sides = both((s) => roundCone([s * x0, y0, z0], [s * x1, y1, z1], r0, r1));
  return (x, y, z) => Math.min(middle(x, y, z), sides(x, y, z));
};
const upperLip = lip([0.006, -0.0577, 0.0948, 0.0038], [0.0245, -0.0568, 0.086, 0.002]);
const lowerLip = lip([0.0055, -0.0664, 0.0934, 0.0046], [0.0205, -0.0598, 0.0868, 0.002]);
export const mouthLine = both((s) => {
  const mid = roundCone([0, -0.0622, 0.1], [s * 0.014, -0.0616, 0.0962], 0.001, 0.001);
  const end = roundCone([s * 0.014, -0.0616, 0.0962], [s * CORNER[0], CORNER[1], CORNER[2] + 0.0035], 0.001, 0.0015);
  return (x, y, z) => Math.min(mid(x, y, z), end(x, y, z));
});

/** How far inside the lips a point is, seen from the front. Below zero, how far from them. */
export function lipsAt(x, y) {
  const ax = Math.abs(x);
  const open = Math.max(0, 1 - (ax / CORNER[0]) ** 2);
  const top = CORNER[1] + 0.0016 * open ** 0.8 - 0.0009 * (1 - step(0, 0.007, ax));
  const bottom = CORNER[1] - 0.0142 * open ** 0.75;
  return Math.min(top - y, y - bottom, CORNER[0] - ax);
}

/** Everything but eyes, ears and mouth, so the beard can grow on it. */
export function skull(x, y, z) {
  let d = scalp(x, y, z);
  d = smin(d, jaw(x, y, z, 0.03), 0.026);
  d = smin(d, chin(x, y, z), 0.022);
  d = smin(d, cheeks(x, y, z), 0.022);
  d = smin(d, muzzle(x, y, z), 0.018);
  return d;
}

// --- Eyes ---

const lidShell = both((s) => sphere(s * EYE.x, EYE.y, EYE.z, EYE.r + 0.0023));
const socket = both((s) => ellipsoid(s * (EYE.x + 0.001), EYE.y + 0.001, 0.0935, 0.021, 0.0135, 0.0125));

/** Below zero inside the opening of an eye, seen from the front. */
function eyeOpening(x, y) {
  const u = (Math.abs(x) - EYE.x) / OPEN.w;
  // The outer corner falls a little, like his.
  const v = y - EYE.y + (Math.abs(x) - EYE.x) * 0.06;
  const arc = Math.max(0, 1 - u * u);
  const inside = Math.max(v - OPEN.up * arc ** 0.75, -v - OPEN.down * arc ** 0.8);
  return Math.max(inside * 0.85, (Math.abs(u) - 1) * OPEN.w);
}

/** Points along the upper edge of the opening, seen from the middle of the eye. s is the side. */
export function eyeEdge(s) {
  const R = EYE.r + 0.0024;
  return Array.from({ length: 13 }, (_, i) => {
    const u = -0.9 + (i / 12) * 1.98;
    const x = u * OPEN.w;
    const y = OPEN.up * Math.max(0, 1 - u * u) ** 0.75 - x * 0.06 - Math.max(0, u - 1) * 0.004;
    return new Vector3(s * x, y, Math.sqrt(Math.max(1e-6, R * R - x * x - y * y)));
  });
}

// --- Ears ---

const EAR = { x: 0.0735, y: -0.003, z: -0.012 };
function ear(x, y, z) {
  // Turned a little back and out, like a real one.
  let [px, py, pz] = [Math.abs(x) - EAR.x, y - EAR.y, z - EAR.z];
  const [c1, s1] = [Math.cos(0.42), Math.sin(0.42)];
  [px, pz] = [px * c1 + pz * s1, pz * c1 - px * s1];
  const [c2, s2] = [Math.cos(0.2), Math.sin(0.2)];
  [py, pz] = [py * c2 - pz * s2, pz * c2 + py * s2];
  // The rim is wide at the top and closes into the lobe.
  const wide = 0.0165 + py * 0.16;
  const e = Math.hypot(py / 0.0285, pz / wide);
  const plate = Math.max((e - 1) * 0.015, Math.abs(px - 0.003) - 0.0022);
  const rim = Math.hypot((e - 0.93) * 0.0175, px - 0.0062) - 0.0033;
  const lobe = Math.hypot(px - 0.004, py + 0.0235, (pz - 0.002) * 1.1) - 0.0068;
  const inner = Math.hypot((Math.hypot((py - 0.002) / 0.0165, (pz + 0.001) / 0.0085) - 1) * 0.0085, px - 0.005) - 0.0022;
  const tragus = Math.hypot(px - 0.003, py + 0.004, pz - 0.0125) - 0.0048;
  let d = smin(plate, rim, 0.004);
  d = smin(d, lobe, 0.006);
  if (pz < 0.006) d = smin(d, inner, 0.003);
  return smin(d, tragus, 0.004);
}
const earHole = both((s) => ellipsoid(s * 0.0815, -0.0075, -0.0065, 0.006, 0.0062, 0.0055));

/** Hair and beard do not grow on the ears: 0 on them, 1 further away. */
export const offEar = (x, y, z) => (Math.abs(x) > 0.06 ? step(0.0005, 0.0045, ear(x, y, z)) : 1);

// --- Beard ---

/** Height of the upper edge of the beard for each distance from the middle of the face. */
const EDGE = [[0, -0.0412], [0.012, -0.0424], [0.022, -0.045], [0.031, -0.0492], [0.037, -0.0545], [0.042, -0.061], [0.048, -0.067], [0.056, -0.067], [0.0625, -0.064], [0.068, -0.044], [0.072, -0.008], [0.0745, 0.03], [0.09, 0.036]];
function beardTop(ax) {
  for (let i = 1; i < EDGE.length; i++) {
    if (ax < EDGE[i][0]) {
      const t = (ax - EDGE[i - 1][0]) / (EDGE[i][0] - EDGE[i - 1][0]);
      return EDGE[i - 1][1] + (EDGE[i][1] - EDGE[i - 1][1]) * (t * t * (3 - 2 * t));
    }
  }
  return EDGE.at(-1)[1];
}
/** How much beard there is at a point of the face, from 0 to 1, with soft edges. */
export function beardAt(x, y, z) {
  const ax = Math.abs(x);
  // Around the mouth the edge is clear. On the cheeks the hairs thin out little by little.
  const loose = step(0.036, 0.056, ax);
  let m = step(-0.0035 - loose * 0.007, 0.0065 + loose * 0.016, beardTop(ax) - y);
  // The sideburn is a band in front of the ear that opens towards the jaw.
  m *= step(-0.009, 0.011, 0.018 + Math.max(0, -0.02 - y) * 1.15 + step(0.064, 0.044, ax) * 0.1 - z);
  m *= step(-0.021, -0.005, z);
  if (m > 0) m *= offEar(x, y, z);
  // It ends just under the edge of the jaw.
  m *= step(-0.014, 0.008, y + 0.084 + Math.max(-0.01, z) * 0.6);
  if (z > 0.05) m *= 1 - step(-0.0008, 0.0008, lipsAt(x, y));
  return m;
}

/**
 * How thick the beard is, from 0 to 1. His is short: full at the moustache and along the jaw, and thin
 * on the chin and beside the hair under the lip, where some skin shows.
 */
export function beardThick(x, y) {
  const ax = Math.abs(x);
  const jawline = step(-0.091, -0.112, y);
  const sides = step(0.024, 0.047, ax);
  const moustache = step(-0.071, -0.064, y);
  const tuft = 0.75 * Math.exp(-((ax / 0.012) ** 2) - ((y + 0.0785) / 0.005) ** 2);
  const bare = Math.exp(-(((ax - 0.0245) / 0.009) ** 2) - ((y + 0.0775) / 0.0065) ** 2);
  const full = Math.max(jawline, sides, moustache, tuft);
  return (0.7 + 0.3 * full) * (1 - bare * 0.17 * (1 - sides));
}

// Middle line and thickness of the eyebrow, from the nose out.
const BROW = [[0.0125, 0.0242, 0.0052], [0.018, 0.0255, 0.0074], [0.028, 0.0277, 0.0084], [0.04, 0.0292, 0.0078], [0.05, 0.0274, 0.006], [0.058, 0.0236, 0.0038], [0.064, 0.0198, 0.0012]];
/** Height and thickness of the eyebrow at a distance from the middle of the face. */
export function browLine(ax) {
  const i = Math.min(BROW.length - 1, Math.max(1, BROW.findIndex(([x]) => x > ax)));
  const [a, b] = [BROW[i - 1], BROW[i]];
  const t = (ax - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
export const BROW_ENDS = [BROW[0][0], BROW.at(-1)[0]];

/** How much eyebrow there is, from 0 to 1. */
export function browAt(x, y, z) {
  const ax = Math.abs(x);
  if (z < 0.04 || ax < BROW_ENDS[0] - 0.002 || ax > BROW_ENDS[1]) return 0;
  const [mid, thick] = browLine(ax);
  return 0.72 * step(0.002, -0.002, Math.abs(y - mid) - thick / 2) * step(BROW_ENDS[0] - 0.002, BROW_ENDS[0] + 0.006, ax) * (1 - 0.65 * step(0.044, 0.06, ax));
}

/** Where the hair starts: above zero there is hair. The nape and the sides end soft. */
export function hairAt(x, y, z) {
  const ax = Math.abs(x);
  const f = z / (Math.hypot(x, z) || 1);
  // Low at the nape, over the ears at the sides, high at the forehead with the corners further back.
  let line = -0.062 + step(-0.75, -0.05, f) * 0.075;
  line += step(0.1, 0.62, f) * 0.055 + step(0.6, 0.98, f) * 0.008 - step(0.86, 1, f) * 0.004;
  // Around the ear, and the sideburn in front of it.
  if (ax > 0.045 && z > -0.034 && z < 0.012) line = Math.max(line, 0.026 - Math.abs(z + 0.011) * 0.35);
  if (ax > 0.045 && z >= 0.008 && z < 0.03) line = Math.min(line, 0.002);
  return y - line;
}

/** The whole head as one piece of skin, with the beard raised on it. */
export function face(x, y, z) {
  let d = mask(x, y, z);
  // Only the parts nearby are worked out: the rest cannot change the result.
  if (z > 0.045 && y > -0.1 && y < 0.05) d = features(x, y, z, d);
  if (y < 0.02) d = smin(d, neck(x, y, z), 0.022);
  if (Math.abs(x) < 0.05) return d;
  const e = ear(x, y, z);
  return e < 0.03 ? smax(smin(d, e, 0.007), -earHole(x, y, z), 0.004) : d;
}

/** Nose, mouth and eyelids. */
function features(x, y, z, base) {
  let d = smin(base, noseBridge(x, y, z), 0.011);
  d = smin(d, noseTip(x, y, z), 0.008);
  d = smin(d, noseWings(x, y, z), 0.0065);
  d = smax(d, -nostrils(x, y, z), 0.003);
  d = smin(d, upperLip(x, y, z), 0.005);
  d = smin(d, lowerLip(x, y, z), 0.005);
  d = smax(d, -mouthLine(x, y, z), 0.0022);
  d = smin(d, lidShell(x, y, z), 0.0065);
  return smax(d, -Math.max(eyeOpening(x, y), EYE.z + 0.003 - z), 0.0014);
}

/**
 * The face without its features: what the eyebrows and the beard lie on. Under the beard it grows a
 * little, more towards the chin.
 */
export function mask(x, y, z) {
  let d = skull(x, y, z);
  if (y < 0.03 && z > -0.03 && Math.abs(d) < 0.03) d -= beardAt(x, y, z) * (0.0014 + 0.0022 * step(0.05, 0.1, -y));
  if (z < 0.03) return d;
  return smax(smin(d, brow(x, y, z), 0.016), -socket(x, y, z), 0.012);
}
