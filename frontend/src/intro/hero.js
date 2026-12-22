import * as THREE from 'three';
import { sphere, ellipsoid, roundCone, roundBox, torus, smin, smax, noise, meshSdf, useBaked } from './sdf.js';
import { loadBaked } from './baked.js';
import { inkMesh, KIND } from './ink.js';
import { buildArms, poseArm, restTargets } from './rig.js';

// The character, sculpted from blended shapes after the photo: wide face,
// heavy eyelids, thick straight eyebrows, black hair with the fringe falling
// to one side, short full beard, big black rectangular glasses and a hoodie.
// Units are metres. The waist is at the origin, he faces +z.

export const HEAD_CENTER = new THREE.Vector3(0, 0.6, 0.04);
// A bit bigger than life, so the face reads from far away.
const S = 1.12;

const C = (hex) => new THREE.Color(hex);
export const COLORS = {
  // Average skin tone of the photo, so the painted skin meets it without a seam.
  skin: C(0xa57866),
  blush: C(0xa57866).lerp(C(0xd06a60), 0.2),
  lips: C(0xb07a70),
  skinShade: C(0xc4917c),
  hair: C(0x171315),
  beard: C(0x241b17),
  hoodie: C(0x3a3f4b),
  cuff: C(0x2c3039),
};

// --- Head, in its own units: centre of the head at 0, before scaling. ---

const EYE = [0.034, 0.004, 0.0775];
const cranium = ellipsoid(0, 0.02, -0.005, 0.074, 0.088, 0.092);
const faceMass = ellipsoid(0, -0.03, 0.02, 0.069, 0.072, 0.074);
const jaws = [sphere(-0.048, -0.058, 0.005, 0.034), sphere(0.048, -0.058, 0.005, 0.034)];
const chin = sphere(0, -0.083, 0.045, 0.028);
const cheeks = [sphere(-0.044, -0.012, 0.058, 0.028), sphere(0.044, -0.012, 0.058, 0.028)];
const browRidge = roundCone([-0.046, 0.03, 0.07], [0.046, 0.03, 0.07], 0.013, 0.013);
const sockets = [sphere(-EYE[0], EYE[1], 0.088, 0.017), sphere(EYE[0], EYE[1], 0.088, 0.017)];
const noseBridge = roundCone([0, 0.018, 0.084], [0, -0.024, 0.103], 0.0075, 0.0095);
const noseTip = sphere(0, -0.028, 0.104, 0.0115);
const noseWings = [sphere(-0.0125, -0.032, 0.093, 0.0085), sphere(0.0125, -0.032, 0.093, 0.0085)];
const upperLip = roundCone([-0.016, -0.054, 0.089], [0.016, -0.054, 0.089], 0.0048, 0.0048);
const lowerLip = roundCone([-0.013, -0.064, 0.086], [0.013, -0.064, 0.086], 0.0056, 0.0056);
const ears = [ellipsoid(-0.075, -0.004, -0.006, 0.011, 0.025, 0.017), ellipsoid(0.075, -0.004, -0.006, 0.011, 0.025, 0.017)];
const earHoles = [sphere(-0.086, -0.004, 0.0, 0.006), sphere(0.086, -0.004, 0.0, 0.006)];

function skull(x, y, z) {
  let d = smin(cranium(x, y, z), faceMass(x, y, z), 0.03);
  for (const j of jaws) d = smin(d, j(x, y, z), 0.03);
  d = smin(d, chin(x, y, z), 0.025);
  return d;
}

function skinHead(x, y, z) {
  let d = skull(x, y, z);
  for (const c of cheeks) d = smin(d, c(x, y, z), 0.02);
  d = smin(d, browRidge(x, y, z), 0.02);
  for (const s of sockets) d = smax(d, -s(x, y, z), 0.008);
  d = smin(d, noseBridge(x, y, z), 0.01);
  d = smin(d, noseTip(x, y, z), 0.008);
  for (const w of noseWings) d = smin(d, w(x, y, z), 0.006);
  d = smin(d, upperLip(x, y, z), 0.004);
  d = smin(d, lowerLip(x, y, z), 0.004);
  for (let i = 0; i < 2; i++) d = smin(d, smax(ears[i](x, y, z), -earHoles[i](x, y, z), 0.006), 0.01);
  return d;
}

