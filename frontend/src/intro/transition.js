// What the monitor shows after PRESS START, and then the whole page:
// a glitch, a dive through a tunnel of code, the AldepeOS boot screen,
// and an old monitor switching on to show the desktop.
// Everything depends only on t (seconds), so the monitor in 3D and the page
// draw exactly the same picture and can swap without a cut.

import { t as tr } from './i18n.js';
import { FONT, PALETTE as P } from './theme.js';

export const GLITCH_END = 0.45;
export const TUNNEL_END = 2.6;
export const BOOT_END = 5.0;
export const POWER_END = 5.9;


const TOKENS = [
  'public class', '@Service', '@RestController', 'record', 'Optional<>', 'stream()', 'SELECT *', '{ }', '</>', '0101',
  'git push', 'λ ->', 'mvn verify', 'Spring Boot', 'Java 21', '@Test', 'interface', 'BPMN', 'Kafka', '200 OK',
  'docker run', 'final', 'var', '=>', '[ ]', ';', 'new', 'return', 'switch', 'JSON',
];
const COLORS = [P.aqua, P.sky, P.leaf, P.sun, '#ffffff'];

// Fixed random numbers, so every frame is the same for a given t.
function seeded(n) {
  let s = 12345;
  const out = [];
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    out.push(s / 2147483647);
  }
  return out;
}
const R = seeded(2000);
const PARTICLES = Array.from({ length: 170 }, (_, i) => ({
  angle: R[i * 5] * Math.PI * 2,
  radius: 0.35 + R[i * 5 + 1] * 0.9,
  depth: R[i * 5 + 2],
  text: TOKENS[Math.floor(R[i * 5 + 3] * TOKENS.length)],
  color: COLORS[Math.floor(R[i * 5 + 4] * COLORS.length)],
}));

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);

/** Bands of the picture shifted sideways and split into colours. */
function glitch(ctx, w, h, scale, t, drawBelow) {
  drawBelow(ctx);
  const k = t / GLITCH_END;
  // The words of the tunnel get ready little by little.
  PARTICLES.slice(0, Math.ceil(k * PARTICLES.length)).forEach(pictureOf);
  const canvas = ctx.canvas;
  const step = Math.floor(t * 30);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 9; i++) {
    const r = R[(step * 9 + i) % R.length];
    const r2 = R[(step * 9 + i + 300) % R.length];
    const y = Math.floor(r * canvas.height);
    const bh = Math.floor((0.02 + r2 * 0.08) * canvas.height);
    const dx = (r2 - 0.5) * canvas.width * 0.15 * (0.3 + k);
    ctx.drawImage(canvas, 0, y, canvas.width, bh, dx, y, canvas.width, bh);
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.35 * k;
  ctx.fillStyle = P.sky;
  ctx.fillRect(0, Math.floor(R[step % 97] * canvas.height), canvas.width, 6 * scale);
  ctx.fillStyle = P.leaf;
  ctx.fillRect(0, Math.floor(R[(step + 40) % 97] * canvas.height), canvas.width, 4 * scale);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = smooth(clamp01((k - 0.6) / 0.4));
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

// Each word is drawn once with its glow, and then only moved and scaled. A glow on every word of every
// frame was too slow.
const WORD_SIZE = 48;
const wordPictures = new Map();
function pictureOf({ text, color }) {
  const key = color + text;
  if (!wordPictures.has(key)) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const font = `${WORD_SIZE}px ${FONT}`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + WORD_SIZE;
    canvas.height = WORD_SIZE * 2;
    Object.assign(ctx, { font, textAlign: 'center', textBaseline: 'middle', fillStyle: color, shadowColor: color, shadowBlur: 18 });
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    wordPictures.set(key, canvas);
  }
  return wordPictures.get(key);
}

