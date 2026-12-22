// The shiny blue desktop. The same function draws it on the 3D monitor and on
// the page, so when the camera reaches the screen the page that replaces it
// is exactly the same picture.

import { t as tr } from './i18n.js';
import { FONT, PALETTE } from './theme.js';

// The desktop icons. The id is also the route (#/about) and names the label in i18n.js.
export const ICONS = ['about', 'cv', 'projects', 'tech', 'posts', 'recs', 'looking', 'contact'];

const CODE = [
  'C:\\> mvnw spring-boot:run',
  '  :: Spring Boot ::  (v4.2.1)',
  '  Started PortfolioApplication in 1.9 s',
  '  GET /api/v1/resume ........ 200 OK',
  '  GET /api/v1/code/repos .... 200 OK',
  'C:\\> npm run build',
  '  built in 152ms',
  'C:\\> start portfolio.exe',
];
export const CODE_LENGTH = CODE.join('\n').length;

const P = PALETTE;

/** Positions in CSS pixels for a page of this size. */
export function layout(w, h) {
  // One column, or more when the screen is too short for all of them.
  const rows = Math.max(1, Math.floor((h - 54) / 88));
  const icons = ICONS.map((id, i) => ({ id, name: tr(`sec.${id}`), x: 14 + Math.floor(i / rows) * 100, y: 14 + (i % rows) * 88, w: 76, h: 70 }));
  const winW = Math.min(560, w * 0.52);
  const winH = Math.min(300, h * 0.46);
  return {
    icons,
    taskbar: 40,
    window: { x: w * 0.56 - winW / 2, y: h * 0.42 - winH / 2, w: winW, h: winH },
  };
}