function skinColor(x, y, z) {
  const c = COLORS.skin.clone();
  if (Math.min(upperLip(x, y, z), lowerLip(x, y, z)) < 0.0015) return COLORS.lips.toArray();
  const blush = Math.max(0, 1 - Math.min(cheeks[0](x, y, z), cheeks[1](x, y, z), noseTip(x, y, z) + 0.01) / 0.012);
  c.lerp(COLORS.blush, blush * 0.35);
  if (Math.abs(x) > 0.065 && y > -0.035 && y < 0.03) c.lerp(COLORS.blush, 0.25);
  if (y < -0.085) c.lerp(COLORS.skinShade, THREE.MathUtils.smoothstep(-y, 0.085, 0.11));
  return c.toArray();
}

const hairCap = ellipsoid(0, 0.024, -0.01, 0.08, 0.096, 0.1);
const hairTop = ellipsoid(0, 0.07, 0.005, 0.07, 0.044, 0.086);
// Fringe: a few big locks swept from the crown towards his right.
const locks = [
  [[0.03, 0.1, 0.04], [-0.025, 0.07, 0.093], 0.02, 0.007],
  [[0.0, 0.105, 0.03], [-0.05, 0.064, 0.08], 0.018, 0.006],
  [[0.045, 0.095, 0.04], [0.015, 0.078, 0.09], 0.016, 0.006],
].map(([a, b, r1, r2]) => roundCone(a, b, r1, r2));
// The mullet: longer hair at the back that falls to the nape and flicks out.
const mullet = [
  [[-0.026, 0.0, -0.088], [-0.03, -0.095, -0.072], 0.026, 0.012],
  [[0, 0.0, -0.095], [0, -0.105, -0.078], 0.028, 0.013],
  [[0.026, 0.0, -0.088], [0.03, -0.095, -0.072], 0.026, 0.012],
  [[-0.03, -0.095, -0.072], [-0.044, -0.112, -0.055], 0.012, 0.004],
  [[0.03, -0.095, -0.072], [0.044, -0.112, -0.055], 0.012, 0.004],
  [[0, -0.105, -0.078], [0, -0.122, -0.062], 0.013, 0.004],
  [[-0.015, -0.09, -0.085], [-0.018, -0.125, -0.07], 0.011, 0.003],
  [[0.015, -0.09, -0.085], [0.018, -0.125, -0.07], 0.011, 0.003],
].map(([a, b, r1, r2]) => roundCone(a, b, r1, r2));
const sideburns = [roundBox(-0.071, -0.004, 0.012, 0.006, 0.022, 0.012, 0.005), roundBox(0.071, -0.004, 0.012, 0.006, 0.022, 0.012, 0.005)];
const brows = [-1, 1].map((s) => (x, y, z) =>
  smin(
    roundCone([s * 0.016, 0.027, 0.088], [s * 0.034, 0.031, 0.086], 0.0062, 0.0055)(x, y, z),
    roundCone([s * 0.034, 0.031, 0.086], [s * 0.052, 0.028, 0.077], 0.0055, 0.0038)(x, y, z),
    0.004,
  ),
);

function hairLine(x, y, z) {
  const front = z / (Math.hypot(x, z) || 1);
  let line = THREE.MathUtils.lerp(-0.075, 0.08, THREE.MathUtils.smoothstep(front, -0.25, 0.75));
  if (Math.abs(x) > 0.055 && z > -0.045 && z < 0.045) line = Math.max(line, 0.01);
  return line - y;
}

