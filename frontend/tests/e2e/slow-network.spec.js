import { expect, test } from '@playwright/test';

test('on slow 3G the name shows at once and the CV is readable in seconds', async ({ page }) => {
  test.setTimeout(60_000);
  const network = await page.context().newCDPSession(page);
  await network.send('Network.enable');
  await network.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
  const start = Date.now();
  await page.goto('/?lang=en#/cv', { waitUntil: 'commit' });
  await expect(page.getByText('Álvaro Delgado Pérez').first()).toBeVisible({ timeout: 4_000 });
  await expect(page.locator('.cv-head')).toBeVisible({ timeout: 20_000 });
  console.log(`CV ready on slow 3G after ${((Date.now() - start) / 1000).toFixed(1)} s`);
});
