import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { FEATURED, PRIVATE } from '../../src/windows/projects.js';

const read = (file) => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
const asked = read('backend/src/main/resources/application.yml').split('featured:')[1].match(/- [\w.-]+/g).map((line) => line.slice(2));
const described = JSON.parse(read('data/repositories.json'));

test.each(Object.entries(FEATURED))('%s is asked to GitHub, with its text and its picture', (name, { web }) => {
  for (const repository of [name, web].filter(Boolean)) {
    expect(asked).toContain(repository);
    for (const lang of ['en', 'ca', 'es']) expect(described[repository][lang]).toBeTruthy();
  }
  expect(existsSync(new URL(`../../src/windows/assets/projects/${name}.webp`, import.meta.url))).toBe(true);
});

test.each(PRIVATE)('$name is complete and has a place in the list', (project) => {
  for (const lang of ['en', 'ca', 'es']) {
    expect(project.title[lang]).toBeTruthy();
    expect(project.description[lang]).toBeTruthy();
  }
  expect(FEATURED).toHaveProperty([project.after]);
  expect(existsSync(new URL(`../../src/windows/assets/projects/${project.name}.webp`, import.meta.url))).toBe(true);
});
