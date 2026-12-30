import { FLOOR } from '../skeleton.js';

// The shape of the land, as plain sums: a round island with his desk on top, a lake around it and hills on
// the other side. Everything that stands on the ground asks here how high it is.

/** How high the water is. */
export const LAKE = -4.3;

const fract = (x) => x - Math.floor(x);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (x, from, to) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A number from 0 to 1 that looks random and is always the same for the same i and n. */
export const chance = (i, n) => fract(Math.sin(i * 127.1 + n * 311.7) * 43758.5453);

/** Soft random waves from 0 to 1, one unit wide. */
export function waves(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
  return mix(mix(chance(i, j), chance(i + 1, j), u), mix(chance(i, j + 1), chance(i + 1, j + 1), u), v);
}

/** How high the ground is. The island is flat under the desk, and then it goes down to the water. */
export function heightAt(x, z) {
  const r = Math.hypot(x, z - 0.3);
  const slope = smooth(r, 1.9, 15);
  const island = FLOOR - slope * (2.3 - (waves(x * 0.13 + 4, z * 0.13 + 9) - 0.45) * 1.9) - smooth(r, 14, 33) * 4;
  // The other side goes around, so its hills follow the angle.
  const angle = Math.atan2(x, z);
  return island + smooth(r, 62, 128) * (8 + 13 * waves(angle * 3.1 + 20, 2.2) + 4 * waves(angle * 9 + 3, r * 0.03));
}
