import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// i18n.js only gives the texts of one language, so the keys are read from the file itself.
const source = readFileSync(new URL('../../src/intro/i18n.js', import.meta.url), 'utf8');
const texts = source.slice(source.indexOf('const TEXTS'));
const block = (lang) => texts.slice(texts.search(new RegExp(`^  ${lang}: \\{`, 'm'))).split(/^  \},?$/m)[0];
const keys = (lang) => [...block(lang).matchAll(/^ {4}'([\w.]+)':/gm)].map((match) => match[1]).sort();

test('every text is in the three languages', () => {
  expect(keys('en').length).toBeGreaterThan(50);
  expect(keys('ca')).toEqual(keys('en'));
  expect(keys('es')).toEqual(keys('en'));
});

const resume = (suffix) => JSON.parse(readFileSync(new URL(`../../../data/resume${suffix}.json`, import.meta.url), 'utf8'));

test.each(['.ca', '.es'])('the CV%s has the same jobs, studies and dates as the English one', (suffix) => {
  const shape = (cv) => ({
    work: cv.work.map((job) => [job.name, job.startDate, job.endDate, job.highlights.length]),
    education: cv.education.map((item) => [item.institution, item.startDate, item.endDate]),
    skills: cv.skills.map((group) => [group.level, group.keywords.length]),
    languages: cv.languages.length,
    projects: cv.projects.map((project) => project.url),
  });
  expect(shape(resume(suffix))).toEqual(shape(resume('')));
});
