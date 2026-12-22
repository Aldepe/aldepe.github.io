import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { inkMesh, KIND } from './ink.js';
import { DESK_TOP } from './desk.js';
import { t as tr } from './i18n.js';
import { FONT, PALETTE, ROOM, LOOKS } from './theme.js';

// The room around the desk: walls, a rainy window, a poster, a shelf with a
// light strip, the chair and the old monitor with the live screen.

export const SCREEN = { center: new THREE.Vector3(0, 0.45, 0.608), width: 0.4, height: 0.3 };
const FLOOR = DESK_TOP - 0.75;

function canvasTexture(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const box = (w, h, d, color, x, y, z, r = 0.006) => {
  const m = inkMesh(new RoundedBoxGeometry(w, h, d, 2, r), KIND.plain, { color });
  m.position.set(x, y, z);
  return m;
};

/** A box of see-through plastic: a solid core inside a glossy aqua shell. */
export function plasticBox(w, h, d, x, y, z, r = 0.01) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const core = inkMesh(new RoundedBoxGeometry(w * 0.82, h * 0.82, d * 0.7, 2, r), KIND.plain, { color: ROOM.plastic.core });
  const shell = inkMesh(new RoundedBoxGeometry(w, h, d, 3, r), KIND.shiny, { color: ROOM.plastic.shell, opacity: 0.45 });
  shell.userData.noOutline = true;
  shell.renderOrder = 1;
  g.add(core, shell);
  return g;
}

// What the window shows depends on the visitor's clock.
export function periodOf(hour) {
  if (hour >= 8 && hour < 18) return 'day';
  if ((hour >= 18 && hour < 21) || (hour >= 6 && hour < 8)) return 'sunset';
  return 'night';
}

export const lookOf = (period) => LOOKS[period];

function skyTexture(period) {
  const look = LOOKS[period];
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, look.sky[0]);
    g.addColorStop(1, look.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < look.stars; i++) ctx.fillRect(Math.random() * w, Math.random() * h * 0.7, 1.5, 1.5);
    ctx.fillStyle = look.sun;
    ctx.shadowColor = look.sun;
    ctx.shadowBlur = period === 'night' ? 0 : 30;
    ctx.beginPath();
    ctx.arc(190, period === 'sunset' ? 150 : 60, period === 'day' ? 26 : 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (period === 'day') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [x, y] of [[50, 50], [120, 90]]) for (const [dx, dy, r] of [[0, 0, 14], [14, -6, 16], [30, 0, 12]]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The city far away, with lit windows.
    for (let x = 0; x < w; x += 14) {
      const bh = 30 + Math.random() * 60;
      ctx.fillStyle = look.city;
      ctx.fillRect(x, h - bh, 13, bh);
      ctx.fillStyle = PALETTE.sun;
      for (let k = 0; k < 4; k++) if (Math.random() < look.lights) ctx.fillRect(x + 3 + (k % 2) * 5, h - bh + 6 + Math.floor(k / 2) * 10, 3, 4);
    }
  });
}

function poster() {
  return canvasTexture(256, 360, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, PALETTE.aqua);
    g.addColorStop(1, PALETTE.sky);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // An original dragon over a mountain.
    ctx.fillStyle = PALETTE.green;
    ctx.beginPath();
    ctx.moveTo(0, 300); ctx.lineTo(80, 200); ctx.lineTo(130, 250); ctx.lineTo(190, 170); ctx.lineTo(256, 300); ctx.lineTo(256, 360); ctx.lineTo(0, 360);
    ctx.fill();
    ctx.fillStyle = PALETTE.deep;
    ctx.beginPath();
    ctx.moveTo(60, 150); ctx.lineTo(120, 120); ctx.lineTo(135, 80); ctx.lineTo(150, 115); ctx.lineTo(220, 70);
    ctx.lineTo(180, 140); ctx.lineTo(200, 160); ctx.lineTo(140, 150); ctx.lineTo(110, 175);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(tr('poster')[0], w / 2, 40);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(tr('poster')[1], w / 2, 64);
  });
}

function chair() {
  const g = new THREE.Group();
  const fabric = ROOM.chair;
  g.add(box(0.48, 0.07, 0.46, fabric, 0, -0.09, -0.02, 0.025));
  const back = box(0.44, 0.56, 0.07, fabric, 0, 0.22, -0.24, 0.03);
  back.rotation.x = -0.12;
  g.add(back);
  const pole = inkMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 12), KIND.shiny, { color: ROOM.chairLegs });
  pole.position.y = -0.32;
  g.add(pole);
  for (let i = 0; i < 5; i++) {
    const leg = box(0.3, 0.025, 0.04, ROOM.chairLegs, 0, FLOOR + 0.06, 0, 0.01);
    leg.rotation.y = (i / 5) * Math.PI * 2;
    leg.translateX(0.15);
    g.add(leg);
  }
  return g;
}

