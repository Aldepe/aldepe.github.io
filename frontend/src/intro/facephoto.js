import * as THREE from 'three';
import photoUrl from './assets/photo.webp';

// The photo on the front of the face. The eyes, the nose and the mouth of the photo land on those of the
// model. Its light and its shadows are taken out, so only what makes his skin different stays: beard,
// eyebrows, lips and freckles. The glasses and the eyes of the photo go away, because the model has them.

const PHOTO = { w: 900, h: 1600 };
// Where the centre of the head falls on the photo, and pixels per metre.
const CENTRE = { x: 468.5, y: 818 };
const SCALE = { x: 3632, y: 3950 };
const W = 450;
const H = 800;

/** Turns head positions (x, y) into photo coordinates: uv = offset + position * scale. */
const PHOTO_XFORM = new THREE.Vector4(CENTRE.x / PHOTO.w, 1 - CENTRE.y / PHOTO.h, SCALE.x / PHOTO.w, SCALE.y / PHOTO.h);

const step = THREE.MathUtils.smoothstep;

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
    const [fx, fy] = [Math.min(hw - 1.001, Math.max(0, x / 2 - 0.25)), Math.min(hh - 1.001, Math.max(0, y / 2 - 0.25))];
    const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
    const [tx, ty] = [fx - ix, fy - iy];
    const own = Math.min(1, weight[y * w + x]) * (w > 40 ? 0 : 1);
    for (let c = 0; c < 3; c++) {
      const at = (a, b) => low[(b * hw + a) * 3 + c];
      const far = (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
      out[(y * w + x) * 3 + c] = far + (colour[(y * w + x) * 3 + c] - far) * own;
    }
  }
  return out;
}

export function loadFacePhoto() {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = reject;
    img.onload = () => {
      const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, W, H);
      const image = ctx.getImageData(0, 0, W, H);
      const px = image.data;
      const colour = new Float32Array(W * H * 3);
      const skin = new Float32Array(W * H);
      const plain = new Float32Array(W * H);
      const k = W / PHOTO.w;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x;
        const [mx, my] = [(x / k - CENTRE.x) / SCALE.x, (CENTRE.y - y / k) / SCALE.y];
        for (let c = 0; c < 3; c++) colour[p * 3 + c] = (px[p * 4 + c] / 255) ** 2.2;
        plain[p] = plainAt(mx, my);
        const inside = Math.hypot(mx / 0.078, (my + 0.018) / 0.1) < 1;
        skin[p] = inside && plain[p] < 0.7 && isSkin(px[p * 4], px[p * 4 + 1], px[p * 4 + 2]) ? 1 : 0;
      }
      const light = spreadColours(colour, skin, W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x;
        const [mx, my] = [(x / k - CENTRE.x) / SCALE.x, (CENTRE.y - y / k) / SCALE.y];
        // The model has its own hair, so the hair over the forehead goes away too.
        const own = Math.max(plain[p], step(my, 0.034, 0.04));
        for (let c = 0; c < 3; c++) {
          const detail = THREE.MathUtils.clamp(colour[p * 3 + c] / Math.max(0.02, light[p * 3 + c]), 0.02, 1.35);
          px[p * 4 + c] = Math.round(((detail + (1 - detail) * own) / 1.4) ** (1 / 2.2) * 255);
        }
        const edge = Math.hypot(mx / 0.074, (my + 0.03) / 0.098);
        px[p * 4 + 3] = Math.round((1 - step(edge, 0.86, 1)) * 255);
      }
      ctx.putImageData(image, 0, 0);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      resolve({ texture, xform: PHOTO_XFORM });
    };
    img.src = photoUrl;
  });
}
