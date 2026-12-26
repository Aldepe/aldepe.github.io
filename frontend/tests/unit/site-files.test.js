import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { llms, plainCv, robots, sitemap, structuredData } from '../../scripts/site-files.js';

const resume = JSON.parse(readFileSync(new URL('../../../data/resume.json', import.meta.url), 'utf8'));

test('describes the person with every job and profile', () => {
  const { mainEntity } = structuredData(resume);
  expect(mainEntity.name).toBe(resume.basics.name);
  expect(mainEntity.sameAs).toHaveLength(resume.basics.profiles.length);
  expect(mainEntity.hasOccupation).toHaveLength(resume.work.length);
});

test('the plain CV has every job and escapes the text', () => {
  const html = plainCv({ ...resume, basics: { ...resume.basics, summary: '<b>bold</b>' } });
  for (const job of resume.work) expect(html).toContain(job.name);
  expect(html).toContain('&lt;b&gt;bold&lt;/b&gt;');
});

test('a project without a link shows only its name', () => {
  const projects = [{ name: 'Private one', description: 'Text' }];
  expect(plainCv({ ...resume, projects })).toContain('<li>Private one: Text</li>');
  expect(llms({ ...resume, projects })).toContain('- Private one: Text');
});

test('no public text has a phone number', () => {
  const all = [JSON.stringify(structuredData(resume)), plainCv(resume), llms(resume)].join('\n');
  expect(all).not.toMatch(/\+34|\b\d{3}[ .-]?\d{2,3}[ .-]?\d{2,3}[ .-]?\d{2,3}\b/);
});

test('robots points to the sitemap, and the sitemap to the site', () => {
  expect(robots()).toContain('Sitemap: https://aldepe.github.io/sitemap.xml');
  expect(sitemap('2026-01-02')).toContain('<loc>https://aldepe.github.io/</loc><lastmod>2026-01-02</lastmod>');
});
