import * as THREE from 'three';
import { loadBaked } from './baked.js';
import { solid, material, KIND } from './materials.js';
import { step } from './headshape.js';
import { canvasTexture } from './shapes.js';
import { COLORS } from './colors.js';
import { hairGeometry, browGeometry, beardGeometry } from './hair.js';
import { createEyes, createGlasses } from './face.js';
import { buildArms, poseArm, restTargets, CLOTH } from './rig.js';

// The character. The skin and the hoodie are sculpted when the site is built (sculpt/), and here they
// are put together with the hair, the eyes, the glasses and the arms. Units are metres, the waist is at
// the origin and he faces +z.

const HEAD_CENTER = new THREE.Vector3(0, 0.605, 0.045);
// A bit bigger than life, so the face reads from far away.
const S = 1.16;

/** Downloads the sculpted pieces and builds him. light picks the version with less detail, for phones. */
export async function loadHero(photo, light = false) {
  return createHero(await loadBaked(`./intro/${light ? 'hero-lite' : 'hero'}.bin`), photo, light);
}

/**
 * The skin of the head and the neck. The head turns with the bone "head" and the bottom of the neck stays
 * with the body, so the neck bends between them.
 */
function createSkin(geometry, options, head, base) {
  const { position } = geometry.attributes;
  const weights = new Float32Array(position.count * 4);
  const bones = new Uint8Array(position.count * 4);
  for (let i = 0; i < position.count; i++) {
    const w = step(-0.165, -0.092, position.getY(i) + position.getZ(i) * 0.35);
    weights.set([w, 1 - w, 0, 0], i * 4);
    bones[i * 4 + 1] = 1;
  }
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(bones, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
  const skin = new THREE.SkinnedMesh(geometry, material(KIND.skin, { vertexColors: true, ...options }));
  skin.castShadow = true;
  skin.receiveShadow = true;
  skin.frustumCulled = false;
  const joints = [new THREE.Bone(), new THREE.Bone()];
  head.add(joints[0]);
  base.add(joints[1], skin);
  skin.bind(new THREE.Skeleton(joints, [new THREE.Matrix4(), new THREE.Matrix4()]), new THREE.Matrix4());
  return skin;
}

function createHead(pieces, photo, light) {
  const [head, base] = [new THREE.Group(), new THREE.Group()];
  for (const g of [head, base]) {
    g.position.copy(HEAD_CENTER);
    g.scale.setScalar(S);
  }
  // It turns first and nods after, like a neck.
  head.rotation.order = 'YXZ';
  const skin = createSkin(pieces.head, { photo: photo && { ...photo, skin: COLORS.skin }, beard: COLORS.beard }, head, base);
  skin.userData.line = 0x6b3a28;
  const strands = { color: COLORS.hair };
  const hair = hairGeometry(light);
  head.add(solid(hair.cap, KIND.matte, { color: COLORS.hair, vertexColors: false }), solid(hair.locks, KIND.hair, strands));
  if (!photo) {
    head.add(solid(browGeometry(), KIND.hair, { ...strands, color: COLORS.beard }));
    head.add(solid(beardGeometry(light), KIND.hair, { ...strands, color: COLORS.beard, roughness: 0.6 }));
  }
  // Thin locks would only get spots of shadow.
  head.traverse((o) => { o.receiveShadow = false; });
  const eyes = createEyes(COLORS.skin.clone().lerp(COLORS.shade, 0.35));
  const glasses = createGlasses();
  head.add(eyes.group, glasses);
  return { head, base, eyes: eyes.list, glasses };
}

/** Simple shapes nobody sees, to know if the pointer is over him without going through every triangle. */
function createTouch(head) {
  const [face, body] = [new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8)), new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.18, 4, 12))];
  body.position.y = 0.2;
  head.add(face);
  for (const m of [face, body]) m.visible = false;
  return { parts: [face, body], body };
}

export function createHero(pieces, photo, light) {
  const root = new THREE.Group();
  const { head, base, eyes, glasses } = createHead(pieces, photo, light);
  const touch = createTouch(head);
  root.add(head, base, touch.body);

  const torso = new THREE.Group();
  const hoodie = solid(pieces.torso, KIND.cloth, CLOTH);
  torso.add(hoodie);
  root.add(torso);
  // Arms and hands are separate pieces so they can move.
  const arms = buildArms(pieces, COLORS);
  for (const arm of arms) {
    root.add(arm.upper, arm.fore, arm.hand);
    const { wrist, ahead } = restTargets(arm.side);
    poseArm(arm, wrist, ahead);
  }
  for (const m of [hoodie, ...arms.flatMap((a) => [a.upper, a.fore])]) m.userData.line = 0x06293c;
  for (const arm of arms) arm.hand.traverse((o) => { if (o.isMesh) o.userData.line = 0x6b3a28; });

  // Drawstrings with metal tips and a small logo on the chest.
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([[0.022, 0.424, 0.1], [0.03, 0.392, 0.117], [0.034, 0.345, 0.116], [0.031, 0.298, 0.114]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
    torso.add(solid(new THREE.TubeGeometry(curve, 20, 0.0036, 8), KIND.matte, { color: 0xf3f8fa }));
    const tip = solid(new THREE.CapsuleGeometry(0.0046, 0.014, 4, 12), KIND.gloss, { color: 0xd5dde2, metalness: 0.9, roughness: 0.3 });
    tip.position.set(s * 0.031, 0.289, 0.114);
    torso.add(tip);
  }
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.025), new THREE.MeshLambertMaterial({ map: logoTexture(), transparent: true, depthWrite: false }));
  logo.position.set(0.085, 0.3, 0.1);
  logo.rotation.y = 0.45;
  torso.add(logo);

  return { root, head, torso, eyes, arms, glasses, touch: touch.parts };
}

function logoTexture() {
  return canvasTexture(256, 128, (ctx) => {
    ctx.font = 'bold 92px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#bff1ff';
    ctx.fillText('</>', 128, 68);
  });
}
