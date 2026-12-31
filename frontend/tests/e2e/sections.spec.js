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

test('the projects turn, and the one in front stays in the middle', async ({ page }) => {
  await open(page, 'projects');
  const title = page.locator('.flow-what h3');
  const first = await title.innerText();
  for (const name of ['Next project', 'Next project', 'Previous project']) await page.getByRole('button', { name }).click();
  await expect(title).not.toHaveText(first);
  const away = () => page.locator('.flow').evaluate((row) => {
    const middle = (el) => {
      const box = el.getBoundingClientRect();
      return box.x + box.width / 2;
    };
    const front = row.querySelector('.front img');
    return front ? Math.abs(middle(front) - middle(row)) : Infinity;
  });
  await expect.poll(away).toBeLessThan(3);
  // A moment later it is still there.
  await page.waitForTimeout(1000);
  expect(await away()).toBeLessThan(3);
});
