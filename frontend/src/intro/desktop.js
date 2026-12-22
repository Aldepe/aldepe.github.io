// The shiny blue desktop. The same function draws it on the 3D monitor and on
// the page, so when the camera reaches the screen the page that replaces it
// is exactly the same picture.

import { t as tr } from './i18n.js';

export const ICONS = ['Player', 'Skills', 'Quests', 'Repos', 'Activity', 'Posts'];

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

const FONT = 'Tahoma, Verdana, sans-serif';

/** Positions in CSS pixels for a page of this size. */
export function layout(w, h) {
  const icons = ICONS.map((name, i) => ({ name, x: 14, y: 14 + i * 88, w: 76, h: 70 }));
  const winW = Math.min(560, w * 0.52);
  const winH = Math.min(300, h * 0.46);
  return {
    icons,
    taskbar: 36,
    window: { x: w * 0.56 - winW / 2, y: h * 0.42 - winH / 2, w: winW, h: winH },
  };
}

export function createDesktopState() {
  return { mode: 'console', typed: 0, windowAt: 0, selected: -1 };
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wallpaper(ctx, w, h, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2b7bd9');
  sky.addColorStop(0.45, '#7ec0ff');
  sky.addColorStop(0.6, '#c4e8ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Clouds that drift across.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [speed, y, size, offset] of [[14, 0.13, 1, 0], [9, 0.24, 0.7, 400], [20, 0.08, 0.5, 800]]) {
    const x = ((time * speed + offset) % (w + 300)) - 150;
    for (const [dx, dy, r] of [[0, 0, 26], [30, -12, 32], [62, 0, 24], [30, 8, 28]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * size * 1.6, h * y + dy * size, r * size * 1.6, r * size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rolling green hills.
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
  };
  hill(w * 0.75, h * 0.72, w * 0.7, h * 0.2, '#6cc23a', '#2f7d18');
  hill(w * 0.2, h * 0.68, w * 0.6, h * 0.16, '#83d24c', '#3d8f1f');
}

function icon(ctx, name, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(1, s / 24);
  ctx.strokeStyle = '#333';
  if (name === 'Repos') {
    ctx.fillStyle = '#f5c84c';
    ctx.fillRect(0, s * 0.25, s, s * 0.68);
    ctx.fillRect(0, s * 0.14, s * 0.42, s * 0.16);
    ctx.strokeRect(0, s * 0.25, s, s * 0.68);
  } else if (name === 'Skills') {
    ctx.fillStyle = '#9aa7b0';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e9eef2';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = { Player: '#f4f4f4', Quests: '#f2e3b3', Activity: '#ffffff', Posts: '#fffbe0' }[name];
    ctx.fillRect(s * 0.06, s * 0.08, s * 0.88, s * 0.84);
    ctx.strokeRect(s * 0.06, s * 0.08, s * 0.88, s * 0.84);
    const marks = { Player: '#c99a83', Quests: '#d33', Activity: '#3a3', Posts: '#36f' };
    ctx.fillStyle = marks[name];
    ctx.fillRect(s * 0.2, s * 0.24, s * 0.3, s * 0.3);
    ctx.fillStyle = '#666';
    ctx.fillRect(s * 0.2, s * 0.66, s * 0.6, s * 0.08);
  }
  ctx.restore();
}

function glossyWindow(ctx, x, y, w, h, title, time) {
  // Frame and title bar.
  rounded(ctx, x, y, w, h, 8);
  ctx.fillStyle = '#0831d9';
  ctx.fill();
  const bar = ctx.createLinearGradient(0, y, 0, y + 30);
  bar.addColorStop(0, '#3d95ff');
  bar.addColorStop(0.15, '#0058ee');
  bar.addColorStop(0.85, '#0050ee');
  bar.addColorStop(1, '#0a3fd0');
  rounded(ctx, x, y, w, 30, 8);
  ctx.fillStyle = bar;
  ctx.fill();
  // A shine that crosses the title bar every few seconds.
  const sweep = ((time % 3) / 1.5) * (w + 160) - 80;
  if (sweep < w + 80) {
    const shine = ctx.createLinearGradient(x + sweep - 40, 0, x + sweep + 40, 0);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    rounded(ctx, x, y, w, 30, 8);
    ctx.clip();
    ctx.fillStyle = shine;
    ctx.fillRect(x, y, w, 30);
    ctx.restore();
  }
  ctx.font = `bold 13px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0a1e6e';
  ctx.fillText(title, x + 11, y + 16);
  ctx.fillStyle = '#fff';
  ctx.fillText(title, x + 10, y + 15);
  // Close button.
  const close = ctx.createLinearGradient(0, y + 5, 0, y + 26);
  close.addColorStop(0, '#f08a70');
  close.addColorStop(1, '#c8381a');
  rounded(ctx, x + w - 28, y + 5, 21, 21, 3);
  ctx.fillStyle = close;
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w - 22, y + 11); ctx.lineTo(x + w - 13, y + 20);
  ctx.moveTo(x + w - 13, y + 11); ctx.lineTo(x + w - 22, y + 20);
  ctx.stroke();
  ctx.fillStyle = '#ece9d8';
  ctx.fillRect(x + 3, y + 30, w - 6, h - 33);
}

function taskbar(ctx, w, h, label, time) {
  const t = 36;
  const g = ctx.createLinearGradient(0, h - t, 0, h);
  g.addColorStop(0, '#3168d5');
  g.addColorStop(0.1, '#4993e6');
  g.addColorStop(0.4, '#2157d7');
  g.addColorStop(1, '#1941a5');
  ctx.fillStyle = g;
  ctx.fillRect(0, h - t, w, t);
  // Green start button that glows on and off.
  const start = ctx.createLinearGradient(0, h - t, 0, h);
  start.addColorStop(0, '#3c9a3c');
  start.addColorStop(0.25, '#47b347');
  start.addColorStop(1, '#2f8f2f');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h - t);
  ctx.lineTo(92, h - t);
  ctx.quadraticCurveTo(108, h - t, 108, h - t / 2);
  ctx.quadraticCurveTo(108, h, 92, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = start;
  ctx.shadowColor = '#9f9';
  ctx.shadowBlur = 6 + Math.sin(time * 3) * 6;
  ctx.fill();
  ctx.restore();
  ctx.font = `italic bold 17px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#145214';
  ctx.fillText(tr('desk.start'), 21, h - t / 2 + 1);
  ctx.fillStyle = '#fff';
  ctx.fillText(tr('desk.start'), 20, h - t / 2);
  // Open window button.
  rounded(ctx, 118, h - t + 5, 180, t - 10, 3);
  ctx.fillStyle = '#3c81f3';
  ctx.fill();
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.fillText(label, 130, h - t / 2);
  // Tray with the clock.
  ctx.fillStyle = '#0f8eef';
  ctx.fillRect(w - 90, h - t, 90, t);
  ctx.fillStyle = Math.floor(time * 1.5) % 2 ? '#7fff7f' : '#2fbf2f';
  ctx.fillRect(w - 82, h - t / 2 - 4, 8, 8);
  const now = new Date();
  ctx.fillStyle = '#fff';
  ctx.fillText(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, w - 62, h - t / 2);
}

function sparkles(ctx, cx, cy, age) {
  if (age < 0 || age > 0.9) return;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = 30 + age * 220 * (0.6 + (i % 3) * 0.2);
    const size = 7 * (1 - age);
    ctx.fillStyle = ['#ffffff', '#fff27f', '#7fe8ff'][i % 3];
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
    icon(ctx, ic.name, ic.x + (ic.w - s) / 2, ic.y + 4, s);
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const tw = ctx.measureText(ic.name).width + 6;
    if (state.selected === i) {
      ctx.fillStyle = '#316ac5';
      ctx.fillRect(ic.x + ic.w / 2 - tw / 2, ic.y + 48, tw, 16);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText(ic.name, ic.x + ic.w / 2 + 1, ic.y + 50);
    }
    ctx.fillStyle = '#fff';
    ctx.fillText(ic.name, ic.x + ic.w / 2, ic.y + 49);
    ctx.textAlign = 'left';
  }

  const win = L.window;
  if (state.mode === 'console') {
    glossyWindow(ctx, win.x - 40, win.y - 30, win.w + 80, win.h + 60, tr('desk.console'), time);
    ctx.fillStyle = '#000';
    ctx.fillRect(win.x - 34, win.y + 3, win.w + 68, win.h + 21);
    ctx.font = `14px "Courier New", monospace`;
    ctx.textBaseline = 'top';
    let left = state.typed;
    CODE.forEach((line, n) => {
      if (left <= 0) return;
      const part = line.slice(0, left);
      left -= line.length + 1;
      ctx.fillStyle = line.includes('200') ? '#55ff55' : '#c0c0c0';
      ctx.fillText(part, win.x - 24, win.y + 12 + n * 20);
      if (left <= 0 && Math.floor(time * 2) % 2 === 0) {
        ctx.fillRect(win.x - 24 + ctx.measureText(part).width + 2, win.y + 12 + n * 20 + 12, 9, 3);
      }
    });
    taskbar(ctx, w, h, tr('desk.console'), time);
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
        ctx.fillStyle = '#fff';
        ctx.fillRect(win.x + 8, win.y + 36, win.w - 16, win.h - 44);
        ctx.fillStyle = '#000';
        ctx.textBaseline = 'alphabetic';
        ctx.font = `bold 30px ${FONT}`;
        ctx.fillText('Álvaro Delgado', win.x + 28, win.y + 88);
        ctx.font = `17px ${FONT}`;
        ctx.fillText(tr('desk.role'), win.x + 28, win.y + 120);
        ctx.fillStyle = '#0a3fd0';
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
      const by = h - 36 - 64 + (1 - show) * 12;
      rounded(ctx, bx, by, 270, 52, 8);
      ctx.fillStyle = '#ffffe1';
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textBaseline = 'top';
      ctx.fillText(tr('desk.commit'), bx + 12, by + 10);
      ctx.font = `12px ${FONT}`;
      ctx.fillText('aldepe.github.io', bx + 12, by + 28);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
