import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Round, inflated shapes for the furniture and the things on the desk.

/** Points around a rounded rectangle, only on its corners, so it can be stretched later without bending. */
function ring(w, h, r, steps) {
  const points = [];
  const k = Math.min(r, w / 2, h / 2);
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= steps; i++) {
      const a = ((from + i / steps) * Math.PI) / 2;
      points.push([sx * (w / 2 - k) + Math.cos(a) * k, sy * (h / 2 - k) + Math.sin(a) * k]);
    }
  }
  return points;
}

/**
 * Follows a rounded rectangle through several sections, each { w, h, r, z, y }, and closes the ends
 * that are asked for. The result is smooth all over.
 */
export function loft(sections, { steps = 6, capStart = false, capEnd = false } = {}) {
  const position = [];
  const index = [];
  const n = (steps + 1) * 4;
  for (const s of sections) for (const [x, y] of ring(s.w, s.h, s.r, steps)) position.push(x, y + (s.y ?? 0), s.z);
  for (let s = 0; s < sections.length - 1; s++) {
    for (let i = 0; i < n; i++) {
      const a = s * n + i;
      const b = s * n + ((i + 1) % n);
      index.push(a, b, a + n, b, b + n, a + n);
    }
  }
  const cap = (s, flip) => {
    const centre = position.length / 3;
    position.push(0, sections[s].y ?? 0, sections[s].z);
    for (let i = 0; i < n; i++) {
      const a = s * n + i;
      const b = s * n + ((i + 1) % n);
      if (flip) index.push(centre, b, a);
      else index.push(centre, a, b);
    }
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(sections.length - 1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A quarter circle from (0, 0) to (size, size), as [inset, height] pairs: the edge of a soft box. */
const edge = (size, steps = 5) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = (i / steps) * (Math.PI / 2);
  return [size * (1 - Math.sin(a)), size * (1 - Math.cos(a))];
});

/** A box with soft edges, lying on its back: w and h across, d deep. r rounds the corners, soft the edges. */
export function softBox(w, h, d, r, soft, steps = 6) {
  const rim = edge(Math.min(soft, d / 2));
  const at = ([inset], z) => ({ w: w - inset * 2, h: h - inset * 2, r: Math.max(r - inset, 0.0005), z });
  const back = rim.map((p) => at(p, -d / 2 + p[1]));
  const front = [...rim].reverse().map((p) => at(p, d / 2 - p[1]));
  return loft([...back, ...front], { steps, capStart: true, capEnd: true });
}

/** A cushion: a box with round edges and swollen sides. */
export function cushion(w, h, d, r, puff, parts = 10) {
  const g = new THREE.BoxGeometry(w, h, d, parts, parts, Math.max(4, Math.round(parts * 0.6)));
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const inner = new THREE.Vector3();
  const half = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // How far from the middle of its side, to swell the middle more than the edges.
    const swell = Math.cos((v.x / w) * Math.PI) * Math.cos((v.y / h) * Math.PI) + Math.cos((v.z / d) * Math.PI) * 0.3;
    inner.copy(v).clamp(half.clone().negate(), half);
    const out = v.clone().sub(inner);
    if (out.lengthSq() > 0) v.copy(inner).addScaledVector(out.normalize(), r);
    v.z += Math.sign(v.z) * puff * Math.max(0, swell);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const merged = mergeVertices(g, 1e-5);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Moves each side outwards by dx, keeping its corners: how the monitor follows the shape of the window.
 * Its back gets narrower, so there everything grows in proportion. half is how far the sides were.
 */
export function stretch(geometry, dx, back, half) {
  const p = geometry.attributes.position;
  const base = (geometry.userData.base ??= p.array.slice());
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3];
    p.setX(i, p.getZ(i) < back ? x * (1 + dx / half) : x + Math.sign(x) * dx);
  }
  p.needsUpdate = true;
  geometry.computeBoundingSphere();
}

/** Several shapes in one, each with its own colour, so they are drawn in one go. parts: [shape, colour] */
export function joined(parts) {
  return mergeGeometries(parts.map(([geometry, hex]) => {
    const rgb = new THREE.Color(hex).toArray();
    const colors = Float32Array.from({ length: geometry.attributes.position.count * 3 }, (_, i) => rgb[i % 3]);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.deleteAttribute('uv');
    return geometry;
  }));
}

export function canvasTexture(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The same shape for the other side of the body: turned like in a mirror, and moved by the bones of that side. */
export function mirrored(geometry, otherSide = 0) {
  const g = geometry.clone();
  for (const name of ['position', 'normal']) {
    const { array } = g.attributes[name];
    for (let i = 0; i < array.length; i += 3) array[i] *= -1;
  }
  const bones = g.attributes.skinIndex?.array;
  if (bones) for (let i = 0; i < bones.length; i++) bones[i] += otherSide;
  const index = g.index.array;
  for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
  return g;
}
