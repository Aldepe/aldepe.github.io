import * as THREE from 'three';
import photoUrl from './assets/photo.webp';

// The photo on the front of the face. It is placed so the eyes, the nose and
// the mouth of the photo land on those of the model, and everything that is
// not skin (wall, hair, eyebrows, glasses, beard) is cut away, so the model's
// own hair, beard and glasses show there and the skin blends into the rest.

const PHOTO = { w: 900, h: 1600 };
// Where the centre of the head falls on the photo, and pixels per metre.
const CENTRE = { x: 468.5, y: 818 };
const SCALE = { x: 3632, y: 3950 };
const EYES = [[345, 800], [592, 805]];

/** Turns head positions (x, y) into photo coordinates: uv = offset + position * scale. */
export const PHOTO_XFORM = new THREE.Vector4(CENTRE.x / PHOTO.w, 1 - CENTRE.y / PHOTO.h, SCALE.x / PHOTO.w, SCALE.y / PHOTO.h);

function isSkin(r, g, b) {
  const lum = (r + g + b) / 3;
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  if (lum < 75 || lum > 245) return false;
  // The wall is bright and grey.
  if (sat < 28 && lum > 150) return false;
  return r > g && g >= b * 0.85 && r - b > 22;
}

export function loadFacePhoto() {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = reject;
    img.onload = () => {
      const W = 450;
      const H = 800;
      const k = W / PHOTO.w;
      const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, W, H);
      const image = ctx.getImageData(0, 0, W, H);
      const px = image.data;

      // Which pixels to keep: skin inside the face, plus the eyes themselves.
      const mask = new Float32Array(W * H);
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let n = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const e = Math.hypot((x - 235) / 140, (y - 440) / 195);
          const face = THREE.MathUtils.clamp((1 - e) / 0.15, 0, 1);
          const eye = EYES.some(([ex, ey]) => Math.hypot((x - ex * k) / 30, (y - ey * k) / 15) < 1);
          const skin = isSkin(px[i], px[i + 1], px[i + 2]);
          mask[y * W + x] = (eye ? 1 : skin ? 1 : 0) * face;
          if (skin && !eye && face > 0.9) {
            sr += px[i];
            sg += px[i + 1];
            sb += px[i + 2];
            n++;
          }
        }
      }
      // Soft edges, so the photo fades into the painted skin.
      const alpha = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const actx = alpha.getContext('2d');
      const aimg = actx.createImageData(W, H);
      for (let p = 0; p < W * H; p++) aimg.data[p * 4 + 3] = mask[p] * 255;
      actx.putImageData(aimg, 0, 0);
      const soft = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const sctx = soft.getContext('2d');
      sctx.filter = 'blur(3px)';
      sctx.drawImage(alpha, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(soft, 0, 0);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      // Average skin colour of the photo, for the parts the photo does not cover.
      const skin = new THREE.Color().setRGB(sr / n / 255, sg / n / 255, sb / n / 255, THREE.SRGBColorSpace);
      resolve({ texture, xform: PHOTO_XFORM, skin });
    };
    img.src = photoUrl;
  });
}
