import * as THREE from 'three';
import { face, lipsAt, mouthLine, beardAt, beardThick, browAt, hairAt, offEar, step } from '../src/intro/headshape.js';
import { noise } from '../src/intro/sdf.js';
import { COLORS } from '../src/intro/colors.js';

// The colours of his skin, point by point.

const c = new THREE.Color();
export function paintHead(x, y, z) {
  c.copy(COLORS.skin);
  const ax = Math.abs(x);
  // Rosy cheeks, nose and ears, and a slightly darker area around the eyes.
  const cheek = 1 - step(0.4, 1.25, Math.hypot((ax - 0.044) / 0.022, (y + 0.02) / 0.017));
  const nose = 1 - step(0.5, 1.3, Math.hypot(x / 0.016, (y + 0.028) / 0.013, (z - 0.1) / 0.016));
  c.lerp(COLORS.blush, Math.max(cheek * 0.5, nose * 0.45, ax > 0.074 && z < 0.012 ? 0.5 : 0));
  const eye = 1 - step(0.75, 1.5, Math.hypot((ax - 0.032) / 0.021, (y - 0.003) / 0.0145));
  c.lerp(COLORS.shade, eye * 0.35);
  if (z > 0.05) {
    c.lerp(COLORS.lips, step(-0.0008, 0.0012, lipsAt(x, y)));
    c.lerp(COLORS.mouth, 0.85 * (1 - step(0, 0.0013, mouthLine(x, y, z))));
  }
  // Big soft changes of tone, so it does not look like one flat colour.
  c.multiplyScalar(0.97 + noise(x * 45, y * 45, z * 45) * 0.06);
  // Under the hair, the skin gets dark little by little, slower at the back, where it is very short.
  const short = step(0.02, -0.03, z);
  const hair = z < 0.07 || y > 0.05 ? step(-0.012 - short * 0.006, 0.012 + short * 0.014, hairAt(x, y, z)) : 0;
  return { color: c.toArray(), beard: Math.max(beardAt(x, y, z) * beardThick(x, y), browAt(x, y, z), hair && hair * offEar(x, y, z)) };
}

export const HEAD = { sdf: face, min: [-0.1, -0.19, -0.115], max: [0.1, 0.125, 0.12] };
