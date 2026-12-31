import * as THREE from 'three';
import { solid, KIND } from './materials.js';
import { loft, stretch } from './shapes.js';
import { DESK_TOP } from './skeleton.js';
import { PALETTE, THINGS } from './theme.js';

// The old monitor: a white frame, a see-through aqua shell with the tube inside, and a round foot.
// Everything is made for a screen of 0.4 x 0.3 and stretched to the shape of the window.

export const SCREEN = { center: new THREE.Vector3(0, 0.45, 0.608), width: 0.4, height: 0.3 };

// How wide the white frame is, and the whole edge with the aqua plastic around it.
const FRAME = 0.017;
const RIM = 0.044;

const around = (out, z, r) => ({ w: SCREEN.width + out * 2, h: SCREEN.height + out * 2, r: r ?? 0.008 + out * 1.05, z });

/** Sections of the white frame, from the screen outwards. */
const frameSections = () => [[0, -0.002], [0.0015, 0.0045], [0.005, 0.0085], [0.009, 0.0098], [0.013, 0.0085], [0.016, 0.0045], [FRAME, -0.001], [FRAME, -0.02]].map(([out, z]) => around(out, z));

/** The aqua shell: a round edge around the frame that goes on behind it and closes in a round back. */
function shellSections() {
  const list = [[0.0155, 0.002], [0.019, 0.0105], [0.025, 0.0145], [0.031, 0.0138], [0.037, 0.0095], [0.0415, 0.002], [RIM, -0.009], [RIM, -0.022]].map(([out, z]) => around(out, z));
  return [...list, ...backSections(0)];
}

/** Behind: wide near the frame, round at the end. grow makes it bigger or smaller. */
function backSections(grow) {
  const W = SCREEN.width + RIM * 2;
  const H = SCREEN.height + RIM * 2;
  const list = [];
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    const k = Math.pow(1 - Math.pow(t, 3.2), 0.5) * (1 - t * 0.24);
    list.push({ w: Math.max(0.01, W * k + grow * 2), h: Math.max(0.01, H * k + grow * 2), r: 0.054 + t * 0.07, z: -0.022 - t * (0.27 + grow), y: -t * 0.012 });
  }
  return list;
}

export function createMonitor(wallpaper, screenTexture) {
  const group = new THREE.Group();
  // It looks towards him, so its front is turned to -z.
  const body = new THREE.Group();
  body.position.copy(SCREEN.center);
  body.rotation.y = Math.PI;
  group.add(body);

  const frame = solid(loft(frameSections(), { steps: 8 }), KIND.gloss, { color: THINGS.monitor.frame, side: THREE.DoubleSide });
  body.add(frame);

  const shell = solid(loft(shellSections(), { steps: 10, capEnd: true }), KIND.clear, { color: THINGS.plastic.shell, opacity: 0.5, glow: 0.4 });
  shell.renderOrder = 2;
  shell.castShadow = true;
  // The tube inside, seen through the shell.
  const tube = solid(loft([around(FRAME + 0.008, -0.012), ...backSections(-0.03)], { steps: 8, capStart: true, capEnd: true }), KIND.satin, { color: THINGS.plastic.core });
  body.add(tube, shell);

  const border = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.width + 0.012, SCREEN.height + 0.012), new THREE.MeshBasicMaterial({ color: PALETTE.ink }));
  border.position.z = -0.0012;
  body.add(border);
  // The background of the desktop, and in front of it the icons and the windows.
  const sheet = new THREE.PlaneGeometry(SCREEN.width, SCREEN.height);
  const screen = new THREE.Group();
  const front = new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false, transparent: true, depthWrite: false }));
  front.position.z = 0.0004;
  screen.add(new THREE.Mesh(sheet, new THREE.MeshBasicMaterial({ map: wallpaper, toneMapped: false })), front);
  body.add(screen);

  // Power light, sunk in the frame.
  const power = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 14, 10).scale(1, 1, 0.5), new THREE.MeshBasicMaterial({ color: THINGS.power, toneMapped: false }));
  body.add(power);

  // Foot: a see-through pebble with a white neck.
  const foot = new THREE.Group();
  foot.position.set(0, DESK_TOP, SCREEN.center.z + 0.11);
  const bottom = SCREEN.center.y - SCREEN.height / 2 - RIM - DESK_TOP;
  const neck = solid(new THREE.CylinderGeometry(0.034, 0.05, bottom + 0.05, 28, 1, true).translate(0, bottom / 2 + 0.03, 0), KIND.gloss, { color: THINGS.monitor.frame });
  const dome = (r, h) => {
    const points = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * (Math.PI / 2);
      points.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * r), 0.004 + Math.sin(a) * h));
    }
    points.unshift(new THREE.Vector2(r * 0.97, 0));
    return new THREE.LatheGeometry(points, 48);
  };
  const base = solid(dome(0.125, 0.034), KIND.clear, { color: THINGS.plastic.shell, opacity: 0.5, glow: 0.4 });
  base.scale.z = 0.82;
  base.castShadow = true;
  base.renderOrder = 2;
  const inside = solid(dome(0.095, 0.018), KIND.satin, { color: THINGS.plastic.core });
  inside.scale.z = 0.8;
  foot.add(neck, inside, base);
  group.add(foot);

  return {
    group,
    /** How much of the icons and the windows is seen. */
    show(amount) {
      front.material.opacity = amount;
    },
    /** Gives the screen the proportions of the window, and the frame around it follows. */
    fit(aspect) {
      const wide = THREE.MathUtils.clamp(aspect, 0.42, 2.4) * SCREEN.height;
      const dx = (wide - SCREEN.width) / 2;
      for (const m of [frame, shell, tube, border]) stretch(m.geometry, dx, -0.0225, SCREEN.width / 2 + RIM);
      screen.scale.x = wide / SCREEN.width;
      power.position.set(wide / 2 - 0.01, -SCREEN.height / 2 - FRAME * 0.53, 0.0098);
    },
  };
}
