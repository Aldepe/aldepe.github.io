import { expect, test } from 'vitest';
import { ON_FACE } from '../../src/intro/faceplace.js';

test('the piece of the photo that is kept has the whole face', () => {
  for (let a = 0; a < Math.PI * 2; a += 0.1) {
    // The edge of the face, in metres from the middle of the head (scripts/bake-face.js).
    const edge = [0.074 * Math.cos(a), -0.03 + 0.098 * Math.sin(a)];
    for (const k of [0, 1]) {
      const place = ON_FACE.offset[k] + edge[k] * ON_FACE.scale[k];
      expect(place).toBeGreaterThan(0);
      expect(place).toBeLessThan(1);
    }
  }
});
