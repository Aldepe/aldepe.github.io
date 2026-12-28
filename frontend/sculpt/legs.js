import { ellipsoid, roundCone, smin, smax, noise } from '../src/intro/sdf.js';
import { step } from '../src/intro/headshape.js';
import { COLORS } from '../src/intro/colors.js';
import { FLOOR } from '../src/intro/skeleton.js';

// Jeans and trainers. They are sitting still, so they need no bones. Units are metres, as in the hoodie.

const KNEE = [0.102, 0.004, 0.335];
const ANKLE = [0.1, -0.41, 0.3];
const hips = ellipsoid(0, -0.02, 0.0, 0.132, 0.055, 0.095);
const thigh = roundCone([0.068, 0, 0.03], KNEE, 0.074, 0.06);
const shin = roundCone(KNEE, ANKLE, 0.058, 0.049);

/** The jeans, both legs. */
export function jeans(x, y, z) {
  const ax = Math.abs(x);
  const s = Math.sign(x);
  let leg = smin(thigh(ax, y, z), shin(ax, y, z), 0.03);
  // Folds behind the knee, and the cloth that piles up over the shoe.
  const [py, pz] = [y + 0.05, z - 0.285];
  const r = Math.hypot(py, pz);
  leg += Math.cos(Math.atan2(py, pz) * 7 + s) * 0.005 * Math.exp(-r / 0.05) * step(0.004, 0.03, r);
  leg += Math.sin(y * 150 + Math.sin(ax * 50 + s) * 1.5) * 0.0028 * step(-0.27, -0.36, y);
  leg += (noise(ax * 15 + s * 5, y * 15, z * 15) - 0.5) * 0.009;
  leg = smax(leg, -0.418 - y, 0.008);
  return smin(hips(x, y, z), leg, 0.03);
}

const SHOE = [0.1, FLOOR, 0.35];
const heel = roundCone([0, 0.05, -0.052], [0, 0.092, -0.05], 0.037, 0.031);
const toe = roundCone([0, 0.036, -0.03], [0.004, 0.027, 0.078], 0.036, 0.031);
const tongue = roundCone([0, 0.066, 0.0], [0, 0.092, -0.035], 0.025, 0.026);

/** The left trainer, standing on the floor. The right one is mirrored. */
export function shoe(x, y, z) {
  const [px, py, pz] = [x - SHOE[0], y - SHOE[1], z - SHOE[2]];
  let d = smin(smin(heel(px, py, pz), toe(px, py, pz), 0.03), tongue(px, py, pz), 0.02);
  d = smax(d, 0.004 - py, 0.004);
  // The sole, a bit wider and flat.
  const u = (pz - 0.012) / 0.108;
  const wide = 0.039 + 0.004 * u - 0.006 * Math.exp(-(((u + 0.1) / 0.3) ** 2));
  const sole = (Math.sqrt((px / wide) ** 2 + Math.abs(u) ** 3) - 1) * 0.036;
  return smin(d, smax(sole, Math.abs(py - 0.0115) - 0.0115, 0.005), 0.0015);
}

export function paintShoe(x, y, z) {
  const [py, pz] = [y - SHOE[1], z - SHOE[2]];
  // White, with an aqua line on the sole and the heel in green.
  const c = COLORS.shoe.clone();
  if (py > 0.009 && py < 0.0145) c.copy(COLORS.sole);
  else if (py > 0.03 && pz < -0.062) c.copy(COLORS.heel);
  else if (py > 0.045 && pz > -0.03 && pz < 0.02 && Math.sin(pz * 420) > 0.35) c.copy(COLORS.laces);
  return { color: c.toArray() };
}

export const denim = (x, y, z) => ({ color: COLORS.jeans.clone().multiplyScalar(1 + 0.22 * step(0.02, 0.07, y) * step(0.05, 0.2, z) + (y < -0.4 ? -0.25 : 0)).toArray() });
