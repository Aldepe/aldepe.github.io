import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solid, KIND } from './materials.js';
import { loft, softBox, canvasTexture } from './shapes.js';
import { t as tr } from './i18n.js';
import { FONT, PALETTE, ROOM } from './theme.js';

// The desk in front of him: a glossy white top, a keyboard with real keys, a mug with steam,
// a yellow D20 and a pile of role-playing books.

export const DESK_TOP = 0.12;
/** Where the mug and the die are while nobody touches them, and where the coffee goes if the mug falls. */
export const MUG_HOME = new THREE.Vector3(0.32, DESK_TOP, 0.42);
export const MUG_TURN = -0.56;
export const SPILL = new THREE.Vector3(0.81, 0, -0.59);
export const DIE_HOME = new THREE.Vector3(0.2, DESK_TOP + 0.025, 0.55);
const TOP = { w: 1.3, d: 0.86, z: 0.6 };

/** Lays a shape that was made standing up. */
const lay = (geometry) => geometry.rotateX(-Math.PI / 2);

/**
 * The white top, with the soft shade of what always stands on it painted in.
 * things: [x, z, width, depth, turn, how dark]
 */
function topTexture(things) {
  return canvasTexture(1040, 688, (ctx, w, h) => {
    const m = w / TOP.w;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f1f9fc');
    g.addColorStop(1, '#fbfeff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const [x, z, tw, td, turn, dark] of things) {
      for (const [blur, k] of [[0.055, 0.55], [0.014, 0.75]]) {
        ctx.save();
        ctx.translate((x + TOP.w / 2) * m, (z - TOP.z + TOP.d / 2) * m);
        ctx.rotate(-turn);
        ctx.shadowColor = `rgba(12,74,106,${dark * k})`;
        ctx.shadowBlur = blur * m;
        ctx.shadowOffsetX = 4000;
        ctx.beginPath();
        // Drawn far to the left: only the blurred shadow lands on the desk. Shadows do not turn, so the shift is undone.
        ctx.translate(-4000 * Math.cos(turn), -4000 * Math.sin(turn));
        ctx.roundRect((-tw / 2) * m, (-td / 2) * m, tw * m, td * m, 0.012 * m);
        ctx.fill();
        ctx.restore();
      }
    }
  });
}

function deskTop() {
  const texture = topTexture([
    [0, 0.718, 0.25, 0.2, 0, 0.5],
    [0, 0.34, 0.44, 0.16, 0, 0.42],
    [0.5, 0.245, 0.155, 0.205, -0.2, 0.5],
  ]);
  const g = lay(softBox(TOP.w, TOP.d, 0.035, 0.03, 0.012, 8));
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / TOP.w + 0.5;
    uv[i * 2 + 1] = 0.5 - p.getZ(i) / TOP.d;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const top = solid(g, KIND.gloss, { map: texture, roughness: 0.6, clearcoat: 0.7, clearcoatRoughness: 0.22 });
  top.position.set(0, DESK_TOP - 0.0175, TOP.z);
  return top;
}

// The rows as he sees them, from far to near.
const ROWS = ['1234567890-=<', 'QWERTYUIOP[]\\', 'ASDFGHJKL;\'↵⇧', 'ZXCVBNM,./↑↓→'];

/** A keycap: wide at the bottom, a bit narrower and round at the top. */
function keycap(w, d) {
  const s = (inset, z, r) => ({ w: w - inset * 2, h: d - inset * 2, r, z });
  return lay(loft([s(0, 0, 0.004), s(0.0004, 0.006, 0.004), s(0.0022, 0.0105, 0.005), s(0.0042, 0.0118, 0.005)], { steps: 2, capEnd: true }));
}