export function createRoom(screenTexture, period = 'night') {
  const look = LOOKS[period];
  const room = new THREE.Group();

  // Floor and walls.
  const floor = inkMesh(new THREE.PlaneGeometry(4, 4), KIND.plain, { color: ROOM.floor });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.userData.noOutline = true;
  room.add(floor);
  const wall = inkMesh(new THREE.PlaneGeometry(4, 2.6), KIND.plain, { color: look.wall });
  wall.position.set(0, FLOOR + 1.3, 1.25);
  wall.rotation.y = Math.PI;
  wall.userData.noOutline = true;
  room.add(wall);
  const side = inkMesh(new THREE.PlaneGeometry(4, 2.6), KIND.plain, { color: look.side });
  side.position.set(-1.3, FLOOR + 1.3, 0);
  side.rotation.y = Math.PI / 2;
  side.userData.noOutline = true;
  room.add(side);

  // Window with the night city and rain.
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.55), new THREE.MeshBasicMaterial({ map: skyTexture(period) }));
  sky.position.set(-0.75, 0.85, 1.245);
  sky.rotation.y = Math.PI;
  sky.userData.noOutline = true;
  room.add(sky);
  for (const [w, h, x, y] of [[0.76, 0.04, -0.75, 1.13], [0.76, 0.04, -0.75, 0.57], [0.04, 0.6, -1.12, 0.85], [0.04, 0.6, -0.38, 0.85], [0.03, 0.55, -0.75, 0.85], [0.7, 0.03, -0.75, 0.85]]) {
    room.add(box(w, h, 0.03, ROOM.frame, x, y, 1.23, 0.008));
  }
  const rain = [];
  const drop = new THREE.MeshBasicMaterial({ color: 0xbfd6ff, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 40; i++) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.002, 0.04), drop);
    r.position.set(-1.08 + Math.random() * 0.66, 0.6 + Math.random() * 0.5, 1.24);
    r.rotation.set(0, Math.PI, 0.15);
    r.userData = { noOutline: true, speed: 0.6 + Math.random() * 0.5 };
    r.visible = period === 'night';
    room.add(r);
    rain.push(r);
  }

  // Poster and a shelf with a light strip under it.
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.45), new THREE.MeshBasicMaterial({ map: poster() }));
  art.position.set(0.72, 0.85, 1.24);
  art.rotation.y = Math.PI;
  room.add(art);
  room.add(box(0.9, 0.025, 0.2, ROOM.shelf, 0, 1.18, 1.14));
  const bookColors = ROOM.books;
  bookColors.forEach((c, i) => room.add(box(0.04, 0.17 + (i % 3) * 0.02, 0.14, c, -0.3 + i * 0.05, 1.28 + (i % 3) * 0.01, 1.14, 0.004)));
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.008, 0.01), new THREE.MeshBasicMaterial({ color: ROOM.strip }));
  led.position.set(0, 1.163, 1.05);
  room.add(led);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.6),
    new THREE.MeshBasicMaterial({ color: ROOM.strip, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.set(0, 1.0, 1.24);
  glow.rotation.y = Math.PI;
  glow.userData.noOutline = true;
  room.add(glow);

  // Old monitor in see-through aqua plastic, with the live screen.
  room.add(plasticBox(0.5, 0.4, 0.06, 0, SCREEN.center.y, SCREEN.center.z + 0.036, 0.02));
  room.add(plasticBox(0.4, 0.32, 0.3, 0, SCREEN.center.y - 0.01, SCREEN.center.z + 0.2, 0.03));
  room.add(plasticBox(0.18, 0.05, 0.18, 0, DESK_TOP + 0.025, SCREEN.center.z + 0.12, 0.01));
  room.add(plasticBox(0.06, 0.1, 0.06, 0, DESK_TOP + 0.08, SCREEN.center.z + 0.12, 0.01));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.width + 0.02, SCREEN.height + 0.02), new THREE.MeshBasicMaterial({ color: ROOM.plastic.core }));
  glass.position.copy(SCREEN.center).add(new THREE.Vector3(0, 0, 0.0005));
  glass.rotation.y = Math.PI;
  glass.userData.noOutline = true;
  room.add(glass);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN.width, SCREEN.height),
    new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false }),
  );
  screen.position.copy(SCREEN.center);
  screen.rotation.y = Math.PI;
  screen.userData.noOutline = true;
  room.add(screen);
  const power = new THREE.Mesh(new THREE.CircleGeometry(0.006, 12), new THREE.MeshBasicMaterial({ color: ROOM.power }));
  power.position.set(0.2, SCREEN.center.y - 0.17, SCREEN.center.z - 0.0005);
  power.rotation.y = Math.PI;
  room.add(power);

  // Daylight coming in through the window.
  if (period !== 'night') {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 1.6),
      new THREE.MeshBasicMaterial({ color: ROOM.beam[period], transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    );
    beam.position.set(-0.6, 0.55, 0.65);
    beam.rotation.set(-0.9, 0.35, 0);
    beam.userData.noOutline = true;
    room.add(beam);
  }

  const seat = chair();

  return {
    room,
    screen,
    seat,
    sky,
    /** A lightning flash in the window, from 1 down to 0. */
    lightning(k) {
      sky.material.color.setScalar(1 + k * 3);
    },
    update(time, delta) {
      for (const r of rain) {
        r.position.y -= r.userData.speed * delta;
        if (r.position.y < 0.6) r.position.y = 1.1;
      }
      const hue = (time * 0.05) % 1;
      led.material.color.setHSL(hue, 1, 0.55);
      glow.material.color.setHSL(hue, 1, 0.5);
    },
  };
}
