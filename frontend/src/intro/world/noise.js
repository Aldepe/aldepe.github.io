import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { chance } from './shape.js';

// A small picture of random hills that repeats without a seam. The ground, the leaves and the water read it.
// Working out the same for each pixel took a third of every frame.
// Red is the height, green and blue how much it slopes to each side, and alpha a finer grain.

export const SIZE = 256;

/** Adds random waves that repeat after some cells to a number for each point. */
function addWaves(out, cells, seed, amount) {
  const corners = Float64Array.from({ length: cells * cells }, (_, i) => chance(i, seed));
  // For each row or column: the cells before and after it, and how close it is to the second one.
  const axis = Array.from({ length: SIZE }, (_, n) => {
    const at = (n / SIZE) * cells;
    const cell = Math.floor(at);
    const t = at - cell;
    return [cell, (cell + 1) % cells, t * t * (3 - 2 * t)];
  });
  for (let y = 0; y < SIZE; y++) {
    const [top, bottom, v] = axis[y];
    for (let x = 0; x < SIZE; x++) {
      const [left, right, u] = axis[x];
      const a = corners[top * cells + left] + (corners[top * cells + right] - corners[top * cells + left]) * u;
      const b = corners[bottom * cells + left] + (corners[bottom * cells + right] - corners[bottom * cells + left]) * u;
      out[y * SIZE + x] += (a + (b - a) * v) * amount;
    }
  }
}

/** The numbers of the picture, four for each point. */
export function hills() {
  const height = new Float64Array(SIZE * SIZE);
  const fine = new Float64Array(SIZE * SIZE);
  [8, 16, 32, 64].forEach((cells, k) => addWaves(height, cells, 11 + k, 0.5 ** (k + 1) / 0.9375));
  addWaves(fine, 128, 31, 1);
  const data = new Uint8Array(height.length * 4);
  const last = SIZE - 1;
  const slope = (d) => 128 + Math.max(-127, Math.min(127, d * 1100));
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      // The neighbours, going around the edges.
      const across = height[y * SIZE + ((x - 1) & last)] - height[y * SIZE + ((x + 1) & last)];
      const along = height[((y - 1) & last) * SIZE + x] - height[((y + 1) & last) * SIZE + x];
      data[i * 4] = height[i] * 255;
      data[i * 4 + 1] = slope(across);
      data[i * 4 + 2] = slope(along);
      data[i * 4 + 3] = fine[i] * 255;
    }
  }
  return data;
}

export function createNoise() {
  const texture = new DataTexture(hills(), SIZE, SIZE);
  Object.assign(texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return texture;
}
