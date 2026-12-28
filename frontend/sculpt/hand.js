import { Vector3 } from 'three';
import { ellipsoid, roundCone, sphere, smin } from '../src/intro/sdf.js';
import { step } from '../src/intro/headshape.js';
import { COLORS } from '../src/intro/colors.js';
import { FINGERS, THUMB, handBones, boneAt } from '../src/intro/skeleton.js';

// His right hand, with nails. The left one is the same, mirrored by the page. The wrist is at the
// origin, the fingers go to +z, the back looks to +y and the thumb is on +x.

const bones = handBones();
bones.hand.updateMatrixWorld(true);
const V = Vector3;

/** The pieces of a finger or of the thumb, one after another. */
function chain(name, long, thick) {
  const parts = long.map((length, k) => {
    const { matrixWorld } = bones[`${name}${k}`];
    const [side, up, ahead, at] = [new V(), new V(), new V(), new V().setFromMatrixPosition(matrixWorld)];
    matrixWorld.extractBasis(side, up, ahead);
    const end = at.clone().addScaledVector(ahead, length);
    return { side, up, ahead, at, length, r: thick[k + 1], shape: roundCone(at.toArray(), end.toArray(), thick[k], thick[k + 1]), knuckle: sphere(...at.toArray(), thick[k] - 0.0004) };
  });
  // Where one piece turns into the next, half way between both directions.
  parts.forEach((p, k) => { p.edge = k ? p.ahead.clone().add(parts[k - 1].ahead).normalize() : p.ahead; });
  return { name, parts, sdf: (x, y, z) => parts.reduce((d, p, k) => { const e = smin(d, p.shape(x, y, z), 0.003); return k ? smin(e, p.knuckle(x, y, z), 0.003) : e; }, 1) };
}

const fingers = FINGERS.map(({ long, thick }, i) => chain(`finger${i}`, long, thick));
const thumb = chain('thumb', THUMB.long, THUMB.thick);

const palmParts = [
  // The bones of the palm, from the wrist to each knuckle.
  ...FINGERS.map(({ at }) => roundCone([at.x * 0.6, at.y - 0.0015, 0.012], [at.x, at.y - 0.0022, at.z - 0.004], 0.0132, 0.0108)),
  ellipsoid(-0.0205, -0.0085, 0.034, 0.0145, 0.0115, 0.031),
  ellipsoid(0.0165, -0.0095, 0.03, 0.0155, 0.0125, 0.026),
  // The wrist, wider than thick, goes into the cuff.
  (x, y, z) => roundCone([0, -0.0015, -0.008], [0, -0.0015, 0.008], 0.0174, 0.0172)(x * 0.77, y, z),
];
const knuckles = FINGERS.map(({ at }) => sphere(at.x, at.y + 0.0006, at.z - 0.002, 0.0098));
const palm = (x, y, z) => knuckles.reduce((d, k) => smin(d, k(x, y, z), 0.008), palmParts.reduce((d, p) => smin(d, p(x, y, z), 0.014), 1));

/** Where a point is on the nail of a finger: above zero, on it. */
function nailAt({ parts }, x, y, z) {
  const { at, side, up, ahead, length, r } = parts.at(-1);
  const p = new V(x, y, z).sub(at);
  if (p.dot(up) < r * 0.3) return -1;
  const u = (p.dot(ahead) - (length * 0.42 + r) * 1.02) / (length * 0.32 + r * 0.42);
  const v = p.dot(side) / (r * 0.8);
  return 1 - (Math.abs(u) ** 3 + Math.abs(v) ** 3);
}
const nail = (x, y, z) => Math.max(nailAt(thumb, x, y, z), ...fingers.map((f) => nailAt(f, x, y, z)));

function hand(x, y, z) {
  const p = palm(x, y, z);
  // Fingers do not melt into each other, only into the palm.
  let d = 1;
  for (const f of fingers) d = Math.min(d, smin(p, f.sdf(x, y, z), 0.007));
  d = smin(d, thumb.sdf(x, y, z), 0.011);
  return Math.abs(d) < 0.003 ? d - 0.00045 * step(-0.12, 0.12, nail(x, y, z)) : d;
}

const NAIL = COLORS.skin.clone().lerp(COLORS.blush, 0.2).offsetHSL(0, -0.05, 0.07);
function paint(x, y, z) {
  const p = new V(x, y, z);
  let red = 0.1 + 0.12 * step(0.002, -0.008, y);
  for (const { parts } of [...fingers, thumb]) {
    parts.forEach((part, k) => {
      const joint = Math.exp(-(p.distanceToSquared(part.at) / 0.00012)) * step(-0.002, 0.006, p.clone().sub(part.at).dot(part.up));
      red = Math.max(red, joint * (k ? 0.42 : 0.36));
    });
    const last = parts.at(-1);
    red = Math.max(red, 0.45 * step(last.length * 0.4, last.length + last.r, p.clone().sub(last.at).dot(last.ahead)) * step(0.013, 0.009, p.clone().sub(last.at).cross(last.ahead).length()));
  }
  const c = COLORS.skin.clone().lerp(COLORS.blush, red);
  return { color: c.lerp(NAIL, step(-0.05, 0.12, nail(x, y, z))).toArray(), quiet: step(0.012, -0.006, z) };
}

/** Which bones move each point of the hand. */
function weights(x, y, z) {
  const ds = [thumb, ...fingers].map((f) => f.sdf(x, y, z));
  const nearest = ds.indexOf(Math.min(...ds));
  const { name, parts } = [thumb, ...fingers][nearest];
  const isThumb = nearest === 0;
  const soft = isThumb ? [0.016, 0.0065, 0.005] : [0.0085, 0.0048, 0.004];
  const p = new V(x, y, z);
  const w = parts.map((part, k) => step(-soft[k], soft[k], p.clone().sub(part.at).dot(part.edge)));
  if (isThumb) w[0] *= step(-0.007, 0.007, palm(x, y, z) - ds[0]);
  return [['hand', 1 - w[0]], [`${name}0`, w[0] * (1 - w[1])], [`${name}1`, w[0] * w[1] * (1 - w[2])], [`${name}2`, w[0] * w[1] * w[2]]].map(([bone, k]) => [boneAt[`${bone}-`], k]);
}

export const HAND = { sdf: hand, paint, bones: weights, min: [-0.048, -0.06, -0.032], max: [0.075, 0.026, 0.165] };