/** Flying through code: words come at you faster and faster. */
function tunnel(ctx, w, h, t) {
  const k = (t - GLITCH_END) / (TUNNEL_END - GLITCH_END);
  const travel = k * 1.6 + k * k * 2.4;
  const cx = w / 2;
  const cy = h / 2;
  const size = Math.max(w, h);

  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.7);
  bg.addColorStop(0, P.blue);
  bg.addColorStop(0.35, P.deep);
  bg.addColorStop(1, P.ink);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Rings of the tunnel.
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const z = 1 - ((i / 14 + travel) % 1);
    const r = (size * 0.06) / Math.max(z, 0.02);
    ctx.strokeStyle = `rgba(191, 241, 255, ${0.4 * (1 - z)})`;
    ctx.beginPath();
    for (let s = 0; s <= 8; s++) {
      const a = (s / 8) * Math.PI * 2 + travel * 0.6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Speed lines.
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.12 + k * 0.3})`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    const a = R[1000 + i] * Math.PI * 2;
    const z = 1 - ((R[1100 + i] + travel * 1.5) % 1);
    const r1 = (size * 0.05) / Math.max(z, 0.03);
    const r2 = r1 * (1.15 + k * 0.6);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Words of code.
  const list = PARTICLES.map((p) => ({ p, z: 1 - ((p.depth + travel) % 1) })).sort((a, b) => b.z - a.z);
  for (const { p, z } of list) {
    const zz = Math.max(z, 0.04);
    const r = (p.radius * size * 0.12) / zz;
    const x = cx + Math.cos(p.angle + travel * 0.3) * r;
    const y = cy + Math.sin(p.angle + travel * 0.3) * r;
    const picture = pictureOf(p);
    const zoom = Math.min(90, 7 / zz) / WORD_SIZE;
    const [pw, ph] = [picture.width * zoom, picture.height * zoom];
    if (Math.abs(x - cx) > (w + pw) / 2 || Math.abs(y - cy) > (h + ph) / 2) continue;
    ctx.globalAlpha = clamp01((1 - z) * 3) * clamp01(z * 6);
    ctx.drawImage(picture, x - pw / 2, y - ph / 2, pw, ph);
  }
  ctx.globalAlpha = 1;

  // The way out: a white light that grows until it fills the screen.
  const out = clamp01((k - 0.75) / 0.25);
  if (out > 0) {
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * (0.05 + out * out * 1.2));
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.6, `rgba(220,240,255,${out})`);
    glow.addColorStop(1, 'rgba(220,240,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }
}

const BOOT_LINES = tr('boot.lines').map((text, i, all) => [text, i === all.length - 1 ? '...' : 'OK']);

/** The AldepeOS boot screen: the same sky as the loading screen, a glossy logo and a bar. */
function boot(ctx, w, h, t) {
  const k = (t - TUNNEL_END) / (BOOT_END - TUNNEL_END);
  const local = t - TUNNEL_END;
  const cx = w / 2;
  const sky = ctx.createRadialGradient(w * 0.7, h * 0.2, 0, w * 0.7, h * 0.2, Math.max(w, h));
  sky.addColorStop(0, '#ffffff');
  sky.addColorStop(0.25, P.aqua);
  sky.addColorStop(0.6, P.sky);
  sky.addColorStop(1, P.blue);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Bubbles rising behind everything.
  for (let i = 0; i < 18; i++) {
    const x = R[1500 + i] * w;
    const y = h - ((local * (30 + R[1600 + i] * 50) + R[1700 + i] * h) % (h + 40));
    const r = 4 + R[1800 + i] * 12;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const small = Math.min(w, h) < 600;
  const logoSize = small ? 30 : 52;
  const top = h / 2 - (small ? 130 : 170);

  // Logo, with a shine that crosses it and a small bounce when it appears.
  const pop = smooth(clamp01(local / 0.35));
  ctx.save();
  ctx.translate(cx, top + logoSize);
  ctx.scale(0.6 + pop * 0.4, 0.6 + pop * 0.4);
  ctx.globalAlpha = pop;
  ctx.font = `600 ${logoSize}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lw = ctx.measureText('AldepeOS').width;
  const g = ctx.createLinearGradient(-lw / 2, 0, lw / 2, 0);
  const shift = clamp01(((local * 0.6) % 1.4) - 0.2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(Math.max(0, shift - 0.1), '#ffffff');
  g.addColorStop(shift, P.sunLight);
  g.addColorStop(Math.min(1, shift + 0.1), '#ffffff');
  g.addColorStop(1, '#ffffff');
  ctx.shadowColor = P.deep;
  ctx.shadowBlur = 14;
  ctx.fillStyle = g;
  ctx.fillText('AldepeOS', 0, 0);
  ctx.restore();

  ctx.font = `${small ? 13 : 16}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = P.ink;
  ctx.globalAlpha = clamp01((local - 0.3) / 0.3);
  ctx.fillText(tr('boot.edition'), cx, top + logoSize * 2 + 10);
  ctx.globalAlpha = 1;

  // Lines that appear one by one, each with a green tick when it is done.
  const lineH = small ? 22 : 28;
  ctx.font = `${small ? 13 : 16}px ${FONT}`;
  ctx.textBaseline = 'middle';
  const blockW = small ? Math.min(w - 30, 330) : 460;
  const left = cx - blockW / 2;
  let y = top + logoSize * 2 + 56;
  BOOT_LINES.forEach(([text, status], i) => {
    const at = 0.45 + i * 0.27;
    if (local < at) return;
    const chars = Math.floor((local - at) * 60);
    ctx.textAlign = 'left';
    ctx.fillStyle = P.ink;
    ctx.fillText(text.slice(0, chars), left, y);
    if (chars > text.length + 3) {
      const done = status === 'OK';
      ctx.fillStyle = done ? P.green : P.sun;
      ctx.beginPath();
      ctx.roundRect(left + blockW - 44, y - 10, 44, 20, 10);
      ctx.fill();
      ctx.fillStyle = done ? '#fff' : P.ink;
      ctx.textAlign = 'center';
      ctx.font = `600 ${small ? 11 : 12}px ${FONT}`;
      ctx.fillText(status, left + blockW - 22, y + 1);
      ctx.font = `${small ? 13 : 16}px ${FONT}`;
    }
    y += lineH;
  });

  // A glossy bar that fills with green, with a shine running along it.
  const barY = y + 14;
  const fill = smooth(clamp01((k - 0.1) / 0.85));
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(left, barY, blockW, 16, 8);
  ctx.fill();
  ctx.stroke();
  if (fill > 0.02) {
    const bar = ctx.createLinearGradient(0, barY, 0, barY + 16);
    bar.addColorStop(0, '#d6f9c2');
    bar.addColorStop(0.5, P.leaf);
    bar.addColorStop(0.51, P.green);
    bar.addColorStop(1, P.leaf);
    ctx.fillStyle = bar;
    ctx.beginPath();
    ctx.roundRect(left + 2, barY + 2, (blockW - 4) * fill, 12, 6);
    ctx.fill();
    const sx = left + ((local * 260) % (blockW + 60)) - 30;
    const shine = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0.7)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left + 2, barY + 2, (blockW - 4) * fill, 12, 6);
    ctx.clip();
    ctx.fillStyle = shine;
    ctx.fillRect(left, barY, blockW, 16);
    ctx.restore();
  }
  ctx.textBaseline = 'alphabetic';
}

/** An old monitor switching on: a dot, a line, and the picture opening up. */
function powerOn(ctx, w, h, scale, t, drawAfter) {
  const k = clamp01((t - BOOT_END) / (POWER_END - BOOT_END));
  const line = smooth(clamp01(k / 0.25));
  const open = smooth(clamp01((k - 0.2) / 0.55));
  const bandH = Math.max(2, h * open);
  const bandW = w * line;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.rect((w - bandW) / 2, (h - bandH) / 2, bandW, bandH);
  ctx.clip();
  drawAfter(ctx);
  ctx.restore();
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  // Bright flash that fades, and scan lines that disappear.
  ctx.fillStyle = `rgba(255,255,255,${(1 - open) * 0.95})`;
  ctx.fillRect((w - bandW) / 2, (h - bandH) / 2, bandW, bandH);
  const lines = 1 - smooth(clamp01((k - 0.6) / 0.4));
  if (lines > 0) {
    ctx.fillStyle = `rgba(6,58,85,${0.25 * lines})`;
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    ctx.fillStyle = `rgba(120,200,255,${0.08 * lines * (Math.sin(t * 60) * 0.5 + 0.5)})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/**
 * Draws the moment t of the whole sequence. drawBefore and drawAfter paint the
 * desktop as it is before (console) and after (with the portfolio window).
 */
export function drawSequence(ctx, w, h, scale, t, drawBefore, drawAfter) {
  if (t < GLITCH_END) {
    glitch(ctx, w, h, scale, t, drawBefore);
    return;
  }
  if (t >= BOOT_END) {
    powerOn(ctx, w, h, scale, t, drawAfter);
    return;
  }
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (t < TUNNEL_END) tunnel(ctx, w, h, t);
  else {
    wordPictures.clear();
    boot(ctx, w, h, t);
    // The white light from the tunnel fades into the boot screen.
    const fade = 1 - clamp01((t - TUNNEL_END) / 0.3);
    if (fade > 0) {
      ctx.fillStyle = `rgba(230,244,255,${fade})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
  ctx.restore();
}
