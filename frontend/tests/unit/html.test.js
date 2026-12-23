import { expect, test } from 'vitest';
import { escape } from '../../src/ui/html.js';

test('escapes everything that could become markup', () => {
  expect(escape('<img src="x" onerror="a">&')).toBe('&lt;img src=&quot;x&quot; onerror=&quot;a&quot;&gt;&amp;');
});

test('shows nothing for a missing value', () => {
  expect(escape(null)).toBe('');
  expect(escape(undefined)).toBe('');
  expect(escape(0)).toBe('0');
});
