import { expect, test } from 'vitest';
import { periodOf } from '../../src/intro/time.js';
import { WALLPAPERS } from '../../src/intro/theme.js';

test('the day is split into day, sunset and night', () => {
  const hours = { day: [8, 12, 17], sunset: [6, 7, 18, 20], night: [21, 23, 0, 5] };
  for (const [period, list] of Object.entries(hours)) {
    for (const hour of list) expect(periodOf(hour), `${hour} h`).toBe(period);
  }
});

test('every hour has a desktop to draw', () => {
  for (let hour = 0; hour < 24; hour++) expect(WALLPAPERS[periodOf(hour)]).toBeDefined();
});
