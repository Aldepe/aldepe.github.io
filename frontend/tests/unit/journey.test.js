import { describe, expect, test } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { ARRIVAL, cameraAt, dragonAt, restShot } from '../../src/intro/journey.js';
import { heightAt } from '../../src/intro/world/shape.js';
import { DESK_TOP } from '../../src/intro/skeleton.js';

const seconds = (from, to, step = 1 / 60) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
const screens = [['a wide screen', 0], ['a phone', 1]];

describe.each(screens)('the arrival on %s', (_, tall) => {
  const shots = seconds(0, ARRIVAL + 1).map((t) => ({ t, ...cameraAt(t, tall) }));

  test('never goes under the grass nor through the desk', () => {
    for (const { t, position: p } of shots) {
      expect(p.y - heightAt(p.x, p.z), `at ${t.toFixed(2)} s`).toBeGreaterThan(0.3);
      const inside = Math.abs(p.x) < 0.7 && Math.abs(p.z - 0.6) < 0.48 && p.y < DESK_TOP + 0.1;
      expect(inside, `at ${t.toFixed(2)} s`).toBe(false);
    }
  });

  test('never jumps', () => {
    for (let i = 1; i < shots.length; i++) {
      const step = shots[i].position.distanceTo(shots[i - 1].position);
      expect(step, `at ${shots[i].t.toFixed(2)} s`).toBeLessThan(0.75);
    }
  });

  test('ends where the intro waits', () => {
    const rest = restShot(tall);
    const end = cameraAt(ARRIVAL, tall);
    expect(end.position.distanceTo(rest.position)).toBeLessThan(0.001);
    expect(end.target.distanceTo(rest.target)).toBeLessThan(0.001);
    expect(end.fov).toBeCloseTo(rest.fov, 3);
  });
});

test.each(screens)('the dragon never stops nor jumps on %s, however long the visitor waits', (_, tall) => {
  const [a, b] = [new Vector3(), new Vector3()];
  for (const t of seconds(0, 60)) {
    const step = dragonAt(t, a, tall).distanceTo(dragonAt(t + 1 / 60, b, tall));
    expect(step, `at ${t.toFixed(2)} s`).toBeGreaterThan(0.005);
    expect(step, `at ${t.toFixed(2)} s`).toBeLessThan(0.8);
  }
});

test.each([['a wide screen', 16 / 9], ['a tablet lying down', 4 / 3], ['a square window', 0.9], ['a tablet', 820 / 1180], ['a phone', 390 / 844]])('the dragon stays in sight on %s while the visitor waits', (_, aspect) => {
  // The same sums as the scene.
  const rest = restShot(Math.min(1, Math.max(0, 1.25 - aspect)));
  const upright = aspect <= 1 ? 1 : 0;
  const camera = new PerspectiveCamera(rest.fov, aspect);
  camera.position.copy(rest.position);
  camera.lookAt(rest.target);
  camera.updateMatrixWorld();
  const p = new Vector3();
  for (const t of seconds(6, 30)) {
    dragonAt(t, p, upright).project(camera);
    expect(Math.abs(p.x), `at ${t.toFixed(2)} s`).toBeLessThan(0.95);
    // On upright screens the name takes the top third, and his head the middle.
    expect(p.y, `at ${t.toFixed(2)} s`).toBeLessThan(upright ? 0.4 : 0.88);
    expect(p.y, `at ${t.toFixed(2)} s`).toBeGreaterThan(0.1);
  }
});

test.each(screens)('the dragon flies over the ground on %s', (_, tall) => {
  const p = new Vector3();
  for (const t of seconds(0, 30)) {
    dragonAt(t, p, tall);
    expect(p.y - heightAt(p.x, p.z), `at ${t.toFixed(2)} s`).toBeGreaterThan(1);
  }
});
