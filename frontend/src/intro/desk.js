import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inkMesh, KIND } from './ink.js';
import { FONT, PALETTE, ROOM } from './theme.js';

// The desk in front of him: a glossy white top, a keyboard with real keys,
// a mug with steam, a yellow D20 and a pile of role-playing books.

export const DESK_TOP = 0.12;

function canvasTexture(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const wood = () =>
  canvasTexture(512, 256, (ctx, w, h) => {
    for (let y = 0; y < h; y += 42) {
      ctx.fillStyle = ['#f7fbfc', '#eef6f9', '#f3f9fb'][(y / 42) % 3];
      ctx.fillRect(0, y, w, 41);
      ctx.fillStyle = '#c9dde6';
      ctx.fillRect(0, y + 41, w, 1);
    }
    ctx.strokeStyle = 'rgba(95, 208, 242, 0.12)';
    for (let i = 0; i < 90; i++) {
      const y = Math.random() * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w / 3, y + 4, (2 * w) / 3, y - 4, w, y + 1);
      ctx.stroke();
    }
  });

const mugPrint = () =>
  canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PALETTE.blue;
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Hello, World', w * 0.25, h * 0.58);
  });

const d20Sheet = () =>
  canvasTexture(320, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 320, 256);
    g.addColorStop(0, PALETTE.sunLight);
    g.addColorStop(0.5, PALETTE.sun);
    g.addColorStop(1, '#e0a800');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 320, 256);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 0; n < 20; n++) ctx.fillText(String(n + 1), (n % 5) * 64 + 32, Math.floor(n / 5) * 64 + 38);
  });

function d20() {
  const g = new THREE.IcosahedronGeometry(0.031, 0).toNonIndexed();
  const uv = [];
  for (let f = 0; f < 20; f++) {
    const cx = ((f % 5) * 64 + 32) / 320;
    const cy = 1 - (Math.floor(f / 5) * 64 + 38) / 256;
    const r = 30 / 320;
    uv.push(cx, cy + r * 1.05, cx - r, cy - r * 0.6, cx + r, cy - r * 0.6);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return inkMesh(g, KIND.shiny, { map: d20Sheet() });
}

function keyboard() {
  const group = new THREE.Group();
  // The same see-through aqua plastic as the monitor.
  const core = inkMesh(new RoundedBoxGeometry(0.4, 0.012, 0.13, 2, 0.004), KIND.plain, { color: ROOM.plastic.core });
  core.position.y = 0.009;
  const shell = inkMesh(new RoundedBoxGeometry(0.44, 0.022, 0.16, 3, 0.006), KIND.shiny, { color: ROOM.plastic.shell, opacity: 0.45 });
  shell.userData.noOutline = true;
  shell.renderOrder = 1;
  shell.position.y = 0.011;
  group.add(core, shell);
  const keys = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 13; col++) {
      keys.push(new RoundedBoxGeometry(0.026, 0.012, 0.026, 2, 0.004).translate(-0.195 + col * 0.0325 + row * 0.006, 0.027, -0.055 + row * 0.031));
    }
  }
  keys.push(new RoundedBoxGeometry(0.19, 0.012, 0.026, 2, 0.004).translate(0, 0.027, 0.07));
  group.add(inkMesh(mergeGeometries(keys), KIND.plain, { color: ROOM.keys }));
  return group;
}

function mug() {
  const group = new THREE.Group();
  const profile = [[0.0, 0], [0.034, 0], [0.036, 0.004], [0.037, 0.09], [0.033, 0.09], [0.032, 0.012], [0.0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
  group.add(inkMesh(new THREE.LatheGeometry(profile, 40), KIND.shiny, { map: mugPrint() }));
  const handle = inkMesh(new THREE.TorusGeometry(0.022, 0.006, 10, 20, Math.PI), KIND.shiny, { color: ROOM.mug });
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.037, 0.045, 0);
  group.add(handle);
  const coffee = inkMesh(new THREE.CircleGeometry(0.032, 24), KIND.plain, { color: 0x3b2418 });
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.08;
  coffee.userData.noOutline = true;
  group.add(coffee);
  // Steam: thin wavy ribbons that rise and fade.
  const steam = [];
  for (let i = 0; i < 3; i++) {
    const points = [];
    for (let k = 0; k <= 10; k++) points.push(new THREE.Vector3(Math.sin(k * 0.9 + i * 2) * 0.008, 0.09 + k * 0.009, (i - 1) * 0.008));
    const s = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.0025, 5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    s.userData.noOutline = true;
    group.add(s);
    steam.push(s);
  }
  return { group, steam, coffee };
}

function books() {
  const group = new THREE.Group();
  const list = [
    [0.15, 0.03, 0.2, ROOM.books[0], 0.1],
    [0.14, 0.025, 0.19, ROOM.books[1], -0.08],
    [0.13, 0.022, 0.18, ROOM.books[5], 0.2],
  ];
  let y = 0;
  for (const [w, h, d, color, turn] of list) {
    const cover = inkMesh(new RoundedBoxGeometry(w, h, d, 2, 0.003), KIND.plain, { color });
    cover.position.y = y + h / 2;
    cover.rotation.y = turn;
    const pages = inkMesh(new THREE.BoxGeometry(w * 0.96, h * 0.75, d * 0.97), KIND.plain, { color: ROOM.pages });
    pages.position.set(0.004, 0, 0);
    pages.userData.noOutline = true;
    cover.add(pages);
    group.add(cover);
    y += h;
  }
  return group;
}

export function createDesk() {
  const group = new THREE.Group();
  const top = inkMesh(new RoundedBoxGeometry(1.3, 0.035, 0.86, 3, 0.008), KIND.plain, { map: wood() });
  top.position.set(0, DESK_TOP - 0.0175, 0.6);
  group.add(top);

  const board = keyboard();
  board.position.set(0, DESK_TOP, 0.34);
  group.add(board);

  const cup = mug();
  cup.group.position.set(0.32, DESK_TOP, 0.42);
  cup.group.rotation.y = 2.2;
  group.add(cup.group);

  const die = d20();
  die.position.set(0.3, DESK_TOP + 0.025, 0.56);
  die.rotation.set(0.4, 0.6, 0.2);
  group.add(die);

  const pile = books();
  pile.position.set(0.42, DESK_TOP, 0.24);
  pile.rotation.y = -0.3;
  group.add(pile);

  // Spilled coffee, hidden until the die rolls a 1.
  const puddle = inkMesh(new THREE.CircleGeometry(0.1, 28), KIND.shiny, { color: 0x3b2418 });
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(0.41, DESK_TOP + 0.001, 0.36);
  puddle.scale.setScalar(0.001);
  puddle.userData.noOutline = true;
  group.add(puddle);

  return {
    group,
    die,
    mug: cup.group,
    puddle,
    steam: cup.steam,
    update(time) {
      cup.steam.forEach((s, i) => {
        s.position.y = ((time * 0.02 + i * 0.01) % 0.03) - 0.005;
        s.material.opacity = 0.3 + Math.sin(time * 2 + i) * 0.1;
      });
    },
  };
}
