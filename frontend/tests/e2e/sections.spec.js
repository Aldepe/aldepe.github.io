// Every section, on every browser and device of the configuration.
import { expect, test } from '@playwright/test';
import { SECTIONS, collectErrors, open } from './helpers.js';

for (const section of SECTIONS) {
  test(`${section} opens, fits and has no errors`, async ({ page }) => {
    const errors = collectErrors(page);
    const body = await open(page, section);
    const overflow = await body.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}
