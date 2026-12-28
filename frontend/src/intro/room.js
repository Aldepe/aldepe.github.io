import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solid, material, KIND } from './materials.js';
import { softBox, joined, canvasTexture } from './shapes.js';
import { FLOOR } from './skeleton.js';
import { t as tr } from './i18n.js';
import { FONT, PALETTE, ROOM, LOOKS } from './theme.js';

// The room around the desk: calm walls, a window with depth, a poster, a shelf with a light strip
// and the chair.

const BACK = 1.25;
const HEIGHT = 2.6;
const PANE = { x: -0.75, y: 0.85, w: 0.74, h: 0.58 };
const REVEAL = 0.1;

// What the window shows depends on the visitor's clock.
export function periodOf(hour) {
  if (hour >= 8 && hour < 18) return 'day';
  if ((hour >= 18 && hour < 21) || (hour >= 6 && hour < 8)) return 'sunset';
  return 'night';
}

export const lookOf = (period) => LOOKS[period];

const css = (hex) => `#${new THREE.Color(hex).getHexString()}`;

/** A wall 4 m wide, painted with its own soft light. draw gets a canvas that measures in metres. */
function wallTexture(color, tone, draw) {
  return canvasTexture(1024, 666, (ctx, w, h) => {
    ctx.fillStyle = css(color);
    ctx.fillRect(0, 0, w, h);
    ctx.scale(w / 4, h / HEIGHT);
    const down = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    down.addColorStop(0, 'rgba(255,255,255,0.28)');
    down.addColorStop(0.55, 'rgba(255,255,255,0.05)');
    down.addColorStop(1, `rgba(${tone},0.22)`);
    ctx.fillStyle = down;
    ctx.fillRect(0, 0, 4, HEIGHT);
    draw(ctx);
  });
}

