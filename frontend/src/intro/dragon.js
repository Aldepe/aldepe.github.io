import * as THREE from 'three';
import { inkMesh, KIND } from './ink.js';
import { ROOM } from './theme.js';

// Bug, the little pet dragon. Built from simple round pieces, about the size
// of a hand. He faces +z; the origin is between his feet.

const GREEN = ROOM.dragon.body;
const BELLY = ROOM.dragon.belly;
const WING = ROOM.dragon.wing;
const HORN = ROOM.dragon.horn;

function part(geometry, color, x, y, z, kind = KIND.plain) {
  const m = inkMesh(geometry, kind, { color });
  m.position.set(x, y, z);
  return m;
}

export function createDragon() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.028;
  group.add(body);

  const trunk = part(new THREE.SphereGeometry(0.022, 20, 14), GREEN, 0, 0, 0);
  trunk.scale.set(1, 0.9, 1.25);
  body.add(trunk);
  const belly = part(new THREE.SphereGeometry(0.018, 16, 12), BELLY, 0, -0.004, 0.009);
  belly.scale.set(0.9, 0.85, 1.1);
  body.add(belly);

  // Head on a short neck, so it can look around.
  const head = new THREE.Group();
  head.position.set(0, 0.02, 0.022);
  body.add(head);
  head.add(part(new THREE.SphereGeometry(0.017, 18, 14), GREEN, 0, 0.006, 0.006));
  const snout = part(new THREE.SphereGeometry(0.011, 14, 10), GREEN, 0, 0.0, 0.02);
  snout.scale.set(1.1, 0.8, 1.1);
  head.add(snout);
  for (const s of [-1, 1]) {
    const eye = part(new THREE.SphereGeometry(0.0062, 12, 10), 0xffffff, s * 0.0085, 0.011, 0.016);
    head.add(eye);
    const pupil = part(new THREE.SphereGeometry(0.0032, 10, 8), 0x111111, s * 0.0092, 0.0115, 0.0212);
    pupil.userData.noOutline = true;
    head.add(pupil);
    const horn = part(new THREE.ConeGeometry(0.004, 0.016, 8), HORN, s * 0.009, 0.024, -0.002);
    horn.rotation.set(-0.5, 0, s * -0.35);
    head.add(horn);
    const nostril = part(new THREE.SphereGeometry(0.0015, 6, 4), 0x1d3d28, s * 0.004, 0.004, 0.03);
    nostril.userData.noOutline = true;
    head.add(nostril);
  }

  // Spikes along the back.
  for (let i = 0; i < 4; i++) {
    const spike = part(new THREE.ConeGeometry(0.0035, 0.009, 6), HORN, 0, 0.02 - i * 0.002, 0.012 - i * 0.011);
    spike.rotation.x = -0.4;
    body.add(spike);
  }

  // Tail: a chain of balls that waves.
  const tail = [];
  let parent = body;
  for (let i = 0; i < 6; i++) {
    const joint = new THREE.Group();
    joint.position.set(0, i === 0 ? -0.004 : 0.0, i === 0 ? -0.024 : -0.009);
    joint.add(part(new THREE.SphereGeometry(0.0085 - i * 0.0011, 10, 8), GREEN, 0, 0, 0));
    parent.add(joint);
    tail.push(joint);
    parent = joint;
  }
  const tip = part(new THREE.ConeGeometry(0.006, 0.012, 4), WING, 0, 0, -0.008);
  tip.rotation.x = -Math.PI / 2;
  parent.add(tip);

  // Wings: thin fans that flap.
  const wings = [];
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(s * 0.04, 0.022);
    shape.lineTo(s * 0.034, 0.004);
    shape.lineTo(s * 0.028, -0.006);
    shape.lineTo(s * 0.016, -0.004);
    shape.lineTo(0, -0.01);
    const wing = new THREE.Group();
    wing.position.set(s * 0.012, 0.016, -0.004);
    const membrane = inkMesh(new THREE.ShapeGeometry(shape), KIND.plain, { color: WING, side: THREE.DoubleSide });
    membrane.rotation.x = -Math.PI / 2 + 0.3;
    wing.add(membrane);
    body.add(wing);
    wings.push({ wing, side: s });
  }

  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const leg = new THREE.Group();
    leg.position.set(x * 0.013, -0.012, z * 0.012);
    const shin = part(new THREE.CapsuleGeometry(0.0045, 0.01, 4, 8), GREEN, 0, -0.008, 0);
    leg.add(shin);
    leg.add(part(new THREE.SphereGeometry(0.005, 8, 6), BELLY, 0, -0.015, 0.003));
    body.add(leg);
    legs.push({ leg, phase: (x * z > 0 ? 0 : Math.PI) });
  }

  // Little puffs of smoke for when he sneezes.
  const puffs = [];
  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0 }));
    puff.userData.noOutline = true;
    head.add(puff);
    puffs.push(puff);
  }

  group.scale.setScalar(1.25);
  return {
    group,
    head,
    /** walk: how fast the legs move, 0 when standing. sneeze: 0..1 */
    animate(time, walk, sneeze = 0) {
      for (const { leg, phase } of legs) leg.rotation.x = Math.sin(time * 14 + phase) * 0.7 * walk;
      body.position.y = 0.028 + Math.abs(Math.sin(time * 14)) * 0.003 * walk;
      tail.forEach((j, i) => (j.rotation.y = Math.sin(time * 4 - i * 0.7) * 0.25));
      const flap = sneeze > 0 ? Math.sin(time * 30) * 0.6 : Math.sin(time * 3) * 0.15;
      for (const { wing, side } of wings) wing.rotation.z = side * (0.2 + flap);
      puffs.forEach((p, i) => {
        const k = THREE.MathUtils.clamp(sneeze * 1.6 - i * 0.12, 0, 1);
        p.position.set((i - 2) * 0.004, 0.004 + k * 0.01, 0.03 + k * 0.05);
        p.scale.setScalar(0.3 + k * 1.6);
        p.material.opacity = k > 0 && k < 1 ? 0.8 * (1 - k) : 0;
      });
    },
  };
}
