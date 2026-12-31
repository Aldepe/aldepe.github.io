// Gets my photo ready once, so visitors do not wait for it. Writes src/intro/assets/face.webp, what goes on
// the front of the face, and avatar.webp, the small round one of the Start menu.
// Only needed after changing this file or the photo: npm run bake:face. BROWSER_CHANNEL=msedge uses Edge.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { CENTRE, FACE, PHOTO, SCALE } from '../src/intro/faceplace.js';

const at = (file) => new URL(file, import.meta.url);

/**
 * Takes the light and the shadows out of the photo, so only what makes his skin different stays: beard, eyebrows,
 * lips and freckles. The glasses and the eyes of the photo go away, because the model has them. Runs in the browser.
 */
async function bake({ source, PHOTO, CENTRE, SCALE, FACE }) {
  const W = PHOTO.w / 2;
  const H = PHOTO.h / 2;
  const clamp = (v, from, to) => Math.min(to, Math.max(from, v));
  const step = (v, from, to) => {
    const t = clamp((v - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function isSkin(r, g, b) {
    const lum = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (lum < 85 || lum > 245) return false;
    // The wall is bright and grey.
    if (sat < 28 && lum > 150) return false;
    return r > g && g >= b * 0.85 && r - b > 26;
  }

  /** From 0 to 1, how much a point (in metres from the middle of the head) has to be plain skin. */
  function plainAt(x, y) {
    const ax = Math.abs(x);
    // The glasses, with some room around them.
    const inner = 0.0095 + Math.max(0, -y) * 0.5;
    const outside = Math.max(ax - 0.084, inner - 0.006 - ax, y - 0.0195, -0.034 - y);
    const inside = Math.min(0.0675 - ax, ax - inner - 0.0065, 0.0105 - y, y + 0.0235);
    const frame = Math.min(1 - step(outside, -0.001, 0.0015), 1 - step(inside, 0, 0.0025));
    const bridge = step(0.014 - ax, 0, 0.002) * step(0.0195 - y, 0, 0.002) * step(y + 0.0015, 0, 0.002);
    const eye = 1 - step(Math.hypot((ax - 0.033) / 0.023, (y - 0.004) / 0.0125), 0.8, 1.15);
    // Behind the lenses and beside the nose the photo has reflections and shadows of the glasses.
    const lens = 0.94 * step(inside, -0.001, 0.0005);
    const pads = 0.8 * (1 - step(Math.hypot((ax - 0.0135) / 0.0085, (y + 0.012) / 0.022), 0.6, 1.2));
    return Math.max(frame, bridge, eye, lens, pads);
  }

  /** Spreads the colours of the points that count over the ones that do not, more blurred the further they are. */
  function spreadColours(colour, weight, w, h) {
    if (w < 4 || h < 4) return colour;
    const [hw, hh] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    const c2 = new Float32Array(hw * hh * 3);
    const w2 = new Float32Array(hw * hh);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const from = y * w + x;
      const to = (y >> 1) * hw + (x >> 1);
      w2[to] += weight[from] / 4;
      for (let c = 0; c < 3; c++) c2[to * 3 + c] += (colour[from * 3 + c] * weight[from]) / 4;
    }
    for (let i = 0; i < hw * hh; i++) if (w2[i] > 0) for (let c = 0; c < 3; c++) c2[i * 3 + c] /= w2[i];
    const low = spreadColours(c2, w2, hw, hh);
    const out = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [fx, fy] = [clamp(x / 2 - 0.25, 0, hw - 1.001), clamp(y / 2 - 0.25, 0, hh - 1.001)];
      const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
      const [tx, ty] = [fx - ix, fy - iy];
      const own = Math.min(1, weight[y * w + x]) * (w > 40 ? 0 : 1);
      for (let c = 0; c < 3; c++) {
        const near = (a, b) => low[(b * hw + a) * 3 + c];
        const far = (near(ix, iy) * (1 - tx) + near(ix + 1, iy) * tx) * (1 - ty) + (near(ix, iy + 1) * (1 - tx) + near(ix + 1, iy + 1) * tx) * ty;
        out[(y * w + x) * 3 + c] = far + (colour[(y * w + x) * 3 + c] - far) * own;
      }
    }
    return out;
  }

  const photo = new Image();
  photo.src = source;
  await photo.decode();
  const draw = (w, h, ...what) => {
    const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(...what);
    return ctx;
  };
  const save = async (ctx, quality) => {
    const blob = await new Promise((done) => ctx.canvas.toBlob(done, 'image/webp', quality));
    return [...new Uint8Array(await blob.arrayBuffer())];
  };

  const ctx = draw(W, H, photo, 0, 0, W, H);
  const image = ctx.getImageData(0, 0, W, H);
  const px = image.data;
  const colour = new Float32Array(W * H * 3);
  const skin = new Float32Array(W * H);
  const plain = new Float32Array(W * H);
  const place = (x, y) => [(x * 2 - CENTRE.x) / SCALE.x, (CENTRE.y - y * 2) / SCALE.y];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    const [mx, my] = place(x, y);
    for (let c = 0; c < 3; c++) colour[p * 3 + c] = (px[p * 4 + c] / 255) ** 2.2;
    plain[p] = plainAt(mx, my);
    const inside = Math.hypot(mx / 0.078, (my + 0.018) / 0.1) < 1;
    skin[p] = inside && plain[p] < 0.7 && isSkin(px[p * 4], px[p * 4 + 1], px[p * 4 + 2]) ? 1 : 0;
  }
  const light = spreadColours(colour, skin, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    const [mx, my] = place(x, y);
    // The model has its own hair, so the hair over the forehead goes away too.
    const own = Math.max(plain[p], step(my, 0.034, 0.04));
    for (let c = 0; c < 3; c++) {
      const detail = clamp(colour[p * 3 + c] / Math.max(0.02, light[p * 3 + c]), 0.02, 1.35);
      px[p * 4 + c] = Math.round(((detail + (1 - detail) * own) / 1.4) ** (1 / 2.2) * 255);
    }
    const edge = Math.hypot(mx / 0.074, (my + 0.03) / 0.098);
    px[p * 4 + 3] = Math.round((1 - step(edge, 0.86, 1)) * 255);
  }
  ctx.putImageData(image, 0, 0);
  const { x, y, w, h } = FACE;
  return {
    face: await save(draw(w, h, ctx.canvas, x, y, w, h, 0, 0, w, h), 0.94),
    avatar: await save(draw(120, 120, photo, 0, (PHOTO.h - PHOTO.w) / 2, PHOTO.w, PHOTO.w, 0, 0, 120, 120), 0.86),
  };
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const page = await browser.newPage();
const source = `data:image/webp;base64,${readFileSync(at('photo.webp')).toString('base64')}`;
for (const [name, data] of Object.entries(await page.evaluate(bake, { source, PHOTO, CENTRE, SCALE, FACE }))) {
  writeFileSync(at(`../src/intro/assets/${name}.webp`), Buffer.from(data));
  console.log(`${name}.webp ${Math.round(data.length / 1000)} kB`);
}
await browser.close();
