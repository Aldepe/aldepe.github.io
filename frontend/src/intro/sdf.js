import * as THREE from 'three';

// Shapes described as "distance to the surface" functions. Soft unions blend
// them like clay on a sculpture, and surfaceNets turns the result into a mesh.

export function sphere(cx, cy, cz, r) {
  return (x, y, z) => Math.hypot(x - cx, y - cy, z - cz) - r;
}

export function ellipsoid(cx, cy, cz, rx, ry, rz) {
  return (x, y, z) => {
    const px = (x - cx) / rx;
    const py = (y - cy) / ry;
    const pz = (z - cz) / rz;
    const k0 = Math.hypot(px, py, pz);
    const k1 = Math.hypot(px / rx, py / ry, pz / rz);
    return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}

/** A capsule that can be thicker at one end. */
export function roundCone(a, b, r1, r2) {
  const bax = b[0] - a[0];
  const bay = b[1] - a[1];
  const baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  return (x, y, z) => {
    const pax = x - a[0];
    const pay = y - a[1];
    const paz = z - a[2];
    const yy = pax * bax + pay * bay + paz * baz;
    const zz = yy - l2;
    const qx = pax * l2 - bax * yy;
    const qy = pay * l2 - bay * yy;
    const qz = paz * l2 - baz * yy;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
}

export function roundBox(cx, cy, cz, hx, hy, hz, r) {
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - hx + r;
    const qy = Math.abs(y - cy) - hy + r;
    const qz = Math.abs(z - cz) - hz + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
}

/** A ring lying flat (around the y axis). */
export function torus(cx, cy, cz, R, r, sx = 1, sz = 1) {
  return (x, y, z) => {
    const qx = Math.hypot((x - cx) / sx, (z - cz) / sz) - R;
    return Math.hypot(qx, y - cy) - r;
  };
}

/** Soft union: blends two shapes with a fillet of size k. */
export function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

export function smax(a, b, k) {
  return -smin(-a, -b, k);
}

export function blend(k, ...shapes) {
  return (x, y, z) => {
    let d = shapes[0](x, y, z);
    for (let i = 1; i < shapes.length; i++) d = smin(d, shapes[i](x, y, z), k);
    return d;
  };
}

// --- Noise ------------------------------------------------------------------

function hash(i, j, k) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise(x, y, z) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const fx = x - i;
  const fy = y - j;
  const fz = z - k;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const w = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v),
    w,
  );
}

// --- Meshing ------------------------------------------------------------------

const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

// Sculpting is slow, so the site does it once at build time (scripts/bake-hero.js).
// The pieces are saved in the order they are made, and the page hands them back
// in the same order instead of sculpting again.
let saved = null;
let ready = null;
let detail = 1;

/** Starts keeping every mesh that is made. k makes the cells bigger (less detail). */
export function startSaving(k = 1) {
  saved = [];
  detail = k;
  return saved;
}

export function stopSaving() {
  saved = null;
  detail = 1;
}

/** Meshes made at build time, used instead of sculpting. */
export function useBaked(list) {
  ready = list;
}

/**
 * Builds a smooth mesh of the surface where sdf is zero, inside the box min..max.
 * colorFn gives the colour of each point. scene, if given, darkens the vertices
 * that sit in folds and corners (ambient occlusion).
 */
export function meshSdf(sdf, min, max, cell, colorFn, scene) {
  if (ready?.length) return ready.shift();
  const g = sculpt(sdf, min, max, cell * detail, colorFn, scene);
  // A copy, because some callers move the mesh afterwards.
  saved?.push(g.clone());
  return g;
}

