// What the monitor shows after PRESS START, and then the whole page:
// a glitch, a dive through a tunnel of code, the AldepeOS boot screen,
// and an old monitor switching on to show the desktop.
// Everything depends only on t (seconds), so the monitor in 3D and the page
// draw exactly the same picture and can swap without a cut.

export const GLITCH_END = 0.45;
export const TUNNEL_END = 2.6;
export const BOOT_END = 5.0;
export const POWER_END = 5.9;

const PIXEL = "'Press Start 2P', monospace";
const MONO = "'Courier New', monospace";

const TOKENS = [
  'public class', '@Service', '@RestController', 'record', 'Optional<>', 'stream()', 'SELECT *', '{ }', '</>', '0101',
  'git push', 'λ ->', 'mvn verify', 'Spring Boot', 'Java 21', '@Test', 'interface', 'BPMN', 'Kafka', '200 OK',
  'docker run', 'final', 'var', '=>', '[ ]', ';', 'new', 'return', 'switch', 'JSON',
];
const COLORS = ['#4fffe0', '#7dff6a', '#7f8cff', '#ff4fd8', '#ffe14f', '#ffffff'];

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
  ctx.fillStyle = '#ff00ff';
  ctx.fillRect(0, Math.floor(R[step % 97] * canvas.height), canvas.width, 6 * scale);
  ctx.fillStyle = '#00ffff';
  ctx.fillRect(0, Math.floor(R[(step + 40) % 97] * canvas.height), canvas.width, 4 * scale);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = smooth(clamp01((k - 0.6) / 0.4));
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

/** Flying through code: words come at you faster and faster. */
function tunnel(ctx, w, h, t) {
  const k = (t - GLITCH_END) / (TUNNEL_END - GLITCH_END);
  const travel = k * 1.6 + k * k * 2.4;
  const cx = w / 2;
  const cy = h / 2;
  const size = Math.max(w, h);

  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.7);
  bg.addColorStop(0, '#1b3a8a');
  bg.addColorStop(0.35, '#0b1440');
  bg.addColorStop(1, '#02030a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Rings of the tunnel.
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const z = 1 - ((i / 14 + travel) % 1);
    const r = (size * 0.06) / Math.max(z, 0.02);
    ctx.strokeStyle = `rgba(80, 160, 255, ${0.35 * (1 - z)})`;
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
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const list = PARTICLES.map((p) => ({ p, z: 1 - ((p.depth + travel) % 1) })).sort((a, b) => b.z - a.z);
  for (const { p, z } of list) {
    const zz = Math.max(z, 0.04);
    const r = (p.radius * size * 0.12) / zz;
    const x = cx + Math.cos(p.angle + travel * 0.3) * r;
    const y = cy + Math.sin(p.angle + travel * 0.3) * r;
    const fontSize = Math.min(90, 7 / zz);
    ctx.globalAlpha = clamp01((1 - z) * 3) * clamp01(z * 6);
    ctx.font = `${fontSize}px ${MONO}`;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.fillText(p.text, x, y);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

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

const BOOT_LINES = [
  ['Cargando perfil: Álvaro Delgado', 'OK'],
  ['Montando /experiencia', 'OK'],
  ['Montando /proyectos', 'OK'],
  ['Conectando con GitHub', 'OK'],
  ['Calentando la JVM', 'OK'],
  ['Arrancando el escritorio', '...'],
];

/** The AldepeOS boot screen. */
function boot(ctx, w, h, t) {
  const k = (t - TUNNEL_END) / (BOOT_END - TUNNEL_END);
  const local = t - TUNNEL_END;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2;
  const small = Math.min(w, h) < 600;
  const logoSize = small ? 22 : 40;
  const top = h / 2 - (small ? 130 : 170);

  // Logo, with a rainbow that moves and a small bounce when it appears.
  const pop = smooth(clamp01(local / 0.35));
  ctx.save();
  ctx.translate(cx, top + logoSize);
  ctx.scale(0.6 + pop * 0.4, 0.6 + pop * 0.4);
  ctx.globalAlpha = pop;
  ctx.font = `${logoSize}px ${PIXEL}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lw = ctx.measureText('AldepeOS').width;
  const g = ctx.createLinearGradient(-lw / 2, 0, lw / 2, 0);
  const shift = (local * 0.5) % 1;
  ['#ff4fd8', '#ffe14f', '#4fffe0', '#7f8cff', '#ff4fd8'].forEach((c, i) => g.addColorStop((i / 4 + shift) % 1, c));
  ctx.shadowColor = '#3fa9ff';
  ctx.shadowBlur = 24;
  ctx.fillStyle = g;
  ctx.fillText('AldepeOS', 0, 0);
  ctx.restore();

  ctx.font = `${small ? 9 : 12}px ${PIXEL}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fd4ff';
  ctx.globalAlpha = clamp01((local - 0.3) / 0.3);
  ctx.fillText('v2.0 · edición currículum', cx, top + logoSize * 2 + 14);
  ctx.globalAlpha = 1;

  // Lines that appear one by one.
  const lineH = small ? 18 : 24;
  ctx.font = `${small ? 12 : 16}px ${MONO}`;
  const blockW = small ? Math.min(w - 30, 330) : 460;
  const left = cx - blockW / 2;
  let y = top + logoSize * 2 + 60;
  BOOT_LINES.forEach(([text, status], i) => {
    const at = 0.45 + i * 0.27;
    if (local < at) return;
    const chars = Math.floor((local - at) * 60);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c8c8c8';
    const shown = text.slice(0, chars);
    ctx.fillText(shown, left, y);
    if (chars > text.length + 3) {
      ctx.textAlign = 'right';
      ctx.fillStyle = status === 'OK' ? '#55ff55' : '#ffe14f';
      ctx.fillText(`[ ${status} ]`, left + blockW, y);
    }
    y += lineH;
  });

  // Progress bar made of blocks.
  const barY = y + 18;
  const blocks = 24;
  const filled = Math.floor(blocks * smooth(clamp01((k - 0.1) / 0.85)));
  const bw = blockW / blocks;
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(left - 4, barY - 4, blockW + 8, 22);
  for (let i = 0; i < filled; i++) {
    ctx.fillStyle = `hsl(${190 + i * 5}, 100%, ${55 + (i % 2) * 8}%)`;
    ctx.fillRect(left + i * bw + 1, barY, bw - 2, 14);
  }
  if (Math.floor(local * 3) % 2 === 0) {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(left, barY + 34, 10, 3);
  }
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
  ctx.fillStyle = '#000';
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
    ctx.fillStyle = `rgba(0,0,0,${0.25 * lines})`;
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
