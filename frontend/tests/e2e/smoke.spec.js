// What a visitor does with the window, and what happens when something fails.
import { expect, test } from '@playwright/test';
import { collectErrors, open } from './helpers.js';

test('the window closes with Escape', async ({ page }) => {
  await open(page, 'cv');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('pressing a step of the path shows its detail', async ({ page }) => {
  await open(page, 'cv');
  await page.getByRole('button', { name: /CaixaBank|NTT DATA/ }).click();
  await expect(page.locator('.path-detail')).toContainText('NTT DATA');
});

test('the desktop is drawn by day, at sunset and at night', async ({ page }) => {
  const errors = collectErrors(page);
  const seen = new Set();
  for (const hour of [12, 19, 23]) {
    await page.goto(`/?lang=en&hora=${hour}#/cv`);
    await expect(page.locator('.cv-head')).toBeVisible({ timeout: 20_000 });
    // A pixel of the sky, away from the icons and the clouds.
    seen.add(await page.locator('#menu canvas').evaluate((c) => c.getContext('2d').getImageData(c.width / 2, 2, 1, 1).data.join()));
  }
  expect(errors).toEqual([]);
  expect(seen.size).toBe(3);
});

test('a section that fails offers to try again', async ({ page }) => {
  let broken = true;
  await page.route('**/resume.en.json', (route) => (broken ? route.abort() : route.continue()));
  await page.goto('/?lang=en#/cv');
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible();
  broken = false;
  await retry.click();
  await expect(page.locator('.cv-head')).toBeVisible();
});

test('if the scripts do not arrive there is a way out', async ({ page }) => {
  await page.route('**/scene-*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
});

test('without JavaScript the CV can still be read', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();
  await context.close();
});
