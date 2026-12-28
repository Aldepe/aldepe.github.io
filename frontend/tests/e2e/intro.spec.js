// The first screen and the 3D intro. The processor draws it here, so the first frames take seconds.
import { expect, test } from '@playwright/test';
import { collectErrors, problems } from './helpers.js';

test.describe.configure({ timeout: 120_000 });

test('the intro ends on the desktop with About me open', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?lang=en&light');
  await expect(page.locator('#start.on')).toBeVisible({ timeout: 50_000 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'About me' })).toBeVisible({ timeout: 50_000 });
  expect(errors).toEqual([]);
});

test('the language can be chosen on the first screen', async ({ page }) => {
  await page.goto('/?lang=en&light');
  await page.getByRole('button', { name: 'Català' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca', { timeout: 20_000 });
});

test('the first screen is accessible', async ({ page }) => {
  await page.goto('/?lang=en&light');
  await expect(page.locator('#start.on')).toBeVisible({ timeout: 50_000 });
  expect(await problems(page)).toEqual([]);
});
