import { expect, test } from 'vitest';
import { countUrl, rate } from '../../src/stats.js';

test('builds the address of a page view', () => {
  const url = new URL(countUrl('demo', '/cv', { title: 'A & B' }));
  expect(url.origin + url.pathname).toBe('https://demo.goatcounter.com/count');
  expect(url.searchParams.get('p')).toBe('/cv');
  expect(url.searchParams.get('t')).toBe('A & B');
  expect(url.searchParams.has('e')).toBe(false);
});

test('marks events as events', () => {
  expect(new URL(countUrl('demo', 'error: x', { event: true })).searchParams.get('e')).toBe('true');
});

test('rates the speed with the limits of each measure', () => {
  expect(rate('lcp', 2500)).toBe('good');
  expect(rate('lcp', 2501)).toBe('fair');
  expect(rate('inp', 501)).toBe('poor');
  expect(rate('cls', 0.3)).toBe('poor');
});
