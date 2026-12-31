import { expect, test } from 'vitest';
import { COLOURS, SECTIONS } from '../../src/desktop/icons.js';
import { bubblesAt, plain } from '../../src/desktop/wallpaper.js';
import { WALLPAPERS } from '../../src/intro/theme.js';

test('every section has its two colours', () => {
  expect(Object.keys(COLOURS)).toEqual(SECTIONS);
  for (const pair of Object.values(COLOURS)) expect(pair).toEqual([expect.stringMatching(/^#[0-9a-f]{6}$/), expect.stringMatching(/^#[0-9a-f]{6}$/)]);
});

test.each(Object.entries(WALLPAPERS))('without a graphics card there are hills, a light and a sky at %s', (_, look) => {
  const css = plain(look);
  for (const color of [...Object.values(look.hills).flat(), look.sun.color, ...Object.values(look.sky)]) expect(css).toContain(color);
  expect(css).not.toMatch(/NaN|undefined/);
});

test('the bubbles go up and stay around the screen', () => {
  const still = { x: 0, y: 0 };
  const [before, after] = [bubblesAt(100, 1.8, still), bubblesAt(100.5, 1.8, still)];
  for (let i = 0; i < before.length; i += 4) {
    const [x, y, size] = before.slice(i, i + 3);
    expect(Math.abs(x)).toBeLessThan(1);
    expect(y).toBeGreaterThan(-0.63);
    expect(y).toBeLessThan(0.69);
    expect(size).toBeGreaterThan(0.01);
    // The one that gets to the top starts again from the bottom.
    if (after[i + 1] > -0.6) expect(after[i + 1]).toBeGreaterThan(y);
  }
});
