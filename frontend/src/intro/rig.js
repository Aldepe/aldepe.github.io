import * as THREE from 'three';
import { solid, KIND } from './materials.js';

// Arms and hands that move: upper arm, forearm, hand, and every finger in two
// pieces. Each piece is sculpted on its own and turned at its joint.

export const UPPER = 0.225;
export const LOWER = 0.2;
/** The hoodie takes a soft light on its edges. */
export const CLOTH = { sheenColor: 0x2f9fd6 };

const SHOULDERS = [-1, 1].map((s) => new THREE.Vector3(s * 0.185, 0.36, 0.0));

// Fingers from the thumb side: offset across the palm and length.
export const FINGERS = [[0.024, 0.039], [0.008, 0.043], [-0.008, 0.04], [-0.024, 0.032]];

function bone(length, radius, colors) {
  const g = new THREE.CapsuleGeometry(radius, length - radius, 4, 10).rotateX(Math.PI / 2).translate(0, 0, length / 2);
  return solid(g, KIND.skin, { color: colors.skin.getHex() });
}

/** pieces are the sculpted parts, by name. */
export function buildArms(pieces, colors) {
  return [-1, 1].map((s) => {
    const upper = solid(pieces.upper, KIND.cloth, CLOTH);
    const fore = solid(pieces.fore, KIND.cloth, CLOTH);
    const hand = new THREE.Group();
    hand.add(solid(pieces[`palm${s}`], KIND.skin));
    const fingers = FINGERS.map(([u, len]) => {
      const knuckle = new THREE.Group();
      knuckle.position.set(-s * u, -0.004, 0.08);
      knuckle.add(bone(len * 0.55, 0.0085, colors));
      const joint = new THREE.Group();
      joint.position.z = len * 0.55;
      joint.add(bone(len * 0.45, 0.0075, colors));
      const tip = new THREE.Object3D();
      tip.position.z = len * 0.45;
      joint.add(tip);
      knuckle.add(joint);
      hand.add(knuckle);
      return { knuckle, joint, tip, press: 0 };
    });
    const thumb = new THREE.Group();
    thumb.position.set(-s * 0.032, -0.01, 0.03);
    thumb.rotation.set(0.45, -s * 0.7, 0);
    thumb.add(bone(0.034, 0.0095, colors));
    const thumbTip = new THREE.Group();
    thumbTip.position.z = 0.034;
    thumbTip.rotation.x = 0.3;
    thumbTip.add(bone(0.026, 0.0085, colors));
    thumb.add(thumbTip);
    hand.add(thumb);
    return { side: s, upper, fore, hand, fingers, thumb, press: 0 };
  });
}

const m = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);

/** Points a piece's +z axis from a to b. */
function aim(object, a, b, up = UP) {
  object.position.copy(a);
  m.lookAt(b, a, up);
  object.quaternion.setFromRotationMatrix(m);
}

/** Two-bone reach: where the elbow goes so the wrist lands on the target. */
function solveElbow(shoulder, target, pole) {
  const toTarget = new THREE.Vector3().subVectors(target, shoulder);
  const d = THREE.MathUtils.clamp(toTarget.length(), Math.abs(UPPER - LOWER) + 1e-4, UPPER + LOWER - 1e-4);
  const dir = toTarget.normalize();
  const a = (UPPER * UPPER - LOWER * LOWER + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
  const mid = shoulder.clone().addScaledVector(dir, a);
  const bend = new THREE.Vector3().subVectors(pole, mid);
  bend.addScaledVector(dir, -bend.dot(dir)).normalize();
  return { elbow: mid.addScaledVector(bend, h), wrist: shoulder.clone().addScaledVector(dir, d) };
}

/**
 * Places one arm: the wrist goes to "wrist", the hand points at "ahead".
 * curl is how closed the fingers are (0 open, 1 resting on keys), one value or one per finger.
 * up is where the back of the hand looks.
 */
export function poseArm(arm, wrist, ahead, curl = 1, up = UP) {
  const s = arm.side;
  const shoulder = SHOULDERS[s < 0 ? 0 : 1].clone();
  const pole = shoulder.clone().add(new THREE.Vector3(s * 0.4, -0.3, 0.05));
  const { elbow, wrist: reached } = solveElbow(shoulder, wrist, pole);
  aim(arm.upper, shoulder, elbow);
  aim(arm.fore, elbow, reached);
  aim(arm.hand, reached, ahead, up);
  arm.fingers.forEach((f, i) => {
    const c = Array.isArray(curl) ? curl[i] : curl;
    f.press = Math.max(0, f.press - 0.12);
    const down = Math.sin(Math.min(1, f.press) * Math.PI);
    f.knuckle.rotation.x = 0.15 + c * 0.35 + down * 0.35;
    f.joint.rotation.x = 0.2 + c * 0.45 + down * 0.2;
  });
}

/** The typing pose: hands on the keyboard. */
export function restTargets(s) {
  const wrist = new THREE.Vector3(s * 0.13, 0.19, 0.27);
  return { wrist, ahead: wrist.clone().add(new THREE.Vector3(-s * 0.3, -0.02, 1)) };
}
