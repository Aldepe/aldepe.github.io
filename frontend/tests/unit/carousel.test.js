import { expect, test, vi } from 'vitest';
import { lookAt, step } from '../../src/windows/carousel.js';

vi.mock('../../src/intro/i18n.js', () => ({ t: (key) => key }));

test('after the last picture comes the first, and the other way round', () => {
  expect(step(2, 1, 14)).toBe(3);
  expect(step(13, 1, 14)).toBe(0);
  expect(step(0, -1, 14)).toBe(13);
  expect(step(0, 1, 1)).toBe(0);
});

test('the picture in the middle looks ahead, and is over the others', () => {
  const [left, middle, right] = [-1, 0, 1].map(lookAt);
  expect(middle.transform).toContain('rotateY(0.00deg)');
  expect(middle.zIndex).toBeGreaterThan(left.zIndex);
  expect(left.zIndex).toBe(right.zIndex);
  // The ones at the sides look towards the middle.
  expect(left.transform).toContain('rotateY(48.00deg)');
  expect(right.transform).toContain('rotateY(-48.00deg)');
});

test('the pictures that are far away are not seen', () => {
  expect(lookAt(2).opacity).toBe(1);
  expect(lookAt(5).opacity).toBe(0);
});