// Lighter streaks along the strands, so the hair reads painted and not plastic.
const HAIR_LIGHT = C(0x4a4248);
function hairColor(x, y, z) {
  const streak = Math.max(0, Math.sin(x * 210 + noise(x * 30, y * 30, z * 30) * 5)) ** 3 * (0.4 + noise(x * 90, y * 20, z * 90) * 0.6);
  return COLORS.hair.clone().lerp(HAIR_LIGHT, streak * 0.5).toArray();
}

function hair(x, y, z) {
  let d = smax(hairCap(x, y, z), hairLine(x, y, z), 0.01);
  d = smin(d, hairTop(x, y, z), 0.035);
  for (const l of locks) d = smin(d, l(x, y, z), 0.015);
  for (const m of mullet) d = smin(d, m(x, y, z), 0.02);
  for (const b of sideburns) d = smin(d, b(x, y, z), 0.01);
  // Fine grooves along the hair, so it reads as strands and not as a helmet.
  d += 0.0015 * Math.sin(x * 210 + noise(x * 30, y * 30, z * 30) * 5) + (noise(x * 50, y * 50, z * 50) - 0.5) * 0.0015;
  return Math.min(d, brows[0](x, y, z), brows[1](x, y, z));
}

const lipsGap = ellipsoid(0, -0.06, 0.09, 0.021, 0.0095, 0.03);
const moustache = [
  roundCone([0.002, -0.046, 0.1], [-0.027, -0.058, 0.087], 0.0068, 0.0038),
  roundCone([-0.002, -0.046, 0.1], [0.027, -0.058, 0.087], 0.0068, 0.0038),
];

function beard(x, y, z) {
  const thick = 0.0035 + 0.0055 * THREE.MathUtils.smoothstep(-y, 0.05, 0.1);
  let d = skull(x, y, z) - thick;
  const top = -0.046 + 0.05 * Math.min(Math.abs(x) / 0.074, 1.2) ** 2.6;
  d = smax(d, y - top, 0.006);
  d = smax(d, -0.035 - z, 0.01);
  d = smax(d, -0.12 - y, 0.01);
  d = smax(d, -lipsGap(x, y, z), 0.003);
  d = smin(d, Math.min(moustache[0](x, y, z), moustache[1](x, y, z)), 0.004);
  return d + (noise(x * 300, y * 300, z * 300) - 0.5) * 0.0015;
}

// --- Body, in scene units. ---

const SHOULDER = [0.185, 0.36, 0.0];
const ELBOW = [0.235, 0.17, 0.11];
const WRIST = [0.13, 0.19, 0.27];
const side3 = (p, s) => [s * p[0], p[1], p[2]];

const chest = ellipsoid(0, 0.3, 0, 0.165, 0.12, 0.1);
const belly = ellipsoid(0, 0.13, 0.02, 0.165, 0.15, 0.115);
const traps = roundCone([-0.15, 0.38, -0.02], [0.15, 0.38, -0.02], 0.055, 0.055);
const arms = [-1, 1].map((s) => ({
  upper: roundCone(side3(SHOULDER, s), side3(ELBOW, s), 0.056, 0.047),
  fore: roundCone(side3(ELBOW, s), side3(WRIST, s), 0.046, 0.04),
  elbow: side3(ELBOW, s),
  wrist: side3(WRIST, s),
}));
const hoodRing = torus(0, 0.45, -0.02, 0.07, 0.03, 1.15, 1);
const hoodBack = ellipsoid(0, 0.41, -0.095, 0.11, 0.08, 0.05);

