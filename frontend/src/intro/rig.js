import * as THREE from 'three';
import { JOINT, BONES, FINGERS, HEAD, THUMB, UPPER, LOWER, TO_ELBOW, TO_WRIST, handBones, mirror } from './skeleton.js';

// How he moves. One skeleton bends the hoodie, the skin and the hands. The back, the neck and the fingers
// hang from each other. The arms work the other way round: the scene says where the hand goes, and the
// elbow and the shoulder follow.

const V = THREE.Vector3;
const Q = THREE.Quaternion;
const { clamp, lerp } = THREE.MathUtils;
const UP = new V(0, 1, 0);
const STILL = new Q();
const sideName = (s) => (s < 0 ? '-' : '+');

const m = new THREE.Matrix4();
/** The turn of something that points along a, with its hinge on n. */
const facing = (a, n) => new Q().setFromRotationMatrix(m.makeBasis(a, n, new V().crossVectors(a, n)));
const turn = (x, y, z) => new Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

/** The hands on the keyboard. */
export function restTargets(s) {
  const wrist = new V(s * 0.125, 0.18, 0.212);
  return { wrist, ahead: wrist.clone().add(new V(-s * 0.2, 0.14, 1)) };
}
/** The hands on his legs. */
export function lapTargets(s) {
  const wrist = new V(s * 0.108, 0.11, 0.15);
  return { wrist, ahead: wrist.clone().add(new V(-s * 0.12, -0.27, 1)) };
}

