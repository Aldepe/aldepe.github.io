// Compares what each section says and how it is built with the saved copy in expected/.
// After a change made on purpose: npx playwright test regression --project=desktop --update-snapshots
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SECTIONS, open } from './helpers.js';

// GitHub data changes every day, so these two come from a fixed copy.
const fixed = JSON.parse(readFileSync(new URL('./github-data.json', import.meta.url), 'utf8'));

test.beforeEach(async ({ page }) => {
  await page.route('**/code/repositories.*.json', (route) => route.fulfill({ json: fixed.repositories }));
  await page.route('**/code/languages.json', (route) => route.fulfill({ json: fixed.languages }));
});

for (const section of SECTIONS) {
  test(`${section} has not changed`, async ({ page }) => {
    const body = await open(page, section);
    await expect(body).toMatchAriaSnapshot({ name: `${section}.aria.yml` });
  });
}

// Only one project is in sight at a time, so the carousel goes all the way round.
test('what is said about each project has not changed', async ({ page }) => {
  await open(page, 'projects');
  const total = await page.locator('.flow-card').count();
  const said = [];
  for (let i = 1; i <= total; i++) {
    await expect(page.locator('.flow-what .hidden')).toHaveText(`${i} of ${total}`);
    said.push(await page.locator('.flow-what').innerText());
    await page.getByRole('button', { name: 'Next project' }).click();
  }
  expect(`${said.join('\n\n')}\n`).toMatchSnapshot('projects.txt');
});