function body(x, y, z, withArms = false) {
  let d = smin(chest(x, y, z), belly(x, y, z), 0.06);
  d = smin(d, traps(x, y, z), 0.05);
  for (const a of withArms ? arms : []) {
    d = smin(d, a.upper(x, y, z), 0.04);
    d = smin(d, a.fore(x, y, z), 0.02);
    // Cloth gathers in rings around the elbow.
    const e = Math.hypot(x - a.elbow[0], y - a.elbow[1], z - a.elbow[2]);
    d += 0.0022 * Math.sin(e * 330) * Math.exp(-(e * e) / 0.0015);
  }
  d = smin(d, hoodRing(x, y, z), 0.02);
  d = smin(d, hoodBack(x, y, z), 0.03);
  d = smax(d, -0.06 - y, 0.01);
  return d + (noise(x * 40, y * 40, z * 40) - 0.5) * 0.004;
}

function bodyColor(x, y, z) {
  for (const a of arms) {
    if (Math.hypot(x - a.wrist[0], y - a.wrist[1], z - a.wrist[2]) < 0.04) return COLORS.cuff.toArray();
  }
  return COLORS.hoodie.toArray();
}

// Hands resting on the keyboard, fingers bent down onto the keys.
function handShape(s) {
  const a = -s * 0.3;
  const f = [Math.sin(a), 0, Math.cos(a)];
  const r = [Math.cos(a), 0, -Math.sin(a)];
  const w = side3(WRIST, s);
  const parts = [ellipsoid(0, -0.006, 0.045, 0.038, 0.015, 0.045)];
  const fingers = [[0.024, 0.039], [0.008, 0.043], [-0.008, 0.04], [-0.024, 0.032]];
  for (const [u, len] of fingers) {
    const k = [-s * u, -0.004, 0.083];
    const m = [k[0], -0.018, 0.083 + len * 0.5];
    const t = [k[0], -0.036, 0.083 + len * 0.5 + len * 0.4];
    parts.push(roundCone(k, m, 0.0088, 0.0078), roundCone(m, t, 0.0078, 0.0068));
  }
  parts.push(roundCone([-s * 0.03, -0.01, 0.03], [-s * 0.047, -0.022, 0.066], 0.011, 0.0085));
  parts.push(roundCone([-s * 0.047, -0.022, 0.066], [-s * 0.043, -0.034, 0.088], 0.0085, 0.0075));
  return {
    centre: w,
    sdf(x, y, z) {
      const dx = x - w[0];
      const dy = y - w[1];
      const dz = z - w[2];
      const u = dx * r[0] + dz * r[2];
      const v = dy;
      const ww = dx * f[0] + dz * f[2];
      let d = parts[0](u, v, ww);
      for (let i = 1; i < parts.length; i++) d = smin(d, parts[i](u, v, ww), 0.004);
      return d;
    },
  };
}
const hands = [handShape(-1), handShape(1)];

// --- Head shapes moved into scene units. ---

const toHead = (fn) => (x, y, z) => fn((x - HEAD_CENTER.x) / S, (y - HEAD_CENTER.y) / S, (z - HEAD_CENTER.z) / S) * S;
const skinWorld = toHead(skinHead);
const hairWorld = toHead(hair);
const beardWorld = toHead(beard);
const skinColorWorld = (x, y, z) => skinColor((x - HEAD_CENTER.x) / S, (y - HEAD_CENTER.y) / S, (z - HEAD_CENTER.z) / S);
const headBox = (min, max) => [
  min.map((v, i) => v * S + HEAD_CENTER.getComponent(i)),
  max.map((v, i) => v * S + HEAD_CENTER.getComponent(i)),
];

function sceneSdf(x, y, z) {
  return Math.min(skinWorld(x, y, z), hairWorld(x, y, z), beardWorld(x, y, z), body(x, y, z, true), hands[0].sdf(x, y, z), hands[1].sdf(x, y, z));
}

// --- Glasses and eyes, in head units. ---

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

