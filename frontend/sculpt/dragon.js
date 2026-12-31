import { Color } from 'three';
import { ellipsoid, roundCone, sphere, smin, smax } from '../src/intro/sdf.js';
import { step } from '../src/intro/headshape.js';
import { JOINTS } from '../src/intro/dragon.js';
import { THINGS } from '../src/intro/theme.js';

// Bug, the pet dragon, in one piece: a big head, a round belly and short legs, like a vinyl toy.
// Units are metres, the origin is between his feet and he faces +z. Both sides are the same.

const trunk = ellipsoid(0, 0.0255, -0.003, 0.0165, 0.0165, 0.0225);
const chest = ellipsoid(0, 0.029, 0.009, 0.0135, 0.0145, 0.0125);
const neck = roundCone([0, 0.032, 0.011], [0, 0.048, 0.019], 0.0115, 0.0098);
const skull = ellipsoid(0, 0.0595, 0.0205, 0.0172, 0.0152, 0.0165);
const snout = ellipsoid(0, 0.0543, 0.0352, 0.0122, 0.0086, 0.0112);
const cheek = sphere(0.0098, 0.0525, 0.0265, 0.0078);
const brow = sphere(0.0088, 0.0698, 0.0258, 0.0062);
const nostril = sphere(0.0044, 0.0597, 0.0449, 0.0017);
const smile = [roundCone([0, 0.0492, 0.0462], [0.0075, 0.0503, 0.0428], 0.0009, 0.0009), roundCone([0.0075, 0.0503, 0.0428], [0.0122, 0.0533, 0.0352], 0.0009, 0.0011)];
const horn = roundCone([0.0082, 0.071, 0.0145], [0.0132, 0.0845, 0.0065], 0.0041, 0.0012);
const ear = roundCone([0.0145, 0.0625, 0.0125], [0.0272, 0.0682, 0.004], 0.0044, 0.0017);

const tail = [[0, 0.0215, -0.018, 0.0105], [0, 0.0125, -0.036, 0.0068], [0, 0.0092, -0.05, 0.0046], [0, 0.0125, -0.0635, 0.0028]];
const tailParts = tail.slice(1).map(([x, y, z, r], i) => roundCone(tail[i].slice(0, 3), [x, y, z], tail[i][3], r));
const leaf = ellipsoid(0, 0.0145, -0.0705, 0.0072, 0.0024, 0.0078);

const legs = [
  { shape: [roundCone([0.0112, 0.02, 0.0118], [0.0125, 0.0065, 0.0135], 0.0066, 0.0056), ellipsoid(0.0128, 0.0046, 0.016, 0.0068, 0.0046, 0.0086)], toe: [0.0128, 0.0238] },
  { shape: [ellipsoid(0.0128, 0.0178, -0.0118, 0.0082, 0.0108, 0.0106), roundCone([0.014, 0.012, -0.012], [0.0142, 0.0056, -0.0095], 0.0058, 0.0052), ellipsoid(0.0145, 0.0046, -0.006, 0.0068, 0.0046, 0.0086)], toe: [0.0145, 0.0018] },
];
const claws = legs.map(({ toe: [x, z] }) => [-0.0038, 0, 0.0038].map((dx) => sphere(x + dx, 0.0033, z - Math.abs(dx) * 0.25, 0.0019)));

// Spikes from the head to the tail: where each starts, and where it points.
const spikes = [[0.0738, 0.0115, 0.0068, -0.004], [0.0683, 0.0035, 0.005, -0.0065], [0.0425, -0.0045, 0.0075, -0.0045], [0.0395, -0.0135, 0.0068, -0.0055], [0.0315, -0.0225, 0.0055, -0.006], [0.0215, -0.0315, 0.0048, -0.0045], [0.0155, -0.0425, 0.004, -0.0025]]
  .map(([y, z, up, back]) => roundCone([0, y, z], [0, y + up, z + back], 0.0035, 0.0011));

const nearest = (list, x, y, z) => Math.min(...list.map((f) => f(x, y, z)));
const leg = ({ shape }, x, y, z) => shape.reduce((d, f) => smin(d, f(x, y, z), 0.004), 1);
const body = (x, y, z) => tailParts.reduce((d, f) => smin(d, f(x, y, z), 0.005), smin(smin(trunk(x, y, z), chest(x, y, z), 0.008), neck(x, y, z), 0.008));

