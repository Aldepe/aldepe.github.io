// What the 3D monitor shows while he works: the icons, the taskbar and one window. It is drawn on a see-through
// picture, that goes in front of the background of the desktop (desktop/wallpaper.js).

import { COLOURS, SECTIONS, drawIcon, gloss, rounded } from '../desktop/icons.js';
import { t as tr } from './i18n.js';
import { FONT, PALETTE } from './theme.js';

const CODE = [
  'C:\\> mvnw spring-boot:run',
  '  :: Spring Boot ::  (v4.2.1)',
  '  Started PortfolioApplication in 1.9 s',
  '  GET /api/v1/resume ........ 200 OK',
  '  GET /api/v1/code/languages  200 OK',
  'C:\\> npm run build',
  '  built in 152ms',
  'C:\\> start portfolio.exe',
];
export const CODE_LENGTH = CODE.join('\n').length;

const P = PALETTE;

/** Where the icons and the window go, in the pixels of a page of this size. They are close to the ones of the page. */
function layout(w, h) {
  const upright = w <= 820;
  const tile = upright ? 78 : Math.min(74, Math.max(50, (h - 64) / 7 - 31));
  const rows = Math.max(1, Math.floor((h - 60) / (tile + 28)));
  const winW = Math.min(560, w * 0.52);
  const winH = Math.min(300, h * 0.46);
  return {
    tile,
    icons: SECTIONS.map((id, i) => ({
      id,
      x: upright ? ((i % 3) + 0.5) * (w / 3) : 66 + Math.floor(i / rows) * 112,
      y: upright ? 26 + Math.floor(i / 3) * (tile + 42) : 12 + (i % rows) * (tile + 28),
    })),
    window: { x: w * 0.56 - winW / 2, y: h * 0.42 - winH / 2, w: winW, h: winH },
  };
}

/** What is on the monitor: the console, a chat, a podcast, music or nothing. */
export const createScreenState = () => ({ mode: 'console', typed: 0, sceneAt: 0 });

/** An icon on its tile, with its name. x is its middle. */
function tileIcon(ctx, id, x, y, size) {
  const [dark, light] = COLOURS[id];
  gloss(ctx, x - size / 2, y, size, size, size * 0.3, light, dark);
  drawIcon(ctx, id, x - size * 0.3, y + size * 0.2, size * 0.6);
  ctx.font = `600 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.strokeStyle = 'rgba(6,58,85,0.75)';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeText(tr(`sec.${id}`), x, y + size + 4);
  ctx.fillStyle = '#fff';
  ctx.fillText(tr(`sec.${id}`), x, y + size + 4);
  ctx.textAlign = 'left';
}

function glossyWindow(ctx, x, y, w, h, title, time) {
  // White glass frame and a title bar that is clear at the top.
  rounded(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const bar = ctx.createLinearGradient(0, y, 0, y + 32);
  bar.addColorStop(0, 'rgba(255,255,255,0.9)');
  bar.addColorStop(1, 'rgba(191,241,255,0.75)');
  rounded(ctx, x + 2, y + 2, w - 4, 30, [10, 10, 0, 0]);
  ctx.fillStyle = bar;
  ctx.fill();
  // A shine that crosses the title bar every few seconds.
  const sweep = ((time % 3) / 1.5) * (w + 160) - 80;
  if (sweep < w + 80) {
    const shine = ctx.createLinearGradient(x + sweep - 40, 0, x + sweep + 40, 0);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0.8)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    rounded(ctx, x, y, w, 32, 12);
    ctx.clip();
    ctx.fillStyle = shine;
    ctx.fillRect(x, y, w, 32);
    ctx.restore();
  }
  ctx.font = `600 14px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = P.ink;
  ctx.fillText(title, x + 14, y + 17);
  // Close button.
  if (w > 60) {
    gloss(ctx, x + w - 44, y + 7, 36, 20, 10, '#ffb0a0', P.coral);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w - 30, y + 13); ctx.lineTo(x + w - 22, y + 21);
    ctx.moveTo(x + w - 22, y + 13); ctx.lineTo(x + w - 30, y + 21);
    ctx.stroke();
  }
}

