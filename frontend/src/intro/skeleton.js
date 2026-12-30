import { Bone, Matrix4, Vector3 } from 'three';

// His bones, and where each joint is in the pose he is sculpted in: sitting, with the arms a little
// open and the forearms ahead. Units are metres, the waist is at the origin and he faces +z. The build
// uses this to say which bones move each point, and the page to move them.

const V = (x, y, z) => new Vector3(x, y, z);

/** How far under his waist the floor is, and how far over it the desk. */
export const FLOOR = -0.5;
export const DESK_TOP = 0.12;

/** The head is sculpted in its own units: this is where it goes, and a bit bigger than life. */
export const HEAD = { centre: V(0, 0.605, 0.045), scale: 1.16 };

export const UPPER = 0.225;
export const LOWER = 0.2;

/** The way the upper arm and the forearm point, on his left side. The right one is the same, mirrored. */
export const TO_ELBOW = V(0.62, -0.74, 0.2).normalize();
export const TO_WRIST = V(-0.36, 0.06, 0.93).normalize();

const shoulder = V(0.168, 0.35, -0.006);
const elbow = shoulder.clone().addScaledVector(TO_ELBOW, UPPER);
export const JOINT = {
  hips: V(0, 0, 0),
  spine: V(0, 0.09, 0),
  chest: V(0, 0.2, -0.005),
  neck: V(0, 0.42, -0.005),
  head: V(0, 0.535, 0.03),
  collar: V(0.045, 0.365, 0),
  shoulder,
  elbow,
  wrist: elbow.clone().addScaledVector(TO_WRIST, LOWER),
};

/** The same joint on the other side when s is -1. */
export const mirror = (v, s) => V(v.x * s, v.y, v.z);

// The hand has its own space: the wrist at the origin, the fingers to +z and its back to +y. This is
// the right one, with the thumb on +x. Each finger has its knuckle, how much it opens to the side, the
// length of its three pieces and how thick it is at each joint.
export const FINGERS = [
  { at: V(0.0272, 0, 0.083), open: 0.07, long: [0.0315, 0.0205, 0.0165], thick: [0.0088, 0.0082, 0.0076, 0.0066] },
  { at: V(0.0091, 0.0016, 0.0865), open: 0.012, long: [0.035, 0.0225, 0.017], thick: [0.009, 0.0084, 0.0078, 0.0067] },
  { at: V(-0.0091, 0.0006, 0.0838), open: -0.045, long: [0.0325, 0.021, 0.0168], thick: [0.0087, 0.0081, 0.0075, 0.0065] },
  { at: V(-0.0262, -0.0034, 0.0765), open: -0.12, long: [0.0258, 0.0165, 0.0152], thick: [0.0078, 0.0072, 0.0066, 0.0058] },
];
/** How bent the fingers are when they are sculpted. */
const FINGER_BIND = [0.2, 0.4, 0.25];
/** The thumb: where it starts, the direction of its first piece, its three lengths and its thickness. */
export const THUMB = { at: V(0.021, -0.006, 0.014), to: V(0.64, -0.3, 0.71).normalize(), long: [0.037, 0.0275, 0.0215], thick: [0.0125, 0.0106, 0.0096, 0.008], bind: [0.2, 0.22] };

const HAND = ['hand', 'thumb0', 'thumb1', 'thumb2', ...FINGERS.flatMap((_, i) => [0, 1, 2].map((k) => `finger${i}${k}`))];
// "shoulder" and "elbow" turn half way between the bones around them, so the cloth bends without folding flat.
const ARM = ['collar', 'shoulder', 'upper', 'elbow', 'fore', ...HAND];
/** All the bones, with those of the right side (-) before those of the left (+). */
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', ...['-', '+'].flatMap((s) => ARM.map((name) => name + s))];
export const boneAt = Object.fromEntries(BONES.map((name, i) => [name, i]));
/** From a bone of the right side to the same one on the left. */
export const OTHER_SIDE = ARM.length;

/** The bones of the right hand in the pose it is sculpted in, by name, each inside the one before. */
export function handBones() {
  const bones = {};
  const add = (name, parent, at) => {
    const bone = (bones[name] = new Bone());
    bone.position.copy(at);
    parent?.add(bone);
    return bone;
  };
  const hand = add('hand', null, V(0, 0, 0));
  FINGERS.forEach(({ at, open, long }, i) => {
    let bone = add(`finger${i}0`, hand, at);
    bone.rotation.set(FINGER_BIND[0], open, 0, 'YXZ');
    for (const k of [1, 2]) {
      bone = add(`finger${i}${k}`, bone, V(0, 0, long[k - 1]));
      bone.rotation.x = FINGER_BIND[k];
    }
  });
  // The nail of the thumb looks up and out, and it closes towards the fingers.
  const side = V(0.6, 0.75, -0.25).cross(THUMB.to).normalize();
  let bone = add('thumb0', hand, THUMB.at);
  bone.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(side, THUMB.to.clone().cross(side), THUMB.to));
  for (const k of [1, 2]) {
    bone = add(`thumb${k}`, bone, V(0, 0, THUMB.long[k - 1]));
    bone.rotation.x = THUMB.bind[k - 1];
  }
  return bones;
}
