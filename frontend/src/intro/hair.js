import * as THREE from 'three';
import { scalp, mask, lipsAt, hairAt, beardAt, beardThick, browLine, BROW_ENDS, step } from './headshape.js';

// Hair, eyebrows and beard made of locks: flat pointed leaves that follow the head. They are made when
// the page loads, so they add nothing to the download. Units are those of the head.

const V = THREE.Vector3;

/** Random numbers that are always the same, so he has the same hair on every visit. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalOf(shape, p, out) {
  const h = 0.0008;
  const d = shape(p.x, p.y, p.z);
  return out.set(shape(p.x + h, p.y, p.z) - d, shape(p.x, p.y + h, p.z) - d, shape(p.x, p.y, p.z + h) - d).normalize();
}

const tmpN = new V();
/** Moves a point onto the surface. */
function settle(shape, p) {
  for (let i = 0; i < 3; i++) p.addScaledVector(normalOf(shape, p, tmpN), -shape(p.x, p.y, p.z));
  return p;
}

/** Collects locks into one mesh. */
class Locks {
  constructor() {
    this.position = [];
    this.normal = [];
    this.tangent = [];
    this.color = [];
    this.extra = [];
    this.index = [];
  }

  /**
   * One lock. flow(p, n, t, out) says where it grows, lift(t) how far from the head it is, and tone is
   * how light it is. under is the shade at the root. round is how much it takes the light on its own:
   * with 0 the whole hair is lit as one smooth shape.
   */
  add(shape, root, { flow, length, width, thick = 0.36, lift, tone, under = 0.6, steps = 6, sides = 5, point = 0.75, round = 0.42 }) {
    const p = settle(shape, root.clone());
    const line = [];
    const n = new V();
    const f = new V();
    const before = new V();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      normalOf(shape, p, n);
      line.push({ at: p.clone().addScaledVector(n, lift(t)), n: n.clone() });
      flow(p, n, t, f).projectOnPlane(n).normalize();
      // Where two directions meet, hair would tie a knot: that lock is left out.
      if (i > 0 && f.dot(before) < 0.6) return;
      before.copy(f);
      p.addScaledVector(f, length / steps);
      settle(shape, p);
    }
    const start = this.position.length / 3;
    const seed = (start * 0.0137) % 1;
    const dir = new V();
    const across = new V();
    const up = new V();
    const look = new V();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      dir.subVectors(line[Math.min(steps, i + 1)].at, line[Math.max(0, i - 1)].at).normalize();
      across.crossVectors(dir, line[i].n).normalize();
      up.crossVectors(across, dir).normalize();
      // Narrow at the root, widest soon after, and closing in a point.
      const w = width * (0.55 + 0.45 * Math.sin(Math.min(1, t * 2.2) * (Math.PI / 2))) * Math.pow(1 - Math.pow(t, 2.4), point);
      const h = w * thick;
      for (let k = 0; k < sides; k++) {
        // More points on the side that is seen.
        const a = sides > 4 ? (k / (sides - 1)) * Math.PI * (k === sides - 1 ? 1.5 : 1.3333) : (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const q = line[i].at;
        this.position.push(q.x + across.x * c * w * 0.5 + up.x * s * h * 0.5, q.y + across.y * c * w * 0.5 + up.y * s * h * 0.5, q.z + across.z * c * w * 0.5 + up.z * s * h * 0.5);
        look.set(0, 0, 0).addScaledVector(across, c * 0.8).addScaledVector(up, s).normalize().multiplyScalar(round).addScaledVector(line[i].n, 1 - round).normalize();
        this.normal.push(look.x, look.y, look.z);
        this.tangent.push(across.x, across.y, across.z, 1);
        const light = tone * (0.75 + t * 0.5);
        this.color.push(light, light, light);
        // Shade, and where this point is on the lock, to draw fine hairs on it.
        this.extra.push(under * (1 - step(0.05, 0.55, t)) + (s < -0.2 ? 0.35 : 0), c * 0.5 + 0.5, t, seed);
      }
    }
    for (let i = 0; i < steps; i++) for (let k = 0; k < sides; k++) {
      const a = start + i * sides + k;
      const b = start + i * sides + ((k + 1) % sides);
      this.index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['tangent', 4], ['color', 3], ['extra', 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(this[name], size));
    g.setIndex(this.index);
    return g;
  }
}

/** Points spread evenly over a sphere around c, moved onto the surface. */
function spread(count, c, shape, random, keep) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963 + (random() - 0.5) * 0.5;
    const p = settle(shape, new V(c.x + Math.cos(a) * r * 0.09, c.y + y * 0.09, c.z + Math.sin(a) * r * 0.09));
    if (keep(p)) list.push(p);
  }
  return list;
}

const CENTRE = new V(0, 0.03, -0.012);
const CROWN = new V(0.012, 0.112, -0.056);

