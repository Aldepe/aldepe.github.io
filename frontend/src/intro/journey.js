import { MathUtils, Vector3 } from 'three';

// Where the camera and the dragon are at each second. The camera comes down through the clouds, passes in
// front of him and stops over his shoulder. The dragon shows the way, and then it stays over the lake.
// "tall" says how upright the screen is: 0 on a computer, near 1 on a phone.

/** How many seconds the camera takes to get there. */
export const ARRIVAL = 4.4;

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/**
 * Goes through some places, each at its second, without sharp turns. keys: [[second, [numbers]], ...]
 * It starts at full speed and slows down at the end.
 */
function along(keys, t) {
  const last = keys.length - 1;
  let i = 0;
  while (i < last - 1 && t >= keys[i + 1][0]) i++;
  const [t0, a] = keys[i];
  const [t1, b] = keys[i + 1];
  const span = t1 - t0;
  // The speed at a place: the way from the one before to the one after.
  const speed = (k) => {
    if (k === last) return a.map(() => 0);
    const [from, to] = [keys[Math.max(0, k - 1)], keys[k + 1]];
    return from[1].map((v, n) => ((to[1][n] - v) / (to[0] - from[0])) * span);
  };
  const [va, vb] = [speed(i), speed(i + 1)];
  const s = clamp((t - t0) / span);
  const [s2, s3] = [s * s, s * s * s];
  return a.map((v, n) => (2 * s3 - 3 * s2 + 1) * v + (s3 - 2 * s2 + s) * va[n] + (3 * s2 - 2 * s3) * b[n] + (s3 - s2) * vb[n]);
}

// Place of the camera, where it looks and how wide it sees, on a computer and on a phone.
const REST = { wide: [0.98, 0.63, -1.14, -0.3, 0.6, 0.7, 42], tall: [1.16, 0.78, -1.62, -0.24, 0.66, 0.6, 58] };
const restAt = (tall) => mix(REST.wide, REST.tall, tall);
const arrival = (tall) => [
  [0, [-15, 13.5, 50, -3, 8, 14, 58]],
  [1.15, [-5.5, 7.4, 28, -0.6, 2.6, 2, 56]],
  [2.1, [0.5, 1.35, 7.4, 0, 0.45, 0.4, 50]],
  [2.85, [1.02 + tall * 0.5, 0.7, 1.45 + tall * 0.5, 0, 0.5, 0.1, 46 + tall * 12]],
  [3.55, [1.6 + tall * 0.35, 0.66, -0.05, -0.05, 0.5, 0.3, 43 + tall * 14]],
  [ARRIVAL, restAt(tall)],
];
const shot = ([x, y, z, tx, ty, tz, fov]) => ({ position: new Vector3(x, y, z), target: new Vector3(tx, ty, tz), fov });

/** The place where the camera waits for the visitor. */
export const restShot = (tall) => shot(restAt(tall));

/** The camera at a second of the arrival. It leans a little in the first turn. */
export function cameraAt(t, tall) {
  return { ...shot(along(arrival(tall), t)), roll: Math.sin(clamp(t / 2.6) * Math.PI) * -0.2 };
}

// The way of the dragon while the camera arrives: the second, and the place.
const LEAD = [
  [-0.4, [-10.6, 13.9, 46]], [0.35, [-7.6, 11.4, 36]], [1.05, [-2.6, 7.2, 22]], [1.65, [0.7, 3.9, 10]], [2.15, [0.9, 2.35, 2]],
  [2.7, [-1.2, 3.1, -5]], [3.4, [-8.5, 4.6, -5.5]], [4.1, [-14, 4.7, 1.5]], [4.8, [-14.6, 4.3, 8]], [5.6, [-11, 4.2, 13]],
];
// Then it flies in circles, in the part of the sky with no letters. Its middle, and how far it goes to the
// sides and ahead, as the camera sees it.
const CIRCLE = { wide: [-11.9, 3.9, 10.6, 2.3, 2.4], tall: [-12.7, 2.6, 20.4, 3.4, 2.6] };
const LAP = 7.5;

/** Where the dragon is at a second, for as long as the visitor waits. */
export function dragonAt(t, out, tall = 0) {
  const [x, y, z, wide, deep] = mix(CIRCLE.wide, CIRCLE.tall, tall);
  const turn = ((t - 5) / LAP) * Math.PI * 2 + 2.6;
  const [side, ahead] = [Math.cos(turn) * wide, Math.sin(turn) * deep];
  out.set(x - side * 0.83 - ahead * 0.55, y + Math.sin(turn + 1) * 0.4, z - side * 0.55 + ahead * 0.83);
  const lead = smooth((t - 4) / 1.5);
  if (lead >= 1) return out;
  const way = new Vector3(...along(LEAD, t));
  // A phone sees less to the sides, so there it goes closer to the middle until it is over the desk.
  const middle = tall * 0.7 * (1 - smooth((t - 0.9) / 0.9));
  if (middle > 0) {
    const { position, target } = cameraAt(Math.max(0, t), tall);
    const far = way.distanceTo(position);
    way.lerp(target.sub(position).setLength(far).add(position), middle);
  }
  return out.lerp(way, 1 - lead);
}

/** From where it waits into the screen, k from 0 to 1. */
export function diveShot(from, screen, k, out) {
  const go = smooth(k) * 0.7 + k * k * 0.3;
  out.position.lerpVectors(from.position, screen, go);
  out.position.y += Math.sin(smooth(k) * Math.PI) * 0.06;
  out.target.copy(from.target);
  out.fov = MathUtils.lerp(from.fov, 58, smooth(k));
  return out;
}