function glasses() {
  const g = new THREE.Group();
  const W = 0.07;
  const H = 0.044;
  for (const s of [-1, 1]) {
    const outer = roundedRect(W, H, 0.007);
    const inner = roundedRect(W - 0.008, H - 0.009, 0.004);
    outer.holes.push(new THREE.Path(inner.getPoints(8).map((p) => new THREE.Vector2(p.x, p.y - 0.0009))));
    const frameGeometry = new THREE.ExtrudeGeometry(outer, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 2, curveSegments: 8 });
    const frame = inkMesh(frameGeometry, KIND.shiny, { color: 0x111114 });
    frame.position.set(s * 0.042, -0.005, 0.101);
    frame.rotation.y = s * 0.12;
    g.add(frame);
    const lens = new THREE.Mesh(
      new THREE.ShapeGeometry(inner, 8),
      new THREE.MeshBasicMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }),
    );
    lens.position.set(s * 0.042, -0.005, 0.104);
    lens.rotation.y = s * 0.12;
    lens.userData.noOutline = true;
    g.add(lens);
    // A white glint across each lens.
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.0035, 0.016), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }));
    glint.position.set(s * 0.042 + 0.02, 0.006, 0.1045);
    glint.rotation.set(0, s * 0.12, -0.6);
    glint.userData.noOutline = true;
    g.add(glint);
    const arm = inkMesh(new THREE.BoxGeometry(0.0035, 0.005, 0.104), KIND.shiny, { color: 0x111114 });
    arm.position.set(s * 0.078, 0.01, 0.047);
    arm.rotation.y = s * -0.04;
    g.add(arm);
  }
  const bridge = inkMesh(new THREE.BoxGeometry(0.016, 0.006, 0.004), KIND.shiny, { color: 0x111114 });
  bridge.position.set(0, 0.01, 0.103);
  g.add(bridge);
  return g;
}

function eyes(photo) {
  const list = [];
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    const at = [s * EYE[0], EYE[1], EYE[2]];
    if (photo) {
      // Built where they sit in the head, so the photo lands on them like on the skin.
      eye.add(inkMesh(new THREE.SphereGeometry(0.0118, 20, 16).translate(...at), KIND.skin, { photo }));
      eye.add(inkMesh(new THREE.SphereGeometry(0.0128, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.4).rotateX(0.4).translate(...at), KIND.skin, { photo, color: COLORS.skin.getHex() }));
    } else {
      eye.position.set(...at);
      eye.add(inkMesh(new THREE.SphereGeometry(0.0118, 20, 16), KIND.plain, { color: 0xf2eee6 }));
      const iris = inkMesh(new THREE.CircleGeometry(0.0058, 20), KIND.plain, { color: 0x5a3a24 });
      iris.position.z = 0.0116;
      iris.userData.noOutline = true;
      eye.add(iris);
      const pupil = inkMesh(new THREE.CircleGeometry(0.0028, 16), KIND.plain, { color: 0x0a0808 });
      pupil.position.z = 0.0118;
      pupil.userData.noOutline = true;
      eye.add(pupil);
      const lid = inkMesh(new THREE.SphereGeometry(0.0128, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.4), KIND.skin, { color: COLORS.skin.getHex() });
      lid.rotation.x = 0.4;
      eye.add(lid);
    }
    // A full lid that closes when he blinks.
    const blink = inkMesh(new THREE.SphereGeometry(0.0132, 20, 12), KIND.skin, { color: COLORS.skin.getHex() });
    if (photo) blink.position.set(...at);
    blink.visible = false;
    blink.userData.noOutline = true;
    eye.add(blink);
    g.add(eye);
    list.push({ eye, blink });
  }
  return { group: g, list };
}

/** Builds the whole character. Takes a few seconds: every surface is sculpted. */
/**
 * Builds the character from the meshes made at build time, which is much faster
 * than sculpting. light picks the version with less detail, for phones.
 */
export async function loadHero(photo, light = false) {
  useBaked(await loadBaked(`./intro/${light ? 'hero-lite' : 'hero'}.bin`));
  const hero = createHero(photo);
  useBaked(null);
  return hero;
}