function keyboard() {
  const group = new THREE.Group();
  // The same see-through aqua plastic as the monitor.
  const core = solid(lay(softBox(0.415, 0.137, 0.013, 0.012, 0.005, 5)), KIND.satin, { color: ROOM.plastic.core });
  core.position.y = 0.0095;
  const shell = solid(lay(softBox(0.446, 0.168, 0.023, 0.022, 0.009, 6)), KIND.clear, { color: ROOM.plastic.shell, opacity: 0.42, glow: 0.35 });
  shell.renderOrder = 1;
  shell.castShadow = true;
  shell.position.y = 0.0115;
  group.add(core, shell);

  const keys = [];
  const letters = [];
  const cells = 13;
  const place = (x, z, w, sign) => {
    keys.push(keycap(w, 0.0275).translate(x, 0.0205, z));
    if (!sign) return;
    const [row, col] = sign;
    const plane = lay(new THREE.PlaneGeometry(0.017, 0.017)).translate(x, 0.0325, z);
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + uv.getX(i)) / cells, 1 - (row + 1 - uv.getY(i)) / ROWS.length);
    letters.push(plane);
  };
  // Made as he reads it, with the space bar next to him, and then turned to face him.
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < cells; col++) place(-0.195 + col * 0.0325 + (row - 1.5) * 0.003, -0.055 + row * 0.031, 0.0295, [row, col]);
  }
  place(0, 0.069, 0.19);
  const turned = new THREE.Group();
  turned.rotation.y = Math.PI;
  const caps = solid(mergeGeometries(keys), KIND.satin, { color: ROOM.keys });
  const sheet = canvasTexture(cells * 48, ROWS.length * 48, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ROWS.forEach((line, row) => [...line].forEach((c, col) => ctx.fillText(c, col * 48 + 24, row * 48 + 26)));
  });
  const print = new THREE.Mesh(mergeGeometries(letters), new THREE.MeshLambertMaterial({ map: sheet, color: PALETTE.deep, transparent: true, depthWrite: false }));
  turned.add(caps, print);
  group.add(turned);
  return group;
}

const mugPrint = () =>
  canvasTexture(1024, 384, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.8);
    g.addColorStop(0, PALETTE.sky);
    g.addColorStop(1, PALETTE.blue);
    ctx.fillStyle = g;
    ctx.font = `bold 84px ${FONT}`;
    ctx.textAlign = 'center';
    // Away from the handle and in two lines, so it can be read from the first shot. Drawn twice because
    // it crosses the seam.
    for (const x of [0.06, 1.06]) {
      ctx.fillText('Hello,', w * x, h * 0.46);
      ctx.fillText('World', w * x, h * 0.72);
    }
  });

function mug() {
  const group = new THREE.Group();
  const profile = [[0, 0.0005], [0.029, 0.0005], [0.033, 0.002], [0.0355, 0.006], [0.0365, 0.014], [0.037, 0.05], [0.0372, 0.086], [0.0365, 0.0888], [0.0352, 0.0898], [0.0338, 0.0888], [0.033, 0.086], [0.0325, 0.05], [0.031, 0.012], [0, 0.009]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.LatheGeometry(profile, 56);
  // The print goes by height on the outside. The inside stays white.
  const { position, uv } = cup.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, i % profile.length < 9 ? position.getY(i) / 0.09 : 0.01);
  const body = solid(cup, KIND.gloss, { map: mugPrint(), roughness: 0.3 });
  body.userData.line = ROOM.mugLine;
  group.add(body);
  const bend = new THREE.CatmullRomCurve3([[0.034, 0.073], [0.05, 0.076], [0.063, 0.063], [0.063, 0.036], [0.05, 0.02], [0.034, 0.021]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const handle = solid(new THREE.TubeGeometry(bend, 28, 0.0058, 12), KIND.gloss, { color: ROOM.mug, roughness: 0.3 });
  handle.userData.line = ROOM.mugLine;
  group.add(handle);
  const coffee = solid(lay(new THREE.CircleGeometry(0.0333, 32)), KIND.satin, { color: 0x4a2614, roughness: 0.4, specularIntensity: 0.35 });
  coffee.position.y = 0.078;
  coffee.castShadow = false;
  group.add(coffee);
  // Steam: soft curls that rise and fade.
  const curl = canvasTexture(64, 256, (ctx, w, h) => {
    for (let y = 0; y < h; y += 2) {
      const t = y / h;
      const x = w / 2 + Math.sin(t * 7) * 12 * (1 - t * 0.4);
      const r = 5 + (1 - t) * 9;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.16 * Math.sin(Math.PI * Math.min(1, t * 1.1))})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const steam = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: curl, transparent: true, opacity: 0.8, depthWrite: false }));
    s.scale.set(0.03, 0.1, 1);
    s.position.set((i - 1) * 0.011, 0.14, 0);
    s.raycast = () => {};
    group.add(s);
    steam.push(s);
  }
  return { group, steam, coffee };
}