/** Bands across the belly: above zero on the lines between them. */
const bands = (y, z) => step(0.6, 1, Math.cos((y * 0.8 + z * 0.55) * 1250));
/** The soft yellow front, from the chin to the belly. */
const front = (ax, y, z) => step(0.0112, 0.0092, ax) * Math.max(step(0.0125, 0.0155, z) * step(0.0475, 0.045, y), step(0.0148, 0.0122, y) * step(-0.022, -0.017, z) * step(0.018, 0.016, z));
const chin = (ax, y, z) => step(0.0505, 0.0492, y - ax * ax * 14) * step(0.017, 0.021, z) * step(0.04, 0.042, y);

function dragon(x, y, z) {
  const ax = Math.abs(x);
  let d = body(ax, y, z);
  let head = smin(skull(ax, y, z), snout(ax, y, z), 0.0065);
  head = smin(head, cheek(ax, y, z), 0.005);
  head = smin(head, brow(ax, y, z), 0.004);
  head = smin(head, ear(ax, y, z), 0.004);
  head = smax(head, -nostril(ax, y, z), 0.0012);
  head = smax(head, -nearest(smile, ax, y, z), 0.0016);
  d = smin(d, head, 0.006);
  for (const l of legs) d = smin(d, leg(l, ax, y, z), 0.004);
  d = smin(d, leaf(ax, y, z), 0.003);
  if (Math.abs(d) < 0.004) d += 0.00035 * bands(y, z) * front(ax, y, z);
  return Math.min(smin(d, nearest(spikes, ax, y, z), 0.0016), horn(ax, y, z), nearest(claws.flat(), ax, y, z));
}

const { body: GREEN, belly: YELLOW, horn: HORN, spike: SPIKE, blush: BLUSH, line: LINE } = Object.fromEntries(Object.entries(THINGS.dragon).map(([k, v]) => [k, new Color(v)]));
function paint(x, y, z) {
  const ax = Math.abs(x);
  const c = GREEN.clone();
  // Darker on top, like a toy that comes out of a mould with two paints.
  c.lerp(SPIKE, 0.35 * step(0.036, 0.046, y) * step(0.006, -0.01, z));
  c.lerp(YELLOW, Math.max(front(ax, y, z), chin(ax, y, z)));
  c.lerp(SPIKE, 0.25 * front(ax, y, z) * bands(y, z));
  c.lerp(BLUSH, 0.6 * step(0.0048, 0.0018, Math.hypot(ax - 0.0148, y - 0.0545, z - 0.0315)));
  const near = (d) => step(0.0008, 0.0002, d);
  c.lerp(SPIKE, near(Math.min(nearest(spikes, ax, y, z), leaf(ax, y, z))));
  c.lerp(HORN, near(Math.min(horn(ax, y, z), nearest(claws.flat(), ax, y, z))));
  c.lerp(LINE, 0.75 * step(0.0008, 0.0001, Math.min(nostril(ax, y, z) + 0.0004, nearest(smile, ax, y, z))));
  return { color: c.toArray() };
}

const at = Object.fromEntries(Object.keys(JOINTS).map((name, i) => [name, i]));
/** Which bones move each point. */
function bones(x, y, z) {
  const ax = Math.abs(x);
  const head = step(0.037, 0.05, y + (z - 0.015) * 0.5) * step(-0.006, 0.004, z + (y - 0.05) * 0.4);
  const along = [[-0.017, -0.026], [-0.032, -0.041], [-0.046, -0.055]].map(([a, b]) => step(a, b, z) * (1 - head));
  const list = [['head', head], ['tail0', along[0] - along[1]], ['tail1', along[1] - along[2]], ['tail2', along[2]]];
  let rest = 1 - head - along[0];
  const back = z < 0 ? 1 : 0;
  const own = step(-0.0025, 0.0035, body(ax, y, z) - leg(legs[back], ax, y, z)) * step(0.024, 0.014, y) * rest;
  list.push([`leg${back * 2 + (x > 0 ? 1 : 0)}`, own]);
  rest -= own;
  return [...list, ['body', rest]].map(([name, w]) => [at[name], w]);
}

export const DRAGON = { sdf: dragon, paint, bones, min: [-0.032, -0.002, -0.081], max: [0.032, 0.088, 0.05] };