/** How much a point belongs to the long hair on top, from 0 to 1. */
const topOf = (p) => step(0.05, 0.092, p.y + Math.max(0, p.z) * 0.14);

const tmpS = new V();
/** The way the hair grows: from the crown down at the back and sides, and to his right at the front. */
function grow(p, out) {
  const top = topOf(p);
  const ahead = step(-0.04, 0.04, p.z) * top;
  out.subVectors(p, CROWN).normalize();
  // Down and a bit back over the ears.
  out.y -= (1 - top) * 1.7;
  out.z -= (1 - top) * 0.3 * step(-0.06, 0.02, p.z);
  // The front is swept to one side: up over the forehead on his left, falling on his right.
  const fall = step(0.015, -0.03, p.x);
  // On his left it starts from a side parting, over the short hair.
  const over = ahead * (1 - step(0.046, 0.066, p.x));
  out.x -= over * 1.5;
  out.y -= (ahead - over) * 0.9;
  out.y += over * (0.45 - fall * 1.05);
  // Close to the crown they turn around it.
  const spin = 1 - step(0.004, 0.04, p.distanceTo(CROWN));
  out.addScaledVector(tmpS.set(out.z, 0, -out.x), spin * 0.9);
  out.z += over * 0.3;
  return out;
}

/** The hair: a dark cap that hides the head, and the locks over it. */
export function hairGeometry(light = false) {
  const random = seeded(7);
  const locks = new Locks();
  const vary = (k) => 1 + (random() - 0.5) * 2 * k;
  const put = (p, extra = {}) => {
    const top = topOf(p);
    const h = hairAt(p.x, p.y, p.z);
    const edge = step(0, 0.03, h);
    // Fewer and shorter towards the nape, so they never end in a line.
    const low = 1 - step(0.002, 0.034, h + random() * 0.012);
    if (p.z < 0.01 && random() < low * 0.8) return;
    const turn = (random() - 0.5) * (0.35 + top * (extra.raise ? 0.1 : 0.3));
    const swirl = (random() - 0.5) * (0.4 + top * 1.2);
    const side = step(0.05, 0.07, Math.abs(p.x));
    // Flat at the parting too.
    const part = step(0.034, 0.05, p.x) * step(-0.035, 0, p.z);
    const high = (0.0032 + top * 0.0145 * (1 - Math.max(side * 0.45, part * 0.55))) * (0.2 + 0.8 * edge) * vary(0.2) + (extra.raise ?? 0);
    const tip = 0.3 + random() * 0.4;
    const axis = new V();
    locks.add(scalp, p, {
      flow: (q, n, t, out) => grow(q, out).applyAxisAngle(axis.copy(n), turn + Math.sin(t * 3) * swirl * 0.35),
      length: (0.019 + top * 0.034) * (0.5 + 0.5 * edge) * vary(0.2 + low * 0.25),
      width: (0.0058 + top * 0.0038) * (0.6 + 0.4 * edge) * vary(0.3),
      lift: (t) => high * Math.sin(Math.min(1, 0.32 + t * 1.5) * (Math.PI / 2)) * (1 - t * t * (1 - tip)),
      tone: 0.7 + random() * 0.6,
      steps: light ? 4 : 6,
      sides: light ? 4 : 5,
      ...extra,
    });
  };
  const inHair = (p) => hairAt(p.x, p.y, p.z) > 0.001;
  for (const p of spread(light ? 560 : 1650, CENTRE, scalp, random, inHair)) put(p);
  // A second layer on top, for volume.
  for (const p of spread(light ? 150 : 480, CENTRE, scalp, random, (q) => inHair(q) && topOf(q) > 0.5 && !(q.x > 0.036 && q.z > -0.03))) put(p, { raise: 0.001 + random() * 0.003, under: 0.3 });
  // The crown, where they all start.
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4;
    const r = 0.0015 + (i / 40) * 0.011;
    put(CROWN.clone().add(new V(Math.cos(a) * r, 0.01, Math.sin(a) * r)), { length: 0.036 * vary(0.2), raise: 0.0025, under: 0.15 });
  }
  // The fringe: a few thin locks that fall over the forehead on his right.
  for (const [x, long, lean] of [[-0.058, 0.03, -0.3], [-0.05, 0.036, -0.22], [-0.043, 0.042, -0.12], [-0.036, 0.038, 0], [-0.03, 0.041, -0.16], [-0.023, 0.043, 0.06], [-0.016, 0.044, -0.08], [-0.01, 0.043, 0.02], [-0.004, 0.036, -0.12]]) {
    const root = new V(x, 0.09 - Math.abs(x) * 0.12, 0.075);
    for (const twin of [0, 1]) {
      locks.add(scalp, root.clone().add(new V(twin * 0.0035, twin * 0.002, 0)), {
        flow: (q, n, t, out) => out.set(lean + (0.5 - t) * -0.35 + twin * 0.1, -1, 0.3),
        length: long * (1 - twin * 0.22), width: 0.0056 - twin * 0.0014, thick: 0.4,
        lift: (t) => (0.0085 + twin * 0.0015) * Math.sin((0.25 + t * 0.62) * Math.PI) + 0.0012,
        tone: 0.75 + random() * 0.45, under: 0.35, steps: 7, sides: light ? 4 : 5, point: 1.1,
      });
    }
  }
  return { locks: locks.geometry(), cap: capGeometry() };
}

