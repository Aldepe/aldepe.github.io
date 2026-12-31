// The first screen and the 3D intro. The processor draws it here, so the first frames take seconds.
import { expect, test } from '@playwright/test';
import { collectErrors, problems } from './helpers.js';

test.describe.configure({ timeout: 180_000 });

test('the intro ends on the desktop with About me open', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?lang=en&light');
  await expect(page.locator('#start.on')).toBeVisible({ timeout: 80_000 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'About me' })).toBeVisible({ timeout: 80_000 });
  // The background of the monitor is now the one of the page.
  await expect(page.locator('#desktop canvas.on')).toBeVisible();
  await expect(page.locator('#intro')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Escape goes straight to the desktop, also while it loads', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?lang=en&light');
  await expect(page.locator('#boot')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'About me' })).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(3000);
  expect(errors).toEqual([]);
});

test('if the scripts do not arrive there is a way out', async ({ page }) => {
  await page.route('**/scene-*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
});

test('the mug can be touched without starting', async ({ page }) => {
  await page.goto('/?lang=en&light');
  const start = page.locator('#start');
  await expect(start).toHaveClass(/\bon\b/, { timeout: 80_000 });
  // Where the mug is on a wide screen, as a part of the picture.
  const { width, height } = page.viewportSize();
  await page.mouse.click(width * 0.346, height * 0.845);
  await page.waitForTimeout(500);
  await expect(start).not.toHaveClass(/pressed/);
});

test('the language can be chosen on the first screen', async ({ page }) => {
  await page.goto('/?lang=en&light');
  await page.getByRole('button', { name: 'Català' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca', { timeout: 20_000 });
});

test('after changing the language he is already there, and says hello', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('aldepe.lang.changed', 'yes'));
  await page.goto('/?lang=en&light');
  await expect(page.locator('#start.on')).toBeVisible({ timeout: 80_000 });
  await expect(page.locator('.bubble')).toBeVisible({ timeout: 60_000 });
});

test('the first screen is accessible', async ({ page }) => {
  await page.goto('/?lang=en&light');
  await expect(page.locator('#start.on')).toBeVisible({ timeout: 80_000 });
  expect(await problems(page)).toEqual([]);
});