/** photo is optional: the face photo from loadFacePhoto. */
export function createHero(photo) {
  const root = new THREE.Group();
  const head = new THREE.Group();
  head.position.copy(HEAD_CENTER);
  head.scale.setScalar(S);
  root.add(head);

  const toHeadSpace = (g) => g.translate(-HEAD_CENTER.x, -HEAD_CENTER.y, -HEAD_CENTER.z).scale(1 / S, 1 / S, 1 / S);
  const cell = 0.0026;

  const [smin1, smax1] = headBox([-0.1, -0.13, -0.11], [0.1, 0.125, 0.13]);
  const skinGeometry = toHeadSpace(meshSdf(skinWorld, smin1, smax1, cell, skinColorWorld, sceneSdf));
  head.add(inkMesh(skinGeometry, KIND.skin, { photo }));

  const [hmin, hmax] = headBox([-0.1, -0.15, -0.13], [0.1, 0.14, 0.125]);
  const hairGeometry = toHeadSpace(meshSdf(hairWorld, hmin, hmax, cell, (x, y, z) => hairColor((x - HEAD_CENTER.x) / S, (y - HEAD_CENTER.y) / S, (z - HEAD_CENTER.z) / S), sceneSdf));
  head.add(inkMesh(hairGeometry, KIND.hair));

  const [bmin, bmax] = headBox([-0.095, -0.13, -0.06], [0.095, 0.02, 0.125]);
  const beardGeometry = toHeadSpace(meshSdf(beardWorld, bmin, bmax, cell, () => COLORS.beard.toArray(), sceneSdf));
  head.add(inkMesh(beardGeometry, KIND.beard));

  const e = eyes(photo);
  head.add(e.group);
  const frames = glasses();
  frames.userData.isGlasses = true;
  head.add(frames);

  const torso = new THREE.Group();
  root.add(torso);
  torso.add(inkMesh(meshSdf((x, y, z) => body(x, y, z), [-0.25, -0.07, -0.17], [0.25, 0.5, 0.2], 0.0055, bodyColor, sceneSdf), KIND.cloth));
  // Arms and hands are separate pieces so they can move.
  const armRig = buildArms(COLORS);
  for (const a of armRig) {
    root.add(a.upper, a.fore, a.hand);
    const { wrist, ahead } = restTargets(a.side);
    poseArm(a, wrist, ahead);
  }

  // Drawstrings with metal tips and a small logo on the chest.
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.028, 0.43, 0.085), new THREE.Vector3(s * 0.033, 0.36, 0.112), new THREE.Vector3(s * 0.03, 0.29, 0.116)]);
    torso.add(inkMesh(new THREE.TubeGeometry(curve, 16, 0.0035, 6), KIND.plain, { color: 0xe9e5dc }));
    const tip = inkMesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.016, 8), KIND.shiny, { color: 0xb9bcc4 });
    tip.position.set(s * 0.03, 0.28, 0.116);
    torso.add(tip);
  }
  // The logo is drawn on a canvas, which only exists in the browser.
  if (typeof document !== 'undefined') addLogo(torso);

  return { root, head, torso, eyes: e.list, arms: armRig, glasses: head.children.find((c) => c.userData.isGlasses) };
}

function addLogo(torso) {
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.025), new THREE.MeshBasicMaterial({ map: logoTexture(), transparent: true }));
  logo.position.set(0.085, 0.31, 0.095);
  logo.rotation.y = 0.45;
  logo.userData.noOutline = true;
  torso.add(logo);
}

function logoTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 64 });
  const ctx = c.getContext('2d');
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText('</>', 64, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Idle life: looks around, blinks and breathes. */
export function animateHero(hero, time) {
  hero.head.rotation.set(-0.05 + Math.sin(time * 0.7) * 0.03, Math.sin(time * 0.4) * 0.25, Math.sin(time * 0.33) * 0.03);
  hero.torso.scale.y = 1 + Math.sin(time * 1.4) * 0.004;
  const cycle = time % 3.7;
  const closed = cycle < 0.14;
  for (const e of hero.eyes) e.blink.visible = closed;
}