function sculpt(sdf, min, max, cell, colorFn, scene) {
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1;
  const ny = Math.ceil((max[1] - min[1]) / cell) + 1;
  const nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const values = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        values[at(i, j, k)] = sdf(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
      }
    }
  }

  const vertexOf = new Int32Array(nx * ny * nz).fill(-1);
  const positions = [];
  const corner = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const [a, b, d] = CORNERS[c];
          corner[c] = values[at(i + a, j + b, k + d)];
          if (corner[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (const [e0, e1] of EDGES) {
          const v0 = corner[e0];
          const v1 = corner[e1];
          if (v0 < 0 === v1 < 0) continue;
          const t = v0 / (v0 - v1);
          sx += CORNERS[e0][0] + (CORNERS[e1][0] - CORNERS[e0][0]) * t;
          sy += CORNERS[e0][1] + (CORNERS[e1][1] - CORNERS[e0][1]) * t;
          sz += CORNERS[e0][2] + (CORNERS[e1][2] - CORNERS[e0][2]) * t;
          n++;
        }
        vertexOf[at(i, j, k)] = positions.length / 3;
        positions.push(min[0] + (i + sx / n) * cell, min[1] + (j + sy / n) * cell, min[2] + (k + sz / n) * cell);
      }
    }
  }

  const index = [];
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const inside = values[at(i, j, k)] < 0;
        if (inside !== values[at(i + 1, j, k)] < 0) {
          quad(vertexOf[at(i, j, k)], vertexOf[at(i, j - 1, k)], vertexOf[at(i, j - 1, k - 1)], vertexOf[at(i, j, k - 1)]);
        }
        if (inside !== values[at(i, j + 1, k)] < 0) {
          quad(vertexOf[at(i, j, k)], vertexOf[at(i, j, k - 1)], vertexOf[at(i - 1, j, k - 1)], vertexOf[at(i - 1, j, k)]);
        }
        if (inside !== values[at(i, j, k + 1)] < 0) {
          quad(vertexOf[at(i, j, k)], vertexOf[at(i - 1, j, k)], vertexOf[at(i - 1, j - 1, k)], vertexOf[at(i, j - 1, k)]);
        }
      }
    }
  }

  // Normals from the shape itself, so the surface looks smooth.
  const count = positions.length / 3;
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const occlusion = new Float32Array(count);
  const h = cell * 0.5;
  for (let v = 0; v < count; v++) {
    const x = positions[v * 3];
    const y = positions[v * 3 + 1];
    const z = positions[v * 3 + 2];
    const gx = sdf(x + h, y, z) - sdf(x - h, y, z);
    const gy = sdf(x, y + h, z) - sdf(x, y - h, z);
    const gz = sdf(x, y, z + h) - sdf(x, y, z - h);
    const len = Math.hypot(gx, gy, gz) || 1;
    normals[v * 3] = gx / len;
    normals[v * 3 + 1] = gy / len;
    normals[v * 3 + 2] = gz / len;
    const c = colorFn(x, y, z);
    colors.set(c, v * 3);
    let ao = 1;
    if (scene) {
      let dark = 0;
      for (let s = 1; s <= 5; s++) {
        const dist = s * 0.006;
        const d = scene(x + (gx / len) * dist, y + (gy / len) * dist, z + (gz / len) * dist);
        dark += (dist - d) / 2 ** s;
      }
      ao = THREE.MathUtils.clamp(1 - dark * 18, 0, 1);
    }
    occlusion[v] = ao;
  }

  // Make every triangle face outwards.
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const ux = positions[b * 3] - positions[a * 3];
    const uy = positions[b * 3 + 1] - positions[a * 3 + 1];
    const uz = positions[b * 3 + 2] - positions[a * 3 + 2];
    const wx = positions[c * 3] - positions[a * 3];
    const wy = positions[c * 3 + 1] - positions[a * 3 + 1];
    const wz = positions[c * 3 + 2] - positions[a * 3 + 2];
    const fx = uy * wz - uz * wy;
    const fy = uz * wx - ux * wz;
    const fz = ux * wy - uy * wx;
    if (fx * normals[a * 3] + fy * normals[a * 3 + 1] + fz * normals[a * 3 + 2] < 0) {
      index[t + 1] = c;
      index[t + 2] = b;
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(occlusion, 1));
  g.setIndex(index);
  return g;
}