const d20Sheet = () =>
  canvasTexture(800, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, PALETTE.sunLight);
    g.addColorStop(0.5, PALETTE.sun);
    g.addColorStop(1, '#f0b400');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 0; n < 20; n++) {
      const x = (n % 5) * 160 + 80;
      const y = Math.floor(n / 5) * 160 + 95;
      // A light edge on every face.
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x, y - 78.75);
      ctx.lineTo(x - 75, y + 45);
      ctx.lineTo(x + 75, y + 45);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `bold 42px ${FONT}`;
      ctx.fillText(String(n + 1), x, y + 5);
      // 6 and 9 are told apart by a line under them.
      if (n === 5 || n === 8) ctx.fillRect(x - 12, y + 25, 24, 4);
    }
  });

function d20() {
  const g = new THREE.IcosahedronGeometry(0.031, 0);
  const uv = [];
  for (let f = 0; f < 20; f++) {
    const cx = ((f % 5) * 160 + 80) / 800;
    const cy = 1 - (Math.floor(f / 5) * 160 + 95) / 640;
    uv.push(cx, cy + 78.75 / 640, cx - 75 / 800, cy - 45 / 640, cx + 75 / 800, cy - 45 / 640);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const die = solid(g, KIND.gloss, { map: d20Sheet(), roughness: 0.3 });
  die.userData.line = ROOM.dieLine;
  return die;
}

/** A closed book lying down: two covers, a round spine and the pages between them. */
function book(w, h, d, color, title) {
  const group = new THREE.Group();
  const cover = { color };
  const paint = (m) => {
    m.userData.line = new THREE.Color(color).multiplyScalar(0.28).getHex();
    group.add(m);
    return m;
  };
  for (const y of [0.0018, h - 0.0018]) paint(solid(lay(softBox(w, d, 0.0036, 0.006, 0.0014, 3)), KIND.gloss, cover)).position.y = y;
  const spine = paint(solid(new THREE.CylinderGeometry(h / 2, h / 2, d - 0.004, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2), KIND.gloss, cover));
  spine.scale.x = 0.45;
  spine.rotation.z = Math.PI;
  spine.position.set(-w / 2 + 0.003, h / 2, 0);
  const pages = solid(new THREE.BoxGeometry(w - 0.008, h - 0.006, d - 0.009), KIND.matte, { map: pageEdges() });
  pages.position.set(0.0005, h / 2, 0);
  group.add(pages);
  if (title) {
    const label = canvasTexture(512, 700, (ctx, cw, ch) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(26, 26, cw - 52, ch - 52, 26);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `bold 74px ${FONT}`;
      title.forEach((line, i) => ctx.fillText(line, cw / 2, 180 + i * 84, cw - 90));
      // A die with twenty sides.
      ctx.translate(cw / 2, 500);
      ctx.lineWidth = 7;
      ctx.strokeStyle = PALETTE.sun;
      ctx.lineJoin = 'round';
      const six = Array.from({ length: 6 }, (_, i) => [Math.sin((i * Math.PI) / 3) * 105, -Math.cos((i * Math.PI) / 3) * 105]);
      const three = [0, 2, 4].map((i) => [Math.sin((i * Math.PI) / 3) * 58, -Math.cos((i * Math.PI) / 3) * 58]);
      ctx.beginPath();
      six.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p));
      ctx.closePath();
      three.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p));
      ctx.closePath();
      three.forEach((p, i) => { for (const k of [i * 2, (i * 2 + 1) % 6, (i * 2 + 5) % 6]) { ctx.moveTo(...p); ctx.lineTo(...six[k]); } });
      ctx.stroke();
    });
    // Turned to be read from the first shot.
    const print = new THREE.Mesh(lay(new THREE.PlaneGeometry(w * 0.94, d * 0.95)).rotateY(Math.PI), new THREE.MeshLambertMaterial({ map: label, transparent: true, depthWrite: false }));
    print.position.y = h + 0.0003;
    group.add(print);
  }
  return group;
}

