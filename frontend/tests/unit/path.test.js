import { expect, test, vi } from 'vitest';
import { climb, pathHtml, stepsOf } from '../../src/windows/path.js';

// The real texts need a browser.
vi.mock('../../src/intro/i18n.js', () => ({ t: (key) => key }));

const period = (start, end) => ({ start, end, current: false });
const cv = {
  work: [
    { company: 'New', position: 'Developer <b>', context: null, period: period('2023-07', '2026') },
    { company: 'Old', position: 'Assistant', context: null, period: period('2021', '2023') },
  ],
  education: [{ institution: 'School', studyType: 'Degree', area: 'Computers', period: period('2023', '2024') }],
};

test('mixes studies and jobs, the oldest first', () => {
  expect(stepsOf(cv).map((step) => step.place)).toEqual(['Old', 'School', 'New']);
});

test('every step is higher than the one before and inside the picture', () => {
  for (const count of [1, 2, 6, 9]) {
    const points = climb(count);
    points.forEach(({ x, y }, i) => {
      expect(x > 0 && x < 100 && y > 0 && y < 100).toBe(true);
      if (i) expect(y).toBeLessThan(points[i - 1].y);
    });
  }
});

test('escapes the text', () => {
  expect(pathHtml(cv)).not.toContain('Developer <b>');
});
