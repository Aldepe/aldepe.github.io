import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';

// Turns "distance to the surface" functions into meshes. Only runs when the site is built: the page
// downloads the result.

const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const BLOCK = 5;

/** Distances on a grid. Blocks far from the surface are skipped: only their sign matters. */
function sample(sdf, min, cell, [nx, ny, nz]) {
  const values = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k);
  const reach = cell * BLOCK * 0.5 * Math.sqrt(3) * 1.9 + cell;
  const active = [];
  for (let k = 0; k < nz; k += BLOCK) {
    for (let j = 0; j < ny; j += BLOCK) {
      for (let i = 0; i < nx; i += BLOCK) {
        const c = BLOCK / 2;
        const d = sdf(min[0] + (i + c) * cell, min[1] + (j + c) * cell, min[2] + (k + c) * cell);
        if (Math.abs(d) < reach) active.push([i, j, k]);
        else {
          for (let c3 = k; c3 <= Math.min(k + BLOCK, nz - 1); c3++) for (let b = j; b <= Math.min(j + BLOCK, ny - 1); b++) for (let a = i; a <= Math.min(i + BLOCK, nx - 1); a++) values[at(a, b, c3)] = Math.sign(d);
        }
      }
    }
  }
  for (const [i, j, k] of active) {
    for (let c = k; c <= Math.min(k + BLOCK, nz - 1); c++) for (let b = j; b <= Math.min(j + BLOCK, ny - 1); b++) for (let a = i; a <= Math.min(i + BLOCK, nx - 1); a++) {
      values[at(a, b, c)] = sdf(min[0] + a * cell, min[1] + b * cell, min[2] + c * cell);
    }
  }
  return values;
}

/** One point per cell that the surface crosses, joined with the points of the cells next to it. */
function surface(sdf, min, max, cell) {
  const size = [0, 1, 2].map((a) => Math.ceil((max[a] - min[a]) / cell) + 1);
  const [nx, ny, nz] = size;
  const values = sample(sdf, min, cell, size);
  const at = (i, j, k) => i + nx * (j + ny * k);
  const vertexOf = new Int32Array(nx * ny * nz).fill(-1);
  const positions = [];
  const corner = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let bits = 0;
    for (let c = 0; c < 8; c++) {
      const [a, b, d] = CORNERS[c];
      corner[c] = values[at(i + a, j + b, k + d)];
      if (corner[c] < 0) bits |= 1 << c;
    }
    if (bits === 0 || bits === 255) continue;
    const sum = [0, 0, 0];
    let n = 0;
    for (const [e0, e1] of EDGES) {
      const [v0, v1] = [corner[e0], corner[e1]];
      if (v0 < 0 === v1 < 0) continue;
      const t = v0 / (v0 - v1);
      for (let a = 0; a < 3; a++) sum[a] += CORNERS[e0][a] + (CORNERS[e1][a] - CORNERS[e0][a]) * t;
      n++;
    }
    vertexOf[at(i, j, k)] = positions.length / 3;
    positions.push(min[0] + (i + sum[0] / n) * cell, min[1] + (j + sum[1] / n) * cell, min[2] + (k + sum[2] / n) * cell);
  }
  const index = [];
  const quad = (inside, a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (inside) index.push(a, b, c, a, c, d);
    else index.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = values[at(i, j, k)] < 0;
    if (inside !== values[at(i + 1, j, k)] < 0) quad(inside, vertexOf[at(i, j, k)], vertexOf[at(i, j - 1, k)], vertexOf[at(i, j - 1, k - 1)], vertexOf[at(i, j, k - 1)]);
    if (inside !== values[at(i, j + 1, k)] < 0) quad(inside, vertexOf[at(i, j, k)], vertexOf[at(i, j, k - 1)], vertexOf[at(i - 1, j, k - 1)], vertexOf[at(i - 1, j, k)]);
    if (inside !== values[at(i, j, k + 1)] < 0) quad(inside, vertexOf[at(i, j, k)], vertexOf[at(i - 1, j, k)], vertexOf[at(i - 1, j - 1, k)], vertexOf[at(i, j - 1, k)]);
  }
  return { positions: new Float32Array(positions), index: new Uint32Array(index) };
}

function normalAt(sdf, x, y, z, h, out) {
  const gx = sdf(x + h, y, z) - sdf(x - h, y, z);
  const gy = sdf(x, y + h, z) - sdf(x, y - h, z);
  const gz = sdf(x, y, z + h) - sdf(x, y, z - h);
  const len = Math.hypot(gx, gy, gz) || 1;
  out[0] = gx / len;
  out[1] = gy / len;
  out[2] = gz / len;
}