/** A soft round patch of light or shade. */
function patch(ctx, x, y, rx, ry, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(0.5, `rgba(${color},${alpha * 0.45})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** A blurred rectangle, for the shade that things leave on the wall. */
function shade(ctx, tone, x, y, w, h, blur, alpha) {
  const k = ctx.getTransform().a;
  ctx.save();
  // Drawn far away: only its shadow falls on the wall.
  ctx.shadowColor = `rgba(${tone},${alpha})`;
  ctx.shadowBlur = blur * k;
  ctx.shadowOffsetX = 40 * k;
  ctx.fillRect(x - 40, y, w, h);
  ctx.restore();
}

const painted = (map, look) => new THREE.MeshLambertMaterial({ map, color: new THREE.Color().setScalar(look.bright) });

function backWall(look) {
  // The canvas starts at the top left corner, seen from inside the room: x grows to the left of the world.
  const X = (x) => 2 - x;
  const Y = (y) => HEIGHT - (y - FLOOR);
  const tone = look.shade;
  const texture = wallTexture(look.wall, tone, (ctx) => {
    patch(ctx, X(PANE.x), Y(PANE.y), 1.1, 0.95, look.glow, look.glowAmount);
    // The corner, the desk and everything that hangs on the wall.
    const corner = ctx.createLinearGradient(X(-1.3), 0, X(-0.85), 0);
    corner.addColorStop(0, `rgba(${tone},0.3)`);
    corner.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = corner;
    ctx.fillRect(X(-0.85), 0, 0.45, HEIGHT);
    patch(ctx, X(0), Y(0.0), 1.2, 0.55, tone, 0.3);
    shade(ctx, tone, X(PANE.x) - PANE.w / 2 - 0.05, Y(PANE.y) - PANE.h / 2 - 0.02, PANE.w + 0.1, PANE.h + 0.1, 0.05, 0.35);
    shade(ctx, tone, X(0.72) - 0.155, Y(0.85) - 0.2, 0.31, 0.45, 0.03, 0.4);
    shade(ctx, tone, X(0) - 0.44, Y(1.16), 0.88, 0.12, 0.09, 0.4);
  });
  const shape = new THREE.Shape([[-2, 0], [2, 0], [2, HEIGHT], [-2, HEIGHT]].map(([x, y]) => new THREE.Vector2(x, y)));
  const [x, y, w, h] = [-PANE.x, PANE.y - FLOOR, PANE.w / 2, PANE.h / 2];
  shape.holes.push(new THREE.Path([[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]].map((p) => new THREE.Vector2(...p))));
  const g = new THREE.ShapeGeometry(shape);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 2) / 4, uv.getY(i) / HEIGHT);
  const wall = new THREE.Mesh(g, painted(texture, look));
  wall.position.set(0, FLOOR, BACK);
  wall.rotation.y = Math.PI;
  return wall;
}

function sideWall(look) {
  const tone = look.shade;
  const texture = wallTexture(look.side, tone, (ctx) => {
    patch(ctx, 1.7, 1.0, 1.3, 1.1, look.glow, look.glowAmount * 0.55);
    // The corner with the window wall is at 1.25 m from the middle.
    const corner = ctx.createLinearGradient(0.75, 0, 1.2, 0);
    corner.addColorStop(0, `rgba(${tone},0.32)`);
    corner.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = corner;
    ctx.fillRect(0.75, 0, 0.45, HEIGHT);
  });
  // It ends where the other wall starts, so it does not show through the window.
  const g = new THREE.PlaneGeometry(4, HEIGHT);
  g.attributes.position.setX(0, -BACK).setX(2, -BACK);
  g.attributes.uv.setX(0, 0.5 - BACK / 4).setX(2, 0.5 - BACK / 4);
  const wall = new THREE.Mesh(g, painted(texture, look));
  wall.position.set(-1.3, FLOOR + HEIGHT / 2, 0);
  wall.rotation.y = Math.PI / 2;
  return wall;
}

/** The sky, the city far away and what shines in it. */
function skyTexture(period) {
  const look = LOOKS[period];
  return canvasTexture(1024, 742, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.9);
    look.sky.forEach((c, i) => g.addColorStop(i / (look.sky.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < look.stars * 2; i++) {
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      ctx.fillRect(Math.random() * w, Math.random() * h * 0.7, 2, 2);
    }
    ctx.globalAlpha = 1;
    const [sx, sy, r] = [w * 0.62, h * (period === 'sunset' ? 0.62 : 0.4), period === 'day' ? 46 : 40];
    const halo = ctx.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 6);
    halo.addColorStop(0, period === 'night' ? 'rgba(191,241,255,0.5)' : 'rgba(255,255,255,0.95)');
    halo.addColorStop(0.35, period === 'night' ? 'rgba(191,241,255,0.12)' : 'rgba(255,250,220,0.35)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = look.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    // Clouds: round puffs, lit from above.
    if (period !== 'night') {
      for (const [x, y, s] of [[250, 400, 1.25], [520, 520, 0.8], [830, 470, 0.9], [420, 180, 1]]) {
        for (const [dx, dy, k] of [[-46, 8, 24], [-18, -8, 34], [20, -14, 38], [54, 6, 26], [4, 12, 30]]) {
          const [px, py, pr] = [x + dx * s, y + dy * s, k * s];
          const puff = ctx.createRadialGradient(px - pr * 0.2, py - pr * 0.4, pr * 0.1, px, py, pr);
          puff.addColorStop(0, 'rgba(255,255,255,1)');
          puff.addColorStop(0.7, period === 'day' ? 'rgba(240,251,255,0.95)' : 'rgba(255,226,170,0.9)');
          puff.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = puff;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // The city: glass towers, lighter at the top, with some lit windows.
    const base = new THREE.Color(look.city);
    for (let x = -6; x < w; x += 40) {
      const bh = 70 + Math.random() * 110;
      const bw = 34 + Math.random() * 14;
      const tower = ctx.createLinearGradient(x, 0, x + bw, 0);
      tower.addColorStop(0, css(base.clone().lerp(new THREE.Color('#ffffff'), 0.22)));
      tower.addColorStop(0.5, css(base));
      tower.addColorStop(1, css(base.clone().multiplyScalar(0.8)));
      ctx.fillStyle = tower;
      ctx.beginPath();
      ctx.roundRect(x, h - bh, bw, bh + 20, 7);
      ctx.fill();
      ctx.fillStyle = PALETTE.sunLight;
      for (let row = 0; row < 7; row++) for (let k = 0; k < 3; k++) if (Math.random() < look.lights) ctx.fillRect(x + 7 + k * 9, h - bh + 14 + row * 18, 5, 8);
    }
  });
}

/** An original dragon that flies over green hills, in the style of the desktop of the page. */
function poster() {
  return canvasTexture(512, 720, (ctx, w, h) => {
    const fill = (from, to, y0, y1, draw) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, from);
      g.addColorStop(1, to);
      ctx.fillStyle = g;
      ctx.beginPath();
      draw();
      ctx.fill();
    };
    fill('#ffffff', PALETTE.sky, 0, h, () => ctx.rect(0, 0, w, h));
    ctx.scale(2, 2);
    patch(ctx, 196, 128, 74, 74, '255,250,214', 1);
    fill(PALETTE.sunLight, PALETTE.sun, 104, 152, () => ctx.arc(196, 128, 24, 0, 7));
    fill(PALETTE.leaf, PALETTE.green, 200, 340, () => { ctx.moveTo(0, 262); ctx.bezierCurveTo(70, 200, 150, 214, 256, 268); ctx.lineTo(256, 360); ctx.lineTo(0, 360); });
    fill('#b5f08f', PALETTE.leaf, 250, 360, () => { ctx.moveTo(0, 330); ctx.bezierCurveTo(90, 300, 160, 238, 256, 244); ctx.lineTo(256, 360); ctx.lineTo(0, 360); });
    const wing = (tone) => fill(tone, PALETTE.blue, 86, 160, () => { ctx.moveTo(122, 164); ctx.bezierCurveTo(108, 118, 84, 92, 44, 86); ctx.quadraticCurveTo(66, 108, 56, 130); ctx.quadraticCurveTo(76, 124, 82, 146); ctx.quadraticCurveTo(100, 138, 104, 168); });
    // The far wing is the same one, turned and smaller. Then the horns.
    ctx.save();
    ctx.translate(128, 162);
    ctx.rotate(0.62);
    ctx.scale(0.8, 0.9);
    ctx.translate(-122, -164);
    wing(PALETTE.blue);
    ctx.restore();
    fill(PALETTE.aqua, PALETTE.sky, 92, 122, () => { ctx.moveTo(160, 121); ctx.quadraticCurveTo(152, 104, 136, 101); ctx.quadraticCurveTo(152, 98, 170, 117); });
    // Tail, body, neck and head in one line that swells and closes.
    fill(PALETTE.blue, PALETTE.deep, 120, 214, () => { ctx.moveTo(34, 196); ctx.bezierCurveTo(56, 214, 82, 206, 98, 180); ctx.bezierCurveTo(108, 162, 126, 158, 138, 150); ctx.bezierCurveTo(150, 138, 146, 124, 162, 118); ctx.bezierCurveTo(178, 113, 190, 122, 200, 132); ctx.bezierCurveTo(204, 142, 188, 146, 174, 144); ctx.bezierCurveTo(168, 166, 156, 194, 126, 200); ctx.bezierCurveTo(96, 206, 62, 226, 34, 196); });
    wing(PALETTE.sky);
    fill('#ffffff', '#ffffff', 0, 1, () => ctx.arc(171, 127, 4.4, 0, 7));
    fill(PALETTE.ink, PALETTE.ink, 0, 1, () => ctx.arc(172.5, 127, 2.5, 0, 7));
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(tr('poster')[0], 128, 42);
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(tr('poster')[1], 128, 66);
  });
}

/** Light wooden boards, with the shade of the walls, the desk and the chair. It measures in metres, and the middle is under him. */
function floorTexture(tone) {
  return canvasTexture(1024, 1024, (ctx, w) => {
    ctx.scale(w / 4, w / 4);
    ctx.translate(2, 2);
    const board = 0.16;
    for (let row = 0; row < 25; row++) {
      for (let col = -1; col < 4; col++) {
        const [x, z] = [col * 1.1 - 2 + ((row * 0.37) % 1) * 1.1, row * board - 2];
        ctx.fillStyle = css(new THREE.Color(ROOM.floor).offsetHSL(0, 0, (((row * 7 + col * 5) % 6) - 2.5) * 0.011));
        ctx.fillRect(x, z, 1.1, board);
        ctx.fillStyle = 'rgba(110,80,40,0.28)';
        ctx.fillRect(x, z, 1.1, 0.005);
        ctx.fillRect(x, z, 0.005, board);
      }
    }
    const wall = (x0, z0, x1, z1) => {
      const g = ctx.createLinearGradient(x0, z0, x1, z1);
      g.addColorStop(0, `rgba(${tone},0.4)`);
      g.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(-2, -2, 4, 4);
    };
    wall(0, BACK, 0, BACK - 0.6);
    wall(-1.3, 0, -0.8, 0);
    patch(ctx, 0, 0.6, 1.05, 0.8, tone, 0.45);
    patch(ctx, 0, 0, 0.42, 0.42, tone, 0.6);
  });
}

const box = (w, h, d, x, y, z, soft) => softBox(w, h, d, soft * 1.5, soft).translate(x, y, z);

/** His chair (sculpt/chair.js): what turns with him, and the foot, that stays still. */
function chair({ chairFrame, chairPanel, chairSeat, chairFoot }) {
  const seat = new THREE.Group();
  const frame = solid(chairFrame, KIND.gloss);
  const cushion = solid(chairSeat, KIND.cloth, { sheenColor: PALETTE.sky });
  const panel = solid(chairPanel, KIND.clear, { color: ROOM.plastic.shell, opacity: 0.5, glow: 0.35 });
  panel.renderOrder = 2;
  seat.add(frame, cushion, panel);
  const foot = solid(chairFoot, KIND.gloss);
  frame.userData.line = foot.userData.line = ROOM.chair.line;
  cushion.userData.line = ROOM.chair.seatLine;
  return { seat, foot };
}

/** The window: a white frame sunk in the wall, a sheet of glass and the sky some way behind. */
function windowParts(period) {
  const g = new THREE.Group();
  const { x, y, w, h } = PANE;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.16), new THREE.MeshBasicMaterial({ map: skyTexture(period) }));
  sky.position.set(-1.15, 0.975, BACK + 0.75);
  sky.rotation.y = Math.PI;
  g.add(sky);
  const white = { color: ROOM.frame };
  // The inner sides of the hole.
  const sides = [[w, REVEAL, x, y - h / 2, -Math.PI / 2, 0], [w, REVEAL, x, y + h / 2, Math.PI / 2, 0], [REVEAL, h, x - w / 2, y, 0, Math.PI / 2], [REVEAL, h, x + w / 2, y, 0, -Math.PI / 2]]
    .map(([pw, ph, px, py, rx, ry]) => new THREE.PlaneGeometry(pw, ph).rotateX(rx).rotateY(ry).translate(px, py, BACK + REVEAL / 2));
  const hole = solid(mergeGeometries(sides), KIND.matte, white);
  hole.castShadow = false;
  g.add(hole);
  // Moulding on the wall, sill and bars.
  const bars = [
    [w + 0.1, 0.05, 0.03, x, y + h / 2 + 0.022, BACK - 0.008], [0.05, h + 0.05, 0.03, x - w / 2 - 0.022, y, BACK - 0.008], [0.05, h + 0.05, 0.03, x + w / 2 + 0.022, y, BACK - 0.008],
    [w + 0.16, 0.035, 0.09, x, y - h / 2 - 0.012, BACK - 0.02],
    [0.03, h, 0.03, x, y, BACK + REVEAL * 0.7], [w, 0.03, 0.03, x, y, BACK + REVEAL * 0.7],
    [0.025, h, 0.035, x - w / 2 + 0.012, y, BACK + REVEAL * 0.7], [0.025, h, 0.035, x + w / 2 - 0.012, y, BACK + REVEAL * 0.7],
    [w, 0.025, 0.035, x, y + h / 2 - 0.012, BACK + REVEAL * 0.7], [w, 0.025, 0.035, x, y - h / 2 + 0.012, BACK + REVEAL * 0.7],
  ];
  g.add(solid(mergeGeometries(bars.map((bar) => box(...bar, 0.01))), KIND.gloss, white));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material(KIND.clear, { color: 0xe6f8ff, opacity: 0.05, glow: 0 }));
  glass.position.set(x, y, BACK + REVEAL * 0.7 + 0.012);
  glass.rotation.y = Math.PI;
  glass.renderOrder = 1;
  g.add(glass);
  return { group: g, sky, glass };
}

export function createRoom(period, pieces) {
  const look = LOOKS[period];
  const room = new THREE.Group();

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshLambertMaterial({ map: floorTexture(look.shade) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  room.add(floor, backWall(look), sideWall(look));

  const view = windowParts(period);
  room.add(view.group);
  const drops = Array.from({ length: period === 'night' ? 40 : 0 }, () => ({ x: PANE.x - 0.35 + Math.random() * 0.7, y: 0.6 + Math.random() * 0.5, speed: 0.6 + Math.random() * 0.5 }));
  const rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.002, 0.04).rotateZ(0.15).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xbfd6ff, transparent: true, opacity: 0.55 }), drops.length);
  rain.frustumCulled = false;
  if (drops.length) room.add(rain);
  const place = new THREE.Matrix4();

  // Poster and a shelf with a light strip under it.
  const art = solid(softBox(0.32, 0.45, 0.006, 0.006, 0.002), KIND.matte, { color: 0xffffff });
  art.position.set(0.72, 0.85, BACK - 0.006);
  const print = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.44), new THREE.MeshLambertMaterial({ map: poster() }));
  print.position.set(0.72, 0.85, BACK - 0.0098);
  print.rotation.y = Math.PI;
  room.add(art, print);
  room.add(solid(joined([
    [box(0.9, 0.028, 0.2, 0, 1.18, 1.14, 0.01), ROOM.shelf],
    ...ROOM.books.map((c, i) => [box(0.042, 0.17 + (i % 3) * 0.02, 0.14, -0.3 + i * 0.05, 1.28 + (i % 3) * 0.01, 1.14, 0.006), c]),
  ]), KIND.gloss));
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.008, 0.01), new THREE.MeshBasicMaterial({ color: ROOM.strip, toneMapped: false }));
  led.position.set(0, 1.163, 1.05);
  room.add(led);
  // Its glow on the wall fades out, with no edges.
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.9),
    new THREE.MeshBasicMaterial({ map: glowTexture(), color: ROOM.strip, transparent: true, opacity: look.strip, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.set(0, 1.12, BACK - 0.004);
  glow.rotation.y = Math.PI;
  room.add(glow);

  return {
    room,
    ...chair(pieces),
    /** What a click on the window hits. */
    glass: view.glass,
    /** A lightning flash in the window, from 1 down to 0. */
    lightning(k) {
      view.sky.material.color.setScalar(look.shine + k * 3);
    },
    update(time, delta) {
      drops.forEach((drop, i) => {
        drop.y -= drop.speed * delta;
        if (drop.y < 0.56) drop.y = 1.14;
        rain.setMatrixAt(i, place.makeTranslation(drop.x, drop.y, BACK + REVEAL + 0.05));
      });
      rain.instanceMatrix.needsUpdate = true;
      const hue = (time * 0.05) % 1;
      led.material.color.setHSL(hue, 1, 0.55);
      glow.material.color.setHSL(hue, 1, 0.5);
    },
  };
}

function glowTexture() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.scale(w, h);
    patch(ctx, 0.5, 0.45, 0.5, 0.5, '255,255,255', 1);
  });
}
