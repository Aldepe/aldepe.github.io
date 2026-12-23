import { expect, test } from '@playwright/test';
import { SECTIONS, open, problems } from './helpers.js';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const section of SECTIONS) {
  test(`${section} is accessible`, async ({ page }) => {
    await open(page, section);
    expect(await problems(page)).toEqual([]);
  });
}

for (const path of ['/404.html', '/privacy/']) {
  test(`${path} is accessible`, async ({ page }) => {
    await page.goto(path);
    expect(await problems(page)).toEqual([]);
  });
}