export function createRig() {
  const root = new THREE.Group();
  const bones = {};
  const inverses = {};
  const add = (name, parent, at, origin = new V()) => {
    const bone = (bones[name] = new THREE.Bone());
    bone.position.subVectors(at, origin);
    parent.add(bone);
    inverses[name] = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z);
    return bone;
  };
  let last = root;
  let from;
  for (const name of ['hips', 'spine', 'chest', 'neck', 'head']) {
    last = add(name, last, JOINT[name], from);
    from = JOINT[name];
  }
  for (const s of [-1, 1]) {
    const k = sideName(s);
    add(`collar${k}`, bones.chest, mirror(JOINT.collar, s), JOINT.chest);
    for (const name of ['shoulder', 'upper']) add(name + k, root, mirror(JOINT.shoulder, s));
    for (const name of ['elbow', 'fore']) add(name + k, root, mirror(JOINT.elbow, s));
    const own = handBones();
    for (const bone of Object.values(own)) {
      bone.position.x *= -s;
      bone.quaternion.set(bone.quaternion.x, bone.quaternion.y * -s, bone.quaternion.z * -s, bone.quaternion.w);
    }
    own.hand.updateMatrixWorld(true);
    for (const [name, bone] of Object.entries(own)) {
      bones[name + k] = bone;
      inverses[name + k] = bone.matrixWorld.clone().invert();
    }
    root.add(own.hand);
  }
  const skeleton = new THREE.Skeleton(BONES.map((name) => bones[name]), BONES.map((name) => inverses[name]));

  const arms = [-1, 1].map((s) => {
    const [toElbow, toWrist] = [mirror(TO_ELBOW, s), mirror(TO_WRIST, s)];
    const hinge = new V().crossVectors(toElbow, toWrist).normalize();
    return {
      side: s,
      fingers: FINGERS.map(() => ({ press: 0 })),
      // How the sculpted arm points, turned back: what is left is how much each bone has to turn.
      upperBack: facing(toElbow, hinge).invert(),
      foreBack: facing(toWrist, hinge).invert(),
      goal: { ...restTargets(s), curl: 1, up: UP, thumb: 0 },
    };
  });

  // Where the chest and the head are, seen from the hips.
  const chest = { at: new V(), turn: new Q() };
  const head = { at: new V(), turn: new Q() };
  const step = (parent, at, origin) => new V().subVectors(at, origin).applyQuaternion(parent.turn).add(parent.at);

  /** Bends his back and turns his head. The neck takes part of the turn, and the head keeps looking at the same place. */
  function sit({ lean, twist, tilt, look }) {
    bones.spine.quaternion.copy(turn(lean * 0.45, twist * 0.4, tilt * 0.5));
    bones.chest.quaternion.copy(turn(lean * 0.55, twist * 0.6, tilt * 0.5));
    const spine = { at: JOINT.spine, turn: bones.spine.quaternion };
    chest.at.copy(step(spine, JOINT.chest, JOINT.spine));
    chest.turn.multiplyQuaternions(bones.spine.quaternion, bones.chest.quaternion);
    head.turn.setFromEuler(look);
    const all = chest.turn.clone().invert().multiply(head.turn);
    bones.neck.quaternion.slerpQuaternions(STILL, all, 0.42);
    bones.head.quaternion.copy(bones.neck.quaternion).invert().multiply(all);
    const neck = { at: step(chest, JOINT.neck, JOINT.chest), turn: chest.turn.clone().multiply(bones.neck.quaternion) };
    head.at.copy(step(neck, JOINT.head, JOINT.neck));
  }

  /** Brings one hand to its goal. The shoulder goes a little with it. */
  function reach(arm, delta) {
    const { side: s, goal } = arm;
    const k = sideName(s);
    const rise = clamp((goal.wrist.y - 0.2) * 0.85, -0.04, 0.32);
    const out = clamp((goal.wrist.z - 0.24) * 0.8, -0.12, 0.3);
    const collar = bones[`collar${k}`];
    collar.quaternion.copy(turn(0, -s * out, s * rise));
    const base = { at: step(chest, mirror(JOINT.collar, s), JOINT.chest), turn: chest.turn.clone().multiply(collar.quaternion) };
    const shoulder = step(base, mirror(JOINT.shoulder, s), mirror(JOINT.collar, s));

    // Two bones and the distance between their ends give the elbow. It points out, down and back.
    const dir = new V().subVectors(goal.wrist, shoulder);
    const d = clamp(dir.length(), Math.abs(UPPER - LOWER) + 1e-4, UPPER + LOWER - 1e-4);
    dir.normalize();
    const a = (UPPER * UPPER - LOWER * LOWER + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
    const bend = new V(s * 0.6, -0.62, -0.5).applyQuaternion(chest.turn);
    bend.addScaledVector(dir, -bend.dot(dir)).normalize();
    const elbow = shoulder.clone().addScaledVector(dir, a).addScaledVector(bend, h);
    const wrist = shoulder.clone().addScaledVector(dir, d);
    const hinge = new V().crossVectors(bend, dir).normalize();
    const upper = facing(elbow.clone().sub(shoulder).normalize(), hinge).multiply(arm.upperBack);
    const fore = facing(wrist.clone().sub(elbow).normalize(), hinge).multiply(arm.foreBack);
    const place = (name, at, q) => {
      bones[name + k].position.copy(at);
      bones[name + k].quaternion.copy(q);
    };
    place('shoulder', shoulder, base.turn.clone().slerp(upper, 0.5));
    place('upper', shoulder, upper);
    place('elbow', elbow, upper.clone().slerp(fore, 0.5));
    place('fore', elbow, fore);
    m.lookAt(goal.ahead, wrist, goal.up);
    place('hand', wrist, new Q().setFromRotationMatrix(m));

    arm.fingers.forEach((f, i) => {
      const c = Array.isArray(goal.curl) ? goal.curl[i] : goal.curl;
      f.press = Math.max(0, f.press - delta * 7.5);
      const down = Math.sin(Math.min(1, f.press) * Math.PI);
      // From open to closed, each piece bends more than the one before.
      const bent = [0.1 + c * 0.36 + down * 0.24, 0.12 + c * 0.58 + down * 0.12, 0.06 + c * 0.36];
      bones[`finger${i}0${k}`].rotation.set(bent[0], -s * lerp(FINGERS[i].open, 0, clamp(c - 0.4, 0, 1) * 0.7), 0, 'YXZ');
      for (const j of [1, 2]) bones[`finger${i}${j}${k}`].rotation.x = bent[j];
    });
    for (const j of [1, 2]) bones[`thumb${j}${k}`].rotation.x = THUMB.bind[j - 1] + goal.thumb * 0.7;
  }

  return {
    root,
    bones,
    skeleton,
    arms,
    sit,
    /** A point of the head, in its own units, seen from the hips. */
    fromHead: (x, y, z) => step(head, new V(x, y, z).multiplyScalar(HEAD.scale).add(HEAD.centre), JOINT.head),
    /** Once the posture and the goals of the frame are set. */
    settle(posture, delta) {
      sit(posture);
      for (const arm of arms) reach(arm, delta);
    },
  };
}

// The tip of the index finger when it is straight, in the space of the hand.
const FINGERTIP = new V(0.032, 0.002, 0.157);
/** Where the hand has to be so the tip of its index finger touches a point, coming along "along". back is where the back of the hand looks. */
export function pointAt(arm, point, along, back) {
  m.lookAt(along, new V(), back);
  const wrist = point.clone().sub(new V(-arm.side * FINGERTIP.x, FINGERTIP.y, FINGERTIP.z).applyMatrix4(m));
  return { wrist, ahead: wrist.clone().add(along), up: back.clone().normalize() };
}

/** Where a hand goes and where it points. curl is how closed the fingers are (0 open, 1 on the keys, 2 a fist), one value or one per finger. */
export function aimHand(arm, wrist, ahead, curl = 1, up = UP, thumb = 0) {
  Object.assign(arm.goal, { wrist: wrist.clone(), ahead: ahead.clone(), curl, up, thumb });
}