export function createDesktopState() {
  return { mode: 'console', typed: 0, windowAt: 0, selected: -1, sceneAt: 0, live: false };
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A glossy shape: the fill, a light top half and a thin white edge. */
function gloss(ctx, x, y, w, h, r, top, bottom) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  rounded(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  const shine = ctx.createLinearGradient(0, y, 0, y + h / 2);
  shine.addColorStop(0, 'rgba(255,255,255,0.75)');
  shine.addColorStop(1, 'rgba(255,255,255,0.1)');
  rounded(ctx, x + 2, y + 2, w - 4, h / 2 - 2, Math.max(0, r - 2));
  ctx.fillStyle = shine;
  ctx.fill();
  rounded(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bubble(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.5, 'rgba(191,241,255,0.35)');
  g.addColorStop(1, 'rgba(95,208,242,0.15)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function wallpaper(ctx, w, h, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, P.blue);
  sky.addColorStop(0.45, P.sky);
  sky.addColorStop(0.7, P.aqua);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // The sun, breathing slowly in the top corner.
  const sx = w * 0.82;
  const sy = h * 0.14;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * (0.45 + Math.sin(time * 0.8) * 0.03));
  glow.addColorStop(0, 'rgba(255,255,255,0.95)');
  glow.addColorStop(0.2, 'rgba(255,243,168,0.55)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  // Soft ribbons of light that wave across the sky.
  for (const [k, alpha] of [[0, 0.35], [1, 0.22]]) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 20) {
      const y = h * (0.3 + k * 0.1) + Math.sin(x / 180 + time * 0.6 + k * 2) * 26;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.lineWidth = 18 - k * 8;
    ctx.stroke();
  }
  // Clouds that drift across.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [speed, y, size, offset] of [[14, 0.13, 1, 0], [9, 0.24, 0.7, 400], [20, 0.08, 0.5, 800]]) {
    const x = ((time * speed + offset) % (w + 300)) - 150;
    for (const [dx, dy, r] of [[0, 0, 26], [30, -12, 32], [62, 0, 24], [30, 8, 28]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * size * 1.6, h * y + dy * size, r * size * 1.6, r * size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Green hills with a shine on top.
  const hill = (cx, cy, rx, ry, top, bottom) => {
    const g = ctx.createLinearGradient(0, cy - ry, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0);
    ctx.lineTo(cx + rx, h);
    ctx.lineTo(cx - rx, h);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, rx * 0.97, ry * 0.95, 0, Math.PI * 1.15, Math.PI * 1.6);
    ctx.stroke();
  };
  hill(w * 0.75, h * 0.74, w * 0.7, h * 0.2, P.leaf, P.green);
  hill(w * 0.2, h * 0.7, w * 0.6, h * 0.16, '#b5f08f', P.leaf);
  // Bubbles rising from the hills.
  for (let i = 0; i < 14; i++) {
    const speed = 18 + (i % 5) * 7;
    const x = ((i * 137) % 100) / 100 * w + Math.sin(time + i) * 12;
    const y = h - ((time * speed + i * 97) % (h + 60)) + 30;
    bubble(ctx, x, y, 5 + (i % 4) * 4);
  }
}

function icon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const page = (mark) => {
    gloss(ctx, s * 0.08, s * 0.04, s * 0.84, s * 0.9, 5, '#ffffff', '#e4f6fd');
    gloss(ctx, s * 0.2, s * 0.2, s * 0.32, s * 0.32, 4, '#ffffff', mark);
    ctx.fillStyle = P.sky;
    ctx.fillRect(s * 0.2, s * 0.62, s * 0.6, s * 0.06);
    ctx.fillRect(s * 0.2, s * 0.74, s * 0.42, s * 0.06);
  };
  if (id === 'about') {
    // A person in a glossy circle.
    gloss(ctx, s * 0.06, s * 0.06, s * 0.88, s * 0.88, s * 0.44, P.aqua, P.blue);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s / 2, s * 0.4, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s / 2, s * 0.82, s * 0.27, s * 0.2, 0, Math.PI, 0);
    ctx.fill();
  } else if (id === 'contact') {
    // A yellow envelope: yellow is for what matters.
    gloss(ctx, 0, s * 0.18, s, s * 0.66, 5, P.sunLight, P.sun);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s * 0.06, s * 0.24);
    ctx.lineTo(s / 2, s * 0.56);
    ctx.lineTo(s * 0.94, s * 0.24);
    ctx.stroke();
  } else if (id === 'projects') {
    gloss(ctx, 0, s * 0.14, s * 0.45, s * 0.3, 4, P.aqua, P.sky);
    gloss(ctx, 0, s * 0.25, s, s * 0.68, 5, P.aqua, P.blue);
  } else if (id === 'tech') {
    const g = ctx.createRadialGradient(s * 0.35, s * 0.3, s * 0.05, s / 2, s / 2, s * 0.45);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, P.leaf);
    g.addColorStop(1, P.green);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'posts') {
    // A speech bubble.
    gloss(ctx, s * 0.04, s * 0.1, s * 0.92, s * 0.62, 10, '#ffffff', P.sky);
    ctx.fillStyle = P.sky;
    ctx.beginPath();
    ctx.moveTo(s * 0.24, s * 0.7);
    ctx.lineTo(s * 0.2, s * 0.92);
    ctx.lineTo(s * 0.44, s * 0.7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    [0.3, 0.5, 0.7].forEach((px) => {
      ctx.beginPath();
      ctx.arc(s * px, s * 0.42, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'looking') {
    // A magnifying glass.
    ctx.lineWidth = s * 0.12;
    ctx.lineCap = 'round';
    ctx.strokeStyle = P.deep;
    ctx.beginPath();
    ctx.moveTo(s * 0.62, s * 0.62);
    ctx.lineTo(s * 0.9, s * 0.9);
    ctx.stroke();
    gloss(ctx, s * 0.06, s * 0.06, s * 0.64, s * 0.64, s * 0.32, '#ffffff', P.sky);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (id === 'recs') {
    // A green star.
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? s * 0.2 : s * 0.47;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      ctx.lineTo(s / 2 + Math.cos(a) * r, s * 0.53 + Math.sin(a) * r);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#d6f9c2');
    g.addColorStop(1, P.green);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else page(P.blue);
  ctx.restore();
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

function taskbar(ctx, w, h, label, time) {
  const t = 40;
  const g = ctx.createLinearGradient(0, h - t, 0, h);
  g.addColorStop(0, 'rgba(10,106,154,0.75)');
  g.addColorStop(0.5, 'rgba(6,58,85,0.85)');
  g.addColorStop(1, 'rgba(6,58,85,0.95)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h - t, w, t);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, h - t, w, 1);
  // Round green start button that glows on and off.
  const cx = 26;
  const cy = h - t / 2;
  ctx.save();
  ctx.shadowColor = P.leaf;
  ctx.shadowBlur = 8 + Math.sin(time * 3) * 7;
  const orb = ctx.createRadialGradient(cx - 5, cy - 6, 2, cx, cy, 17);
  orb.addColorStop(0, '#ffffff');
  orb.addColorStop(0.35, P.leaf);
  orb.addColorStop(1, P.green);
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `600 14px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(tr('desk.start'), 50, cy);
  // Open window button.
  if (label) {
    gloss(ctx, 120, h - t + 6, 180, t - 12, 6, 'rgba(191,241,255,0.55)', 'rgba(13,147,212,0.6)');
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = '#fff';
    ctx.fillText(label, 132, cy);
  }
  // Tray with the clock.
  ctx.fillStyle = Math.floor(time * 1.5) % 2 ? P.leaf : P.green;
  ctx.beginPath();
  ctx.arc(w - 74, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  const now = new Date();
  ctx.fillStyle = '#fff';
  ctx.fillText(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, w - 60, cy);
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

function sparkles(ctx, cx, cy, age) {
  if (age < 0 || age > 0.9) return;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = 30 + age * 220 * (0.6 + (i % 3) * 0.2);
    const size = 7 * (1 - age);
    ctx.fillStyle = ['#ffffff', P.sun, P.aqua][i % 3];
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.rotate(age * 6);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const rr = k % 2 ? size * 0.35 : size;
      ctx.lineTo(Math.cos((k / 8) * Math.PI * 2) * rr, Math.sin((k / 8) * Math.PI * 2) * rr);
    }
    ctx.fill();
    ctx.restore();
  }
}

// What the monitor can show while he works.
const SCREENS = { chat: chatWindow, podcast: podcastWindow, music: musicWindow };

/**
 * Draws the desktop. w and h are in CSS pixels; the canvas may be bigger by "scale"
 * (the screen's pixel density). time is in seconds, from the page clock.
 */
export function drawDesktop(ctx, w, h, scale, time, state) {
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const L = layout(w, h);
  wallpaper(ctx, w, h, time);

  for (const [i, ic] of L.icons.entries()) {
    const s = 38;
    icon(ctx, ic.id, ic.x + (ic.w - s) / 2, ic.y + 4, s);
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const tw = ctx.measureText(ic.name).width + 6;
    if (state.selected === i) {
      rounded(ctx, ic.x + ic.w / 2 - tw / 2, ic.y + 47, tw, 18, 9);
      ctx.fillStyle = 'rgba(13,147,212,0.85)';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(6,58,85,0.7)';
      ctx.fillText(ic.name, ic.x + ic.w / 2 + 1, ic.y + 50);
    }
    ctx.fillStyle = '#fff';
    ctx.fillText(ic.name, ic.x + ic.w / 2, ic.y + 49);
    ctx.textAlign = 'left';
  }

  const win = L.window;
  if (state.mode in SCREENS) {
    const draw = SCREENS[state.mode];
    draw(ctx, win.x - 40, win.y - 30, win.w + 80, win.h + 60, time, time - state.sceneAt);
    taskbar(ctx, w, h, tr(`${state.mode}.title`), time);
  } else if (state.mode === 'console') {
    glossyWindow(ctx, win.x - 40, win.y - 30, win.w + 80, win.h + 60, tr('desk.console'), time);
    rounded(ctx, win.x - 34, win.y + 5, win.w + 68, win.h + 19, 6);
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
      ctx.fillText(part, win.x - 24, win.y + 12 + n * 20);
      if (left <= 0 && Math.floor(time * 2) % 2 === 0) {
        ctx.fillRect(win.x - 24 + ctx.measureText(part).width + 2, win.y + 12 + n * 20 + 12, 9, 3);
      }
    });
    taskbar(ctx, w, h, tr('desk.console'), time);
  } else if (state.live) {
    // The real desktop (ADR-0020): the section window is a page element, so only the taskbar is drawn.
    taskbar(ctx, w, h, '', time);
  } else {
    // The window pops open from the middle with a small bounce.
    const age = time - state.windowAt;
    const t = Math.min(1, age / 0.35);
    const pop = t < 1 ? 1 - Math.pow(1 - t, 3) * Math.cos(t * 5) : 1;
    const ww = win.w * pop;
    const wh = win.h * pop;
    const wx = win.x + (win.w - ww) / 2;
    const wy = win.y + (win.h - wh) / 2;
    if (pop > 0.05) {
      glossyWindow(ctx, wx, wy, ww, wh, pop > 0.7 ? 'Portfolio' : '', time);
      if (t >= 1) {
        rounded(ctx, win.x + 8, win.y + 36, win.w - 16, win.h - 44, 8);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.fillStyle = P.ink;
        ctx.textBaseline = 'alphabetic';
        ctx.font = `600 30px ${FONT}`;
        ctx.fillText('Álvaro Delgado', win.x + 28, win.y + 88);
        ctx.font = `17px ${FONT}`;
        ctx.fillText(tr('desk.role'), win.x + 28, win.y + 120);
        ctx.fillStyle = P.blue;
        const hint = tr('desk.hint');
        ctx.fillText(hint, win.x + 28, win.y + 170);
        if (Math.floor(time * 2) % 2 === 0) ctx.fillText('_', win.x + 30 + ctx.measureText(hint).width, win.y + 170);
      }
    }
    sparkles(ctx, win.x + win.w / 2, win.y + win.h / 2, age);
    taskbar(ctx, w, h, 'Portfolio', time);

    // A notice pops out of the tray a moment later.
    const notice = time - state.windowAt - 1.2;
    if (notice > 0 && notice < 5) {
      const show = Math.min(1, notice * 4, (5 - notice) * 4);
      ctx.globalAlpha = show;
      const bx = w - 290;
      const by = h - 40 - 64 + (1 - show) * 12;
      rounded(ctx, bx, by, 270, 52, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fill();
      ctx.strokeStyle = P.sky;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Yellow is kept for what matters: here, a new commit.
      gloss(ctx, bx + 10, by + 14, 24, 24, 12, P.sunLight, P.sun);
      ctx.fillStyle = P.ink;
      ctx.font = `600 13px ${FONT}`;
      ctx.textBaseline = 'top';
      ctx.fillText(tr('desk.commit'), bx + 44, by + 9);
      ctx.font = `13px ${FONT}`;
      ctx.fillStyle = P.deep;
      ctx.fillText('aldepe.github.io', bx + 44, by + 28);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