/** The bottom layer of the hair: the head again, a bit bigger, down to where the hair starts. */
function capGeometry() {
  const g = new THREE.SphereGeometry(0.09, 48, 36);
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  const v = new V();
  const n = new V();
  const keep = [];
  for (let i = 0; i < p.count; i++) {
    settle(scalp, v.fromBufferAttribute(p, i).add(CENTRE));
    const h = hairAt(v.x, v.y, v.z);
    keep.push(h > (v.z < 0 ? 0.016 : -0.004));
    normalOf(scalp, v, n);
    v.addScaledVector(n, step(0, 0.03, h) * (0.001 + topOf(v) * 0.0112 * (1 - Math.max(step(0.05, 0.07, Math.abs(v.x)) * 0.4, step(0.034, 0.05, v.x) * step(-0.035, 0, v.z) * 0.5))) - 0.0006);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setIndex([...g.index.array].filter((_, i, all) => [0, 1, 2].every((k) => keep[all[Math.floor(i / 3) * 3 + k]])));
  g.computeVertexNormals();
  return g;
}

/** Hairs of the eyebrows, over the dark skin under them. */
export function browGeometry() {
  const random = seeded(3);
  const locks = new Locks();
  const [from, to] = BROW_ENDS;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 96; i++) {
      const t = i / 95;
      const ax = from + t * (to - from - 0.006);
      const [mid, thick] = browLine(ax);
      const [next] = browLine(ax + 0.002);
      const row = ((i * 0.618) % 1) * 2 - 1;
      // They follow the line of the eyebrow: up near the nose, and closing towards the middle after.
      const up = (next - mid) / 0.002 + 0.9 * (1 - step(0, 0.3, t)) - row * 0.45 * step(0.2, 0.6, t);
      locks.add(mask, new V(s * ax, mid + row * thick * 0.36, 0.09 - t * t * 0.018), {
        flow: (q, n, k, out) => out.set(s, up - k * 0.12, -0.2),
        length: 0.0092 * (1 - step(0.7, 1, t) * 0.35) * (0.85 + random() * 0.3), width: 0.0019 + (thick / 0.0098) * 0.0009, thick: 0.6,
        lift: (k) => 0.0004 + 0.0013 * Math.sin(k * Math.PI),
        tone: 0.8 + random() * 0.4, under: 0.2, steps: 3, sides: 4, round: 0.4,
      });
    }
  }
  return locks.geometry();
}

/** Short beard hairs, so its outline is not smooth. The rest is drawn on the skin, or comes from the photo. */
export function beardGeometry(light = false) {
  const random = seeded(11);
  const locks = new Locks();
  const centre = new V(0, -0.05, 0.02);
  const thick = (p) => beardAt(p.x, p.y, p.z) * beardThick(p.x, p.y);
  for (const p of spread(light ? 1100 : 4600, centre, mask, random, (q) => q.y < 0.03 && thick(q) > 0.4 + random() * 0.36 + step(0.045, 0.075, q.z) * random() * 0.5 && lipsAt(q.x, q.y) < -0.0016)) {
    const much = thick(p);
    const lip = p.y > -0.062 && Math.abs(p.x) < 0.04 && p.z > 0.05;
    const lean = (random() - 0.5) * 0.7;
    locks.add(mask, p, {
      // Down and out; the moustache opens to both sides, and under the chin they go back.
      flow: (q, n, t, out) => (lip ? out.set(Math.sign(q.x) * 1.1 + lean, -0.75, 0) : out.set(q.x * 9 + lean, -1, 0.15 - 2.5 * step(0.1, 0.7, -n.y))),
      length: Math.min(0.0048 + 0.0016 * step(0.05, 0.1, -p.y), lip ? Math.max(0.003, -lipsAt(p.x, p.y) * 1.1) : 1) * (0.75 + random() * 0.5), width: ((light ? 0.0018 : 0.0009) + random() * 0.0005) * (0.45 + 0.55 * much), thick: 0.6,
      lift: (t) => (0.0002 + t * 0.001) * much,
      tone: 0.75 + random() * 0.75, under: 0.3, steps: 2, sides: 3, round: 0.35,
    });
  }
  return locks.geometry();
}
