import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { chance } from './shape.js';

// A small picture of random hills that repeats without a seam. The ground, the leaves and the water read it.
// Working out the same for each pixel took a third of every frame.
// Red is the height, green and blue how much it slopes to each side, and alpha a finer grain.

export const SIZE = 256;

const wrap = (n, size) => ((n % size) + size) % size;

/** Random waves that repeat after some cells. */
function octave(cells, seed) {
  const corner = (x, y) => chance(wrap(y, cells) * cells + wrap(x, cells), seed);
  return (x, y) => {
    const [px, py] = [(x / SIZE) * cells, (y / SIZE) * cells];
    const [i, j] = [Math.floor(px), Math.floor(py)];
    const [u, v] = [px - i, py - j].map((t) => t * t * (3 - 2 * t));
    const row = (k) => corner(i, k) + (corner(i + 1, k) - corner(i, k)) * u;
    return row(j) + (row(j + 1) - row(j)) * v;
  };
}

/** The numbers of the picture, four for each point. */
export function hills() {
  const big = [8, 16, 32, 64].map((cells, k) => octave(cells, 11 + k));
  const fine = octave(128, 31);
  const height = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < height.length; i++) {
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    height[i] = big.reduce((sum, wave, k) => sum + wave(x, y) * 0.5 ** (k + 1), 0) / 0.9375;
  }
  const data = new Uint8Array(height.length * 4);
  const at = (x, y) => height[wrap(y, SIZE) * SIZE + wrap(x, SIZE)];
  for (let i = 0; i < height.length; i++) {
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    const slope = (d) => 128 + Math.max(-127, Math.min(127, d * 1100));
    data.set([height[i] * 255, slope(at(x - 1, y) - at(x + 1, y)), slope(at(x, y - 1) - at(x, y + 1)), fine(x, y) * 255], i * 4);
  }
  return data;
}

export function createNoise() {
  const texture = new DataTexture(hills(), SIZE, SIZE);
  Object.assign(texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return texture;
}
