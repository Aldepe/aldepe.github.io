import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solid, material, KIND, NO_PHOTO } from './materials.js';
import { canvasTexture, mirrored } from './shapes.js';
import { COLORS } from './colors.js';
import { hairGeometry, browGeometry, beardGeometry } from './hair.js';
import { createEyes, createGlasses } from './face.js';
import { createRig } from './rig.js';
import { HEAD, JOINT, OTHER_SIDE } from './skeleton.js';

// The character. The skin, the hoodie, the hands and the legs are sculpted when the site is built (sculpt/),
// and here they are put on the skeleton with the hair, the eyes and the glasses. Units are metres, the
// waist is at the origin and he faces +z.

const LINES = { skin: 0x6b3a28, cloth: 0x06293c, jeans: 0x0c1c2b, shoe: 0x4d7488 };

/** What goes on the head and does not bend: the eyes, the glasses and, later, the hair. */
function createFace() {
  const face = new THREE.Group();
  face.position.subVectors(HEAD.centre, JOINT.head);
  face.scale.setScalar(HEAD.scale);
  const eyes = createEyes(COLORS.skin.clone().lerp(COLORS.shade, 0.35));
  const glasses = createGlasses();
  face.add(eyes.group, glasses);
  return { face, eyes: eyes.list, glasses };
}

/** The hair and the beard, lock by lock. It takes a while, so it is apart from the rest. */
function createHair(photo, light) {
  const group = new THREE.Group();
  const { cap, locks } = hairGeometry(light);
  group.add(solid(cap, KIND.hair, { color: COLORS.hair, anisotropy: 0, vertexColors: false }), solid(locks, KIND.hair, { color: COLORS.hair }));
  // The photo brings its own eyebrows.
  if (!photo) group.add(solid(browGeometry(), KIND.hair, { color: COLORS.beard }));
  group.add(solid(beardGeometry(light), KIND.hair, { color: COLORS.beard, roughness: 0.6 }));
  // Thin locks would only get spots of shadow, and the shadow of the head needs just its round shape.
  group.traverse((o) => { o.receiveShadow = false; o.castShadow = !light && o.geometry === cap; });
  return group;
}

/** Drawstrings with metal tips. */
function createTrim() {
  const trim = new THREE.Group();
  trim.position.copy(JOINT.chest).negate();
  const both = (make) => mergeGeometries([-1, 1].map(make));
  const string = (s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.022, 0.424, 0.1], [0.03, 0.392, 0.117], [0.034, 0.345, 0.116], [0.031, 0.298, 0.114]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))), 20, 0.0036, 8);
  const tip = (s) => new THREE.CapsuleGeometry(0.0046, 0.014, 4, 12).translate(s * 0.031, 0.289, 0.114);
  trim.add(solid(both(string), KIND.matte, { color: 0xf3f8fa }), solid(both(tip), KIND.gloss, { color: 0xd5dde2, metalness: 0.9, roughness: 0.3 }));
  return trim;
}

/** Simple shapes nobody sees, to know if the pointer is over him without going through every triangle. */
function createTouch(face, root) {
  const [ball, body] = [new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8)), new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.18, 4, 12))];
  body.position.y = 0.2;
  face.add(ball);
  root.add(body);
  for (const shape of [ball, body]) shape.visible = false;
  return [ball, body];
}

/** Puts him together. Without a photo he gets a sculpted face; light is the version for phones. */
export function createHero(pieces, photo, light = false) {
  const rig = createRig();
  const { root, bones, skeleton } = rig;
  /** A piece that bends with the skeleton. at says where its own origin goes. */
  const bending = (geometry, kind, options, line, at = new THREE.Matrix4()) => {
    const mesh = new THREE.SkinnedMesh(geometry, material(kind, { vertexColors: true, ...options }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.line = line;
    root.add(mesh);
    mesh.bind(skeleton, at);
    return mesh;
  };
  const headPlace = new THREE.Matrix4().compose(HEAD.centre, new THREE.Quaternion(), new THREE.Vector3().setScalar(HEAD.scale));
  bending(pieces.head, KIND.skin, { photo: photo && { ...photo, skin: COLORS.skin }, beard: COLORS.beard }, LINES.skin, headPlace);
  // The cloth takes a soft light on its edges, and has a small logo printed on the chest. Under a raised
  // arm some folds turn over, so it is drawn on both sides.
  const hoodie = bending(pieces.hoodie, KIND.cloth, { sheenColor: 0x2f9fd6, side: THREE.DoubleSide, photo: printAt(logoTexture(), 0.08, 0.3, 0.052, 0.026) }, LINES.cloth);
  // The same program as the head, with nothing on the photo.
  const hands = [pieces.hand, mirrored(pieces.hand, OTHER_SIDE)].map((g) => bending(g, KIND.skin, { photo: photo && NO_PHOTO }, LINES.skin));

  const { face, eyes, glasses } = createFace();
  bones.head.add(face);
  bones.chest.add(createTrim());

  const jeans = solid(pieces.jeans, KIND.cloth, { sheenColor: 0x4f7ea3 });
  const shoes = [pieces.shoe, mirrored(pieces.shoe)].map((g) => solid(g, KIND.satin));
  jeans.userData.line = LINES.jeans;
  for (const shoe of shoes) shoe.userData.line = LINES.shoe;
  root.add(jeans, ...shoes);

  /** Puts the hair on his head, and gives it. */
  const growHair = () => {
    const hair = createHair(photo, light);
    face.add(hair);
    return hair;
  };
  return { ...rig, face, eyes, glasses, hoodie, hands, growHair, touch: createTouch(face, root) };
}

/** Where a picture is printed on the chest: its middle and its size. */
const printAt = (texture, x, y, w, h) => ({ texture, skin: 0xbff1ff, xform: new THREE.Vector4(0.5 - x / w, 0.5 - y / h, 1 / w, 1 / h) });

function logoTexture() {
  return canvasTexture(256, 128, (ctx) => {
    ctx.font = 'bold 92px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#bff1ff';
    ctx.fillText('</>', 128, 68);
  });
}
