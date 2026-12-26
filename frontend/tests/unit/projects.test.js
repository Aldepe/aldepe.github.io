import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { FEATURED, PRIVATE } from '../../src/windows/projects.js';

test.each(PRIVATE)('$name is complete and has a place in the list', (project) => {
  for (const lang of ['en', 'ca', 'es']) {
    expect(project.title[lang]).toBeTruthy();
    expect(project.description[lang]).toBeTruthy();
  }
  expect(FEATURED).toHaveProperty([project.after]);
  expect(existsSync(new URL(`../../src/windows/assets/projects/${project.name}.webp`, import.meta.url))).toBe(true);
});
