import { describe, expect, test } from 'vitest';
import { LAKE, chance, heightAt } from '../../src/intro/world/shape.js';
import { SIZE, hills } from '../../src/intro/world/noise.js';
import { FLOOR } from '../../src/intro/skeleton.js';

const around = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2);
const at = (angle, r) => heightAt(Math.sin(angle) * r, 0.3 + Math.cos(angle) * r);

describe('the island', () => {
  test('is flat under the desk and the chair', () => {
    for (const angle of around) for (const r of [0, 0.5, 1, 1.5]) expect(at(angle, r)).toBeCloseTo(FLOOR, 5);
  });

  test('has water all around', () => {
    for (const angle of around) for (const r of [36, 45, 55]) expect(at(angle, r)).toBeLessThan(LAKE);
  });

  test('has hills on the other side of the lake', () => {
    for (const angle of around) expect(at(angle, 130)).toBeGreaterThan(LAKE + 3);
  });
});

test('the same number comes out each time', () => {
  expect(chance(12, 3)).toBe(chance(12, 3));
  const list = Array.from({ length: 500 }, (_, i) => chance(i, 7));
  expect(Math.min(...list)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...list)).toBeLessThan(1);
});

test('the noise repeats without a seam', () => {
  const data = hills();
  const red = (x, y) => data[(((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)) * 4];
  let inside = 0;
  let seam = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE - 1; x++) inside = Math.max(inside, Math.abs(red(x + 1, y) - red(x, y)));
    seam = Math.max(seam, Math.abs(red(SIZE, y) - red(SIZE - 1, y)));
  }
  expect(seam).toBeLessThanOrEqual(inside);
});
