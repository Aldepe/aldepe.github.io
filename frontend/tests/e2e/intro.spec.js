// The first screen and the 3D intro.
import { expect, test } from '@playwright/test';
import { collectErrors, problems } from './helpers.js';

test('the intro ends on the desktop with About me open', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = collectErrors(page);
  await page.goto('/?lang=en&light');
  await expect(page.locator('#start.on')).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'About me' })).toBeVisible({ timeout: 45_000 });
  expect(errors).toEqual([]);
});

test('the language can be chosen on the first screen', async ({ page }) => {
  await page.goto('/?lang=en');
  await page.getByRole('button', { name: 'Català' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
});

test('the first screen is accessible', async ({ page }) => {
  await page.goto('/?lang=en&light');
  await expect(page.locator('#start.on')).toBeVisible({ timeout: 30_000 });
  expect(await problems(page)).toEqual([]);
});