function taskbar(ctx, w, h, label) {
  const t = 44;
  const y = h - t;
  const g = ctx.createLinearGradient(0, y, 0, h);
  for (const [at, color] of [[0, '#8fd6ec'], [0.07, '#1d8fb8'], [0.49, '#0b5f86'], [0.51, '#06405f'], [1, '#0b6f94']]) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, y, w, t);
  const cy = y + t / 2;
  const orb = ctx.createRadialGradient(21, cy - 5, 2, 25, cy, 15);
  orb.addColorStop(0, '#ffffff');
  orb.addColorStop(0.42, P.leaf);
  orb.addColorStop(1, P.green);
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(25, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `600 15px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(tr('bar.start'), 49, cy);
  gloss(ctx, 120, y + 7, 180, t - 14, 8, 'rgba(191,241,255,0.55)', 'rgba(13,147,212,0.6)');
  ctx.fillStyle = '#fff';
  ctx.fillText(label, 134, cy);
  ctx.textAlign = 'right';
  ctx.fillText(new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }), w - 16, cy);
  ctx.textAlign = 'left';
}

/** A team chat: a colleague and he plan the day, and she ends with a nudge. */
function chatWindow(ctx, x, y, w, h, time, age) {
  const lines = tr('chat.lines');
  const nudgeAt = 1 + lines.length * 1.1;
  // The nudge shakes the whole window for half a second.
  const shaking = age > nudgeAt && age < nudgeAt + 0.5;
  const dx = shaking ? Math.sin(age * 90) * 6 : 0;
  const dy = shaking ? Math.cos(age * 70) * 3 : 0;
  x += dx;
  y += dy;
  glossyWindow(ctx, x, y, w, h, tr('chat.title'), time);
  rounded(ctx, x + 8, y + 38, w - 16, h - 46, 8);
  ctx.fillStyle = '#fff';
  ctx.fill();
  gloss(ctx, x + 18, y + 48, 28, 28, 14, '#ffffff', P.leaf);
  ctx.font = `600 13px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = P.ink;
  ctx.fillText(tr('chat.name'), x + 54, y + 62);
  ctx.font = `13px ${FONT}`;
  let ly = y + 92;
  lines.forEach(([who, text], i) => {
    if (age < 0.6 + i * 1.1) return;
    const mine = who === 1;
    const tw = ctx.measureText(text).width + 22;
    const bx = mine ? x + w - 22 - tw : x + 22;
    rounded(ctx, bx, ly - 12, tw, 24, 12);
    ctx.fillStyle = mine ? P.aqua : '#eef9e6';
    ctx.fill();
    ctx.strokeStyle = mine ? P.sky : P.leaf;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = P.ink;
    ctx.fillText(text, bx + 11, ly);
    ly += 28;
  });
  ctx.font = `12px ${FONT}`;
  if (age > nudgeAt) {
    ctx.fillStyle = P.coral;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(tr('chat.nudge'), x + 22, y + h - 24);
  } else if (Math.floor(age * 2) % 2 === 0) {
    ctx.fillStyle = P.deep;
    ctx.fillText(tr('chat.typing'), x + 22, y + h - 24);
  }
}

