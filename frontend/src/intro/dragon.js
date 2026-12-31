import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solid, material, KIND } from './materials.js';
import { eyeTexture } from './face.js';
import { THINGS } from './theme.js';

// Bug, the little pet dragon, about the size of a hand. His body is sculpted when the site is built
// (sculpt/dragon.js) and bends with a few bones. The eyes and the see-through wings are added here.
// He faces +z and the origin is between his feet.

/** Each part that moves: what it hangs from, and where it turns. */
export const JOINTS = {
  body: [null, 0, 0.02, 0],
  head: ['body', 0, 0.041, 0.014],
  tail0: ['body', 0, 0.02, -0.021],
  tail1: ['tail0', 0, 0.0125, -0.036],
  tail2: ['tail1', 0, 0.0095, -0.05],
  leg0: ['body', -0.0118, 0.019, 0.0125],
  leg1: ['body', 0.0118, 0.019, 0.0125],
  leg2: ['body', -0.0132, 0.019, -0.0118],
  leg3: ['body', 0.0132, 0.019, -0.0118],
};
const jointAt = (name) => new THREE.Vector3(...(name ? JOINTS[name].slice(1) : [0, 0, 0]));

const EYE = 0.0068;
function eyes(head) {
  const ball = new THREE.SphereGeometry(EYE, 24, 18);
  const { position, uv } = ball.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (position.getX(i) / EYE) * 0.5, 0.5 + (position.getY(i) / EYE) * 0.5);
  const map = eyeTexture({ iris: ['#0a6a9a', '#0d93d4', '#0a6a9a', '#063a55'], size: 88, pupil: 58 });
  for (const s of [-1, 1]) {
    const eye = solid(ball, KIND.gloss, { map, roughness: 0.3 });
    eye.position.set(s * 0.0094, 0.0643, 0.0291).sub(jointAt('head'));
    eye.rotation.set(-0.12, s * 0.32, 0);
    head.add(eye);
  }
}

// One wing seen from the front: the bone on top, and the ends of its fingers.
const WRIST = [0.0145, 0.0165];
const TIPS = [[0.0425, 0.021], [0.0405, 0.0015], [0.0285, -0.008], [0.0135, -0.0095]];
/** Flat shapes are bent back, like a sail with wind. */
function sail(geometry) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * 7);
  geometry.computeVertexNormals();
  return geometry;
}
function wingShapes() {
  const skin = new THREE.Shape();
  skin.moveTo(0, 0.002);
  skin.quadraticCurveTo(0.005, 0.0145, ...WRIST);
  skin.quadraticCurveTo(0.029, 0.0205, ...TIPS[0]);
  for (let i = 1; i < TIPS.length; i++) {
    const [[ax, ay], [bx, by]] = [TIPS[i - 1], TIPS[i]];
    skin.quadraticCurveTo(((ax + bx) / 2) * 0.86, ((ay + by) / 2) * 0.86 + 0.0025, bx, by);
  }
  skin.quadraticCurveTo(0.005, -0.004, 0, -0.005);
  const bone = (points, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0.0004))), 10, r, 7);
  const fingers = TIPS.map(([x, y]) => bone([WRIST, [(WRIST[0] + x) / 2 + (y < 0 ? 0.001 : 0), (WRIST[1] + y) / 2 + 0.0012], [x, y]], 0.0008));
  return {
    skin: sail(new THREE.ExtrudeGeometry(skin, { depth: 0.0003, bevelSize: 0.0004, bevelThickness: 0.0004, bevelSegments: 2, curveSegments: 10 })),
    bones: sail(mergeGeometries([bone([[0, 0], [0.0055, 0.0125], WRIST], 0.0016), ...fingers])),
  };
}

export function createDragon(geometry) {
  const group = new THREE.Group();
  const bones = {};
  for (const [name, [parent]] of Object.entries(JOINTS)) {
    const bone = (bones[name] = new THREE.Bone());
    bone.position.copy(jointAt(name)).sub(jointAt(parent));
    (bones[parent] ?? group).add(bone);
  }
  const skin = new THREE.SkinnedMesh(geometry, material(KIND.gloss, { vertexColors: true, roughness: 0.42 }));
  skin.castShadow = true;
  skin.receiveShadow = true;
  skin.frustumCulled = false;
  skin.userData.line = THINGS.dragon.line;
  group.add(skin);
  group.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton(Object.values(bones)));
  eyes(bones.head);

  const shapes = wingShapes();
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.0085, 0.0385, -0.005).sub(jointAt('body'));
    wing.scale.x = side;
    const sheet = solid(shapes.skin, KIND.clear, { color: THINGS.dragon.wing, opacity: 0.55, glow: 0.45, side: THREE.DoubleSide });
    wing.add(sheet, solid(shapes.bones, KIND.gloss, { color: THINGS.dragon.body }));
    bones.body.add(wing);
    return { wing, side };
  });

  // Little puffs of smoke for when he sneezes.
  const puffs = Array.from({ length: 5 }, () => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.007, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf2f8fb, transparent: true, opacity: 0, depthWrite: false }));
    bones.head.add(puff);
    return puff;
  });

  // A simple shape nobody sees, to know if the pointer is over him.
  const touch = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8).translate(0, 0.042, 0));
  touch.visible = false;
  group.add(touch);

  const legs = [0, 1, 2, 3].map((i) => ({ leg: bones[`leg${i}`], phase: i === 0 || i === 3 ? 0 : Math.PI }));
  const tail = [0, 1, 2].map((i) => bones[`tail${i}`]);
  const { body, head } = bones;
  const rest = body.position.y;
  return {
    group,
    head,
    touch,
    /** In the air: the wings beat and the legs hang. */
    fly(time) {
      this.animate(time, 0);
      const beat = Math.sin(time * 9.5);
      for (const { wing, side } of wings) {
        wing.rotation.set(0.05, side * 0.2, side * (0.12 + beat * 0.75));
        wing.scale.set(side * 1.9, 1.9, 1.9);
      }
      return beat;
    },
    /** walk: how fast the legs move, 0 when standing. sneeze: 0..1 */
    animate(time, walk, sneeze = 0) {
      for (const { leg, phase } of legs) leg.rotation.x = Math.sin(time * 14 + phase) * 0.55 * walk;
      body.position.y = rest + Math.abs(Math.sin(time * 14)) * 0.003 * walk;
      body.rotation.z = Math.sin(time * 14) * 0.05 * walk;
      tail.forEach((joint, i) => joint.rotation.set(Math.sin(time * 2.6 - i * 0.6) * 0.1, Math.sin(time * 4 - i * 0.8) * 0.36, 0));
      const flap = sneeze > 0 ? Math.sin(time * 30) * 0.5 : Math.sin(time * 3) * 0.14;
      for (const { wing, side } of wings) wing.rotation.set(0.1, side * (0.45 + flap * 0.4), side * (0.28 + flap));
      puffs.forEach((p, i) => {
        const k = THREE.MathUtils.clamp(sneeze * 1.6 - i * 0.12, 0, 1);
        p.position.set((i - 2) * 0.004, 0.016 + k * 0.01, 0.032 + k * 0.05);
        p.scale.setScalar(0.3 + k * 1.6);
        p.material.opacity = k > 0 && k < 1 ? 0.8 * (1 - k) : 0;
      });
    },
  };
}
