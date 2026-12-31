// The sections of the desktop: their order, their colour and their icon. The id is also the route (#/about)
// and names the label in i18n.js.
import { PALETTE } from '../intro/theme.js';

export const SECTIONS = ['about', 'cv', 'projects', 'tech', 'recs', 'looking', 'contact'];

// Each section has two colours, dark and light. They paint its icon and the top of its window.
export const COLOURS = {
  about: ['#0b7fcf', '#6fdcff'],
  cv: ['#0a5f94', '#37b1e6'],
  projects: ['#1c8a24', '#9be86a'],
  tech: ['#0b8f86', '#7cecd4'],
  recs: ['#e08700', '#ffd94a'],
  looking: ['#0a77b8', '#7ff0e4'],
  contact: ['#eda200', '#ffe774'],
};

const P = PALETTE;

export function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A glossy shape: the fill, a light top half and a thin white edge. */
export function gloss(ctx, x, y, w, h, r, top, bottom) {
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

/** Draws the icon of a section in a square of side s. */
export function drawIcon(ctx, id, x, y, s) {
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

/**
 * The icon as a picture for the page, twice as big as it is seen so it stays sharp. Its shadow is part of the picture:
 * as a style it had to be worked out again each time that the icon moved.
 */
export function iconPicture(id, size) {
  const icon = document.createElement('canvas');
  const canvas = document.createElement('canvas');
  const edge = Math.round(size * 0.12);
  icon.width = icon.height = canvas.width = canvas.height = (size + edge * 2) * 2;
  const draw = icon.getContext('2d');
  draw.scale(2, 2);
  drawIcon(draw, id, edge, edge, size);
  const ctx = canvas.getContext('2d');
  Object.assign(ctx, { shadowColor: 'rgba(3, 40, 64, 0.45)', shadowBlur: size * 0.14, shadowOffsetY: size * 0.08 });
  ctx.drawImage(icon, 0, 0);
  return canvas;
}