/** A music player with a moving equalizer and a spinning disc. */
function musicWindow(ctx, x, y, w, h, time, age) {
  glossyWindow(ctx, x, y, w, h, tr('music.title'), time);
  const body = ctx.createLinearGradient(0, y + 38, 0, y + h);
  body.addColorStop(0, P.ink);
  body.addColorStop(1, P.deep);
  rounded(ctx, x + 8, y + 38, w - 16, h - 46, 8);
  ctx.fillStyle = body;
  ctx.fill();
  // The disc.
  const cx = x + 64;
  const cy = y + 100;
  const disc = ctx.createRadialGradient(cx - 10, cy - 12, 4, cx, cy, 40);
  disc.addColorStop(0, '#ffffff');
  disc.addColorStop(0.3, P.aqua);
  disc.addColorStop(1, P.blue);
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, 1.2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = P.ink;
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  // Title and artist.
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText(tr('music.track'), x + 118, y + 86);
  ctx.fillStyle = P.aqua;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(tr('music.artist'), x + 118, y + 110);
  // Equalizer bars that bounce to the beat.
  const bars = 22;
  const bw = (w - 52) / bars;
  const base = y + h - 46;
  for (let i = 0; i < bars; i++) {
    const beat = Math.abs(Math.sin(time * (3 + (i % 5)) + i * 0.7)) * (0.5 + 0.5 * Math.abs(Math.sin(time * 1.7 + i)));
    const bh = 8 + beat * (h - 210);
    const g = ctx.createLinearGradient(0, base - bh, 0, base);
    g.addColorStop(0, i % 6 === 0 ? P.sun : P.aqua);
    g.addColorStop(1, P.leaf);
    ctx.fillStyle = g;
    rounded(ctx, x + 26 + i * bw, base - bh, bw - 3, bh, 3);
    ctx.fill();
  }
  // Progress bar.
  const p = (age / 30) % 1;
  rounded(ctx, x + 26, base + 14, w - 52, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fill();
  rounded(ctx, x + 26, base + 14, (w - 52) * p, 8, 4);
  ctx.fillStyle = P.leaf;
  ctx.fill();
}

/** A training podcast on video: two people talking, captions and a voice wave. */
function podcastWindow(ctx, x, y, w, h, time, age) {
  glossyWindow(ctx, x, y, w, h, tr('podcast.title'), time);
  const vx = x + 8;
  const vy = y + 38;
  const vw = w - 16;
  const vh = h - 100;
  // The studio: a soft blue wall with a glowing circle behind them.
  const wall = ctx.createLinearGradient(0, vy, 0, vy + vh);
  wall.addColorStop(0, P.deep);
  wall.addColorStop(1, P.ink);
  rounded(ctx, vx, vy, vw, vh, 8);
  ctx.fillStyle = wall;
  ctx.fill();
  ctx.save();
  rounded(ctx, vx, vy, vw, vh, 8);
  ctx.clip();
  const glow = ctx.createRadialGradient(vx + vw / 2, vy + vh * 0.45, 4, vx + vw / 2, vy + vh * 0.45, vh * 0.6);
  glow.addColorStop(0, 'rgba(95,208,242,0.6)');
  glow.addColorStop(1, 'rgba(95,208,242,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(vx, vy, vw, vh);
  // Two people at a table, nodding while they talk, each with a microphone.
  const speaker = Math.floor(age / 2.5) % 2;
  [0.3, 0.7].forEach((px, i) => {
    const cx = vx + vw * px;
    const nod = i === speaker ? Math.sin(age * 9) * 2 : 0;
    const base = vy + vh * 0.82;
    ctx.fillStyle = i === 0 ? P.sky : P.leaf;
    ctx.beginPath();
    ctx.ellipse(cx, base, vw * 0.11, vh * 0.2, 0, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, base - vh * 0.3 + nod, vh * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dbe5ec';
    ctx.fillRect(cx + (i === 0 ? 18 : -22), base - vh * 0.22, 4, vh * 0.18);
    ctx.beginPath();
    ctx.arc(cx + (i === 0 ? 20 : -20), base - vh * 0.23, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(vx, vy + vh * 0.82, vw, vh * 0.18);
  // Captions, one sentence at a time.
  const captions = tr('podcast.captions');
  const caption = captions[Math.floor(age / 2.5) % captions.length];
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cw = ctx.measureText(caption).width + 20;
  rounded(ctx, vx + vw / 2 - cw / 2, vy + vh * 0.62, cw, 24, 6);
  ctx.fillStyle = 'rgba(6,58,85,0.8)';
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(caption, vx + vw / 2, vy + vh * 0.62 + 12);
  ctx.textAlign = 'left';
  ctx.restore();
  // Title, episode, the voice wave and the progress bar.
  ctx.fillStyle = P.ink;
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText(tr('podcast.show'), vx + 4, vy + vh + 16);
  ctx.fillStyle = P.deep;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(tr('podcast.episode'), vx + 4, vy + vh + 34);
  for (let i = 0; i < 18; i++) {
    const a = Math.abs(Math.sin(time * 6 + i * 0.9)) * Math.abs(Math.sin(time * 2.3 + i));
    const bh = 3 + a * 16;
    ctx.fillStyle = P.sky;
    rounded(ctx, x + w - 110 + i * 5, vy + vh + 24 - bh / 2, 3, bh, 1.5);
    ctx.fill();
  }
  rounded(ctx, vx + 4, vy + vh + 48, vw - 8, 6, 3);
  ctx.fillStyle = '#e4f6fd';
  ctx.fill();
  rounded(ctx, vx + 4, vy + vh + 48, (vw - 8) * (0.35 + ((age / 60) % 0.6)), 6, 3);
  ctx.fillStyle = P.blue;
  ctx.fill();
}

// What the monitor can show while he works.
const SCREENS = { chat: chatWindow, podcast: podcastWindow, music: musicWindow };

/** Draws it on a canvas that has "scale" pixels for each one of a page of w by h. time is in seconds. */
export function drawScreen(ctx, w, h, scale, time, state) {
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const { icons, tile, window: win } = layout(w, h);
  for (const { id, x, y } of icons) tileIcon(ctx, id, x, y, tile);
  const [x, y, wide, high] = [win.x - 40, win.y - 30, win.w + 80, win.h + 60];
  if (state.mode === 'console') {
    glossyWindow(ctx, x, y, wide, high, tr('desk.console'), time);
    rounded(ctx, x + 6, y + 35, wide - 12, high - 41, 6);
    ctx.fillStyle = P.ink;
    ctx.fill();
    ctx.font = `14px ${FONT}`;
    ctx.textBaseline = 'top';
    let left = state.typed;
    CODE.forEach((line, n) => {
      if (left <= 0) return;
      const part = line.slice(0, left);
      left -= line.length + 1;
      ctx.fillStyle = line.includes('200') ? P.leaf : P.aqua;
      ctx.fillText(part, x + 16, y + 42 + n * 20);
      if (left <= 0 && Math.floor(time * 2) % 2 === 0) ctx.fillRect(x + 18 + ctx.measureText(part).width, y + 54 + n * 20, 9, 3);
    });
  } else SCREENS[state.mode](ctx, x, y, wide, high, time, time - state.sceneAt);
  taskbar(ctx, w, h, tr(state.mode === 'console' ? 'desk.console' : `${state.mode}.title`));
  ctx.restore();
}