let edges;
/** Thin lines, like the side of many sheets together. */
function pageEdges() {
  edges ??= canvasTexture(8, 64, (ctx, w, h) => {
    ctx.fillStyle = '#fbf8ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ddd6c2';
    for (let y = 1; y < h; y += 5) ctx.fillRect(0, y, w, 1.6);
  });
  return edges;
}

function books() {
  const group = new THREE.Group();
  let y = 0;
  for (const [w, h, d, color, turn, title] of [
    [0.15, 0.03, 0.2, ROOM.books[0], 0.1],
    [0.14, 0.025, 0.19, ROOM.books[1], -0.08],
    [0.13, 0.022, 0.18, ROOM.books[5], 0.2, tr('poster')],
  ]) {
    const b = book(w, h, d, color, title);
    b.position.y = y;
    b.rotation.y = turn;
    group.add(b);
    y += h + 0.0006;
  }
  return group;
}

/** The soft dark spot under something that moves. */
function spot(size) {
  const texture = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, 'rgba(12,74,106,0.62)');
    g.addColorStop(0.45, 'rgba(12,74,106,0.36)');
    g.addColorStop(1, 'rgba(12,74,106,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(lay(new THREE.PlaneGeometry(size, size)), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.raycast = () => {};
  return m;
}

export function createDesk() {
  const group = new THREE.Group();
  const top = deskTop();
  const things = new THREE.Group();
  group.add(top, things);

  const board = keyboard();
  board.position.set(0, DESK_TOP, 0.34);
  things.add(board);

  const cup = mug();
  cup.group.position.copy(MUG_HOME);
  cup.group.rotation.y = MUG_TURN;
  things.add(cup.group);

  const die = d20();
  die.position.copy(DIE_HOME);
  die.rotation.set(0.4, 0.6, 0.2);
  things.add(die);

  const pile = books();
  pile.position.set(0.5, DESK_TOP, 0.245);
  pile.rotation.y = -0.3;
  things.add(pile);

  // Spilled coffee, hidden until the die rolls a 1.
  const puddle = solid(lay(new THREE.CircleGeometry(0.1, 40)), KIND.satin, { color: 0x4a2614, roughness: 0.4, specularIntensity: 0.35 });
  puddle.position.set(0.41, DESK_TOP + 0.001, 0.36);
  puddle.scale.setScalar(0.001);
  puddle.castShadow = false;
  group.add(puddle);

  const spots = [[cup.group, spot(0.15), 0.045], [die, spot(0.1), 0.03]];
  for (const [, s] of spots) group.add(s);

  return {
    group,
    top,
    things,
    die,
    mug: cup.group,
    puddle,
    steam: cup.steam,
    update(time) {
      cup.steam.forEach((s, i) => {
        const k = (time * 0.22 + i / 3) % 1;
        s.position.y = 0.115 + k * 0.055;
        s.material.opacity = Math.sin(k * Math.PI) * 0.85;
        s.material.rotation = Math.sin(time * 0.7 + i * 2) * 0.12;
      });
      // The spots follow what they belong to, and fade as it goes up.
      for (const [thing, s, rest] of spots) {
        const high = Math.max(0, thing.position.y - DESK_TOP - (thing === die ? rest : 0));
        s.position.set(thing.position.x, DESK_TOP + 0.0008, thing.position.z);
        s.material.opacity = Math.max(0, 1 - high * 9);
        s.scale.setScalar(1 + high * 2);
      }
    },
  };
}
