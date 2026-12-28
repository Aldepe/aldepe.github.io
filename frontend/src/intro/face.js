import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { solid, material, KIND } from './materials.js';
import { canvasTexture } from './shapes.js';
import { EYE, eyeEdge } from './headshape.js';

// The eyes, with lids that close, and the glasses. Units are those of the head.

/** White of the eye, iris and pupil, seen from the front. His are brown. */
export function eyeTexture({ iris: tones = ['#5a3216', '#7a4a24', '#4a2a14', '#1d100a'], size: R = 62, pupil = 27 } = {}) {
  return canvasTexture(256, 256, (ctx) => {
    const white = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
    white.addColorStop(0, '#fffdfa');
    white.addColorStop(0.75, '#f6efe9');
    white.addColorStop(1, '#d9b9ad');
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, 256, 256);
    const iris = ctx.createRadialGradient(128, 134, 8, 128, 128, R);
    [0, 0.55, 0.85, 1].forEach((at, i) => iris.addColorStop(at, tones[i]));
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(128, 128, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ctx.strokeStyle = i % 2 ? 'rgba(190,130,75,0.28)' : 'rgba(30,14,6,0.25)';
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * pupil, 128 + Math.sin(a) * pupil);
      ctx.lineTo(128 + Math.cos(a + 0.05) * (R - 7), 128 + Math.sin(a + 0.05) * (R - 7));
      ctx.stroke();
    }
    ctx.fillStyle = '#080505';
    ctx.beginPath();
    ctx.arc(128, 128, pupil, 0, Math.PI * 2);
    ctx.fill();
    // A glint that is always there, whatever the light.
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.ellipse(148, 106, 11, 9, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(110, 150, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

const LID_OPEN = 0.5;
const LID_SHUT = -0.34;

/** Both eyes. Each one has look(x, y) and blink(k), with k from 0 (open) to 1 (shut). */
export function createEyes(skin) {
  const group = new THREE.Group();
  const ball = new THREE.SphereGeometry(EYE.r, 28, 20);
  const { position, uv } = ball.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (position.getX(i) / EYE.r) * 0.5, 0.5 + (position.getY(i) / EYE.r) * 0.5);
  const map = typeof document === 'undefined' ? null : eyeTexture();
  const list = [-1, 1].map((s) => {
    const eye = new THREE.Group();
    eye.position.set(s * EYE.x, EYE.y, EYE.z);
    const globe = solid(ball, KIND.gloss, { map, roughness: 0.35 });
    eye.add(globe);
    const lid = new THREE.Group();
    lid.add(solid(new THREE.SphereGeometry(EYE.r + 0.0012, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), KIND.skin, { color: skin }));
    // The lashes: a dark line on the edge of the lid.
    const lash = solid(new THREE.TorusGeometry(EYE.r + 0.0017, 0.0011, 6, 28, Math.PI).rotateX(Math.PI / 2), KIND.matte, { color: 0x120c0a });
    lid.add(lash);
    eye.add(lid);
    // The same line along the open eye, which gives it its shape.
    const edge = solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(eyeEdge(s)), 24, 0.00085, 6), KIND.matte, { color: 0x120c0a });
    eye.add(edge);
    group.add(eye);
    const blink = (k) => {
      lid.rotation.x = -THREE.MathUtils.lerp(LID_OPEN, LID_SHUT, k);
      edge.visible = k < 0.3;
    };
    blink(0);
    return { eye, blink, look: (x, y) => globe.rotation.set(-y, x, 0) };
  });
  return { group, list };
}

// --- Glasses, after the photo: black, with a wide bridge and the inner corners cut for the nose. ---

/** A closed shape with rounded corners. Each corner is [x, y, radius]. */
function rounded(corners, Shape = THREE.Shape) {
  const s = new Shape();
  const at = (i) => new THREE.Vector2(...corners[(i + corners.length) % corners.length]);
  corners.forEach(([x, y, r], i) => {
    const here = new THREE.Vector2(x, y);
    const from = here.clone().add(at(i - 1).sub(here).setLength(r));
    const to = here.clone().add(at(i + 1).sub(here).setLength(r));
    if (i === 0) s.moveTo(from.x, from.y);
    else s.lineTo(from.x, from.y);
    s.quadraticCurveTo(x, y, to.x, to.y);
  });
  s.closePath();
  return s;
}

const GLASSES_Z = 0.1005;
// One half, from the middle of the bridge out and back. The other half is the same, mirrored.
const OUTER = [[0.012, 0.0158, 0.006], [0.0766, 0.0168, 0.006], [0.0718, -0.0282, 0.0155], [0.0226, -0.031, 0.0165], [0.0098, 0.0036, 0.006]];
const LENS = [[0.0122, 0.0129, 0.0045], [0.0732, 0.0138, 0.007], [0.0693, -0.0269, 0.015], [0.0245, -0.0295, 0.016]];
const mirrored = (corners) => corners.map(([x, y, r]) => [-x, y, r]).reverse();

/** Bends a flat piece around the face. */
function bend(geometry) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * 1.7);
  return geometry;
}
const smoothed = (geometry) => {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const g = mergeVertices(geometry, 1e-6);
  g.computeVertexNormals();
  return g;
};

export function createGlasses() {
  const g = new THREE.Group();
  const black = { color: 0x0d0e12, roughness: 0.32 };
  const lenses = [LENS, mirrored(LENS)];
  const front = rounded([...OUTER, ...mirrored(OUTER)]);
  front.holes = lenses.map((l) => rounded(l, THREE.Path));
  const rim = new THREE.ExtrudeGeometry(front, { depth: 0.0026, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0009, bevelSegments: 3, curveSegments: 10 });
  g.add(solid(smoothed(bend(rim.translate(0, 0, GLASSES_Z))), KIND.gloss, black));
  for (const l of lenses) {
    const lens = new THREE.Mesh(bend(new THREE.ShapeGeometry(rounded(l), 10).translate(0, 0, GLASSES_Z + 0.0013)), material(KIND.clear, { color: 0xe8f6ff, opacity: 0.06, glow: 0, side: THREE.DoubleSide }));
    lens.userData.isLens = true;
    lens.renderOrder = 3;
    g.add(lens);
  }
  const arms = [-1, 1].map((s) => {
    // Each arm goes back over the ear and bends down behind it.
    const z = GLASSES_Z - 0.076 ** 2 * 1.7 + 0.0012;
    const path = new THREE.CatmullRomCurve3([[0.0745, 0.0125, z], [0.079, 0.0127, z - 0.004], [0.0805, 0.0135, 0.05], [0.0808, 0.0185, 0.004], [0.0785, 0.013, -0.018], [0.073, -0.002, -0.027]].map(([x, y, d]) => new THREE.Vector3(s * x, y, d)));
    return new THREE.TubeGeometry(path, 30, 0.0021, 8);
  });
  g.add(solid(mergeGeometries(arms), KIND.satin, { ...black, roughness: 0.5 }));
  return g;
}
