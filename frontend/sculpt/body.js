import { ellipsoid, roundCone, roundBox, sphere, smin, smax, noise } from '../src/intro/sdf.js';
import { step } from '../src/intro/headshape.js';
import { COLORS } from '../src/intro/colors.js';

// The hoodie: torso with a real hood, sleeves that gather at the elbow and ribbed cuffs, and the palms.
// Units are metres. The waist is at the origin and he faces +z.

const chest = ellipsoid(0, 0.285, -0.004, 0.166, 0.13, 0.106);
const belly = ellipsoid(0, 0.105, 0.016, 0.166, 0.15, 0.12);
const shoulders = roundCone([-0.145, 0.366, -0.014], [0.145, 0.366, -0.014], 0.054, 0.054);
// Where the hood is sewn on, around the neck.
const collar = roundCone([0, 0.335, -0.006], [0, 0.418, -0.008], 0.1, 0.08);
// From the neck to the shoulders.
const slopes = [-1, 1].map((s) => roundCone([s * 0.15, 0.36, -0.018], [s * 0.05, 0.415, -0.024], 0.045, 0.04));
const sack = ellipsoid(0, 0.385, -0.108, 0.102, 0.078, 0.052);
const sackTip = ellipsoid(0, 0.32, -0.124, 0.066, 0.055, 0.034);
const inside = ellipsoid(0, 0.505, -0.024, 0.069, 0.102, 0.085);
const pocket = roundBox(0, 0.095, 0.13, 0.105, 0.052, 0.03, 0.025);

/** The edge of the hood: it goes around the neck, crosses low at the front and lies open on the back. */
function rim(x, y, z) {
  const dz = z + 0.006;
  const turn = Math.atan2(x, dz);
  const back = step(0.01, -0.09, z);
  const dip = Math.exp(-((turn / 0.3) ** 2));
  const h = 0.448 + back * 0.002 - step(0, 0.09, z) * 0.006 - dip * 0.022;
  const q = (Math.hypot(x / 0.089, dz / (dz > 0 ? 0.09 : 0.118)) - 1) * 0.089;
  // Folded cloth: it has a couple of soft creases around it.
  const crease = Math.sin(turn * 5 + 0.6) * 0.0018;
  return Math.hypot(q, (y - h) * 0.8) - (0.018 + back * 0.003) + dip * 0.004 + crease;
}

export function torso(x, y, z) {
  let d = smin(chest(x, y, z), belly(x, y, z), 0.07);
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
  return smax(d, -0.055 - y, 0.012);
}

export const cloth = () => ({ color: COLORS.hoodie.toArray() });

/** A sleeve piece along +z, from 0 to length. The forearm swells before the cuff and ends in ribs. */
export function sleeve(length, r1, r2, cuff) {
  const shape = roundCone([0, 0, 0], [0, 0, length], r1, r2);
  const cuffShape = roundCone([0, 0, length - 0.03], [0, 0, length + 0.012], r2 - 0.0075, r2 - 0.0085);
  const bag = ellipsoid(0, -0.003, length - 0.05, r2 + 0.0035, r2 + 0.003, 0.028);
  const sdf = (x, y, z) => {
    let d = shape(x, y, z);
    // Cloth gathers in rings next to the elbow, more on the inner side.
    const near = Math.exp(-((z - (cuff ? 0.012 : length - 0.012)) ** 2) / 0.0011);
    d += Math.sin(z * 235 + Math.sin(Math.atan2(y, x) * 2) * 1.6) * 0.0021 * near;
    d += (noise(x * 22, y * 22, z * 15) - 0.5) * 0.006;
    if (!cuff) return d;
    d = smin(d, bag(x, y, z), 0.014);
    d = smax(d, z - (length - 0.03), 0.01);
    return smin(d, cuffShape(x, y, z) + Math.sin(Math.atan2(y, x) * 26) * 0.0008, 0.0035);
  };
  const r = Math.max(r1, r2) + 0.014;
  const paint = (x, y, z) => ({
    color: (cuff && z > length - 0.028 ? COLORS.cuff : COLORS.hoodie).toArray(),
    quiet: Math.max(1 - step(0.02, 0.075, z), cuff ? 0 : step(length - 0.05, length - 0.01, z)),
  });
  return { sdf, paint, min: [-r, -r, -r], max: [r, r, length + r] };
}

/** The palm, seen from the wrist: +z goes to the fingers. s is the side of the hand. */
export function palm(s, fingers) {
  const parts = [
    ellipsoid(0, -0.005, 0.046, 0.0385, 0.0148, 0.046),
    ellipsoid(-s * 0.025, -0.009, 0.03, 0.0175, 0.0145, 0.026),
    ellipsoid(0, -0.003, -0.004, 0.0265, 0.0185, 0.034),
    ...fingers.map(([u]) => sphere(-s * u, -0.0045, 0.078, 0.0098)),
  ];
  const sdf = (x, y, z) => parts.reduce((d, p) => smin(d, p(x, y, z), 0.011), 1);
  const paint = (x, y, z) => ({ color: COLORS.skin.clone().lerp(COLORS.blush, 0.12 + step(0.066, 0.082, z) * step(-0.004, 0.004, y) * 0.16).toArray() });
  return { sdf, paint, min: [-0.06, -0.035, -0.045], max: [0.06, 0.025, 0.1] };
}