// Directions around the normal to look for things that cover a point.
const AROUND = [[0, 0, 1], ...[0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 3) * 0.72, Math.sin((i * Math.PI) / 3) * 0.72, 0.694])];

/** How covered a point is by its surroundings, from 0 (open) to 1. */
function cover(scene, p, n, far) {
  const t = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = new THREE.Vector3(...t).cross(new THREE.Vector3(...n)).normalize();
  const v = new THREE.Vector3(...n).cross(u);
  let sum = 0;
  for (const [a, b, c] of AROUND) {
    const d = [u.x * a + v.x * b + n[0] * c, u.y * a + v.y * b + n[1] * c, u.z * a + v.z * b + n[2] * c];
    let open = 1;
    for (let s = 1; s <= 5; s++) {
      const r = far * (s / 5) ** 1.4;
      const near = scene(p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r);
      open = Math.min(open, Math.max(0, near) / (r * 0.85));
    }
    sum += (1 - Math.min(1, open)) * (c === 1 ? 1.5 : 1);
  }
  return sum / (AROUND.length + 0.5);
}

// How much each number of a point counts when triangles are taken away: its normal, its colour, beard,
// outline and the mix of bones that move it.
const COUNTS = [0.5, 0.5, 0.5, 0.4, 0.4, 0.4, 0.5, 0.01, 0.3];
const N = COUNTS.length;

/** The four bones that move a point the most. Their weights add up to 1. */
function strongest(list) {
  const four = list.filter(([, w]) => w > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
  while (four.length < 4) four.push([0, 0]);
  const sum = four.reduce((s, [, w]) => s + w, 0);
  return { index: four.map(([i]) => i), weight: four.map(([, w]) => w / sum) };
}

/**
 * Sculpts one piece. paint(x, y, z) gives { color, beard, quiet } for each point; quiet is where the
 * outline fades, like the joints. scene is everything around, for the shade in folds. bones(x, y, z) says
 * which bones move the point. triangles is how many are left: they stay where the shape bends.
 */
export async function sculpt(sdf, { min, max, cell, paint, bones = null, scene = sdf, triangles, far = 0.045, thin = 0.012 }) {
  await MeshoptSimplifier.ready;
  let { positions, index } = surface(sdf, min, max, cell);
  let count = positions.length / 3;
  const n = [0, 0, 0];
  const details = new Float32Array(count * N);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = positions.subarray(i * 3, i * 3 + 3);
    normalAt(sdf, x, y, z, cell * 0.6, n);
    const { color, beard = 0, quiet = 0 } = paint(x, y, z);
    const moved = bones ? bones(x, y, z).reduce((sum, [bone, w]) => sum + ((bone * 0.37) % 1) * w, 0) : 0;
    details.set([...n, ...color, beard, quiet, moved], i * N);
  }
  if (index.length / 3 > triangles) {
    [index] = MeshoptSimplifier.simplifyWithAttributes(index, positions, 3, details, N, COUNTS, null, triangles * 3, 1, ['LockBorder']);
  }
  // Only the points still in use.
  const used = new Map();
  index = index.map((i) => (used.has(i) ? used.get(i) : (used.set(i, used.size), used.size - 1)));
  count = used.size;
  const out = { position: new Float32Array(count * 3), normal: new Float32Array(count * 3), color: new Float32Array(count * 3), extra: new Float32Array(count * 4) };
  if (bones) Object.assign(out, { skinIndex: new Uint8Array(count * 4), skinWeight: new Float32Array(count * 4) });
  for (const [from, to] of used) {
    const p = positions.subarray(from * 3, from * 3 + 3);
    const d = details.subarray(from * N, from * N + N);
    out.position.set(p, to * 3);
    out.normal.set(d.subarray(0, 3), to * 3);
    out.color.set(d.subarray(3, 6), to * 3);
    // Thin parts let light through: there is air again a bit further in.
    const inside = sdf(p[0] - d[0] * thin, p[1] - d[1] * thin, p[2] - d[2] * thin);
    out.extra.set([cover(scene, p, d, far), Math.min(1, Math.max(0, 1 + inside / (thin * 0.75))), d[6], 1 - d[7]], to * 4);
    if (bones) {
      const { index: list, weight } = strongest(bones(...p));
      out.skinIndex.set(list, to * 4);
      out.skinWeight.set(weight, to * 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(out.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(out.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(out.color, 3));
  g.setAttribute('extra', new THREE.BufferAttribute(out.extra, 4));
  if (bones) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(out.skinIndex, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(out.skinWeight, 4));
  }
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  return g;
}
