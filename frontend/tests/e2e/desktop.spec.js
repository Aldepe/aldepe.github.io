// The desktop, its taskbar and the carousel of projects.
import { expect, test } from '@playwright/test';
import { SECTIONS, collectErrors, open } from './helpers.js';

// These tests run without a graphics card, so the home page starts on the desktop too.
for (const address of ['/?lang=en#/about', '/?lang=en']) {
  test(`${address} opens About me and does not download the 3D`, async ({ page }) => {
    const asked = [];
    page.on('request', (request) => asked.push(request.url()));
    await page.goto(address);
    await expect(page.locator('.about-head')).toBeVisible();
    await expect(page.locator('#first')).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    expect(asked.filter((url) => /scene-|hero|puffs/.test(url))).toEqual([]);
  });
}

test('the desktop changes by day, at sunset and at night', async ({ page }) => {
  const errors = collectErrors(page);
  const seen = new Set();
  for (const hour of [12, 19, 23]) {
    await page.goto(`/?lang=en&hora=${hour}#/cv`);
    await expect(page.locator('.cv-head')).toBeVisible({ timeout: 20_000 });
    seen.add(await page.locator('#desktop').evaluate((el) => getComputedStyle(el).backgroundImage));
  }
  expect(errors).toEqual([]);
  expect(seen.size).toBe(3);
});

test('every icon opens its section, with its name and its colour', async ({ page }) => {
  await open(page, 'cv');
  const colours = new Set();
  for (const section of SECTIONS) {
    const icon = page.locator(`#menu a[href="#/${section}"]`);
    await icon.click();
    const window = page.getByRole('dialog');
    await expect(window).toHaveAttribute('data-section', section);
    await expect(window.getByRole('heading', { level: 2 })).toHaveText(await icon.innerText());
    colours.add(await window.evaluate((el) => el.style.getPropertyValue('--dark')));
  }
  expect(colours.size).toBe(SECTIONS.length);
});

test('when sections are opened quickly the last one stays', async ({ page }) => {
  await open(page, 'about');
  await page.evaluate(() => ['cv', 'projects', 'contact'].forEach((id) => document.querySelector(`#menu a[href="#/${id}"]`).click()));
  await expect(page.locator('.contact-cards')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveAttribute('data-section', 'contact');
  await expect(page.locator('.win-body > *')).toHaveCount(1);
});

for (const [width, height] of [[1366, 600], [1024, 480], [844, 390]]) {
  test(`every icon is in sight on a screen of ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 'contact');
    await page.keyboard.press('Escape');
    const bar = await page.locator('#bar').boundingBox();
    for (const icon of await page.locator('#menu a').all()) {
      const box = await icon.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(bar.y + 1);
    }
  });
}

for (const lang of ['en', 'ca', 'es']) {
  test(`the taskbar and the name of each section fit on phones (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, 'about', lang);
    // Each system has its own letters. These are the widest of the usual ones.
    await page.addStyleTag({ content: ":root { --font: Verdana, 'DejaVu Sans', sans-serif !important; }" });
    expect(await page.locator('#bar').evaluate((bar) => bar.scrollWidth)).toBeLessThanOrEqual(320);
    for (const section of [...SECTIONS.slice(1), 'about']) {
      await page.evaluate((id) => document.querySelector(`#menu a[href="#/${id}"]`).click(), section);
      await expect(page.getByRole('dialog')).toHaveAttribute('data-section', section);
      for (const [width, height] of [[320, 640], [390, 844]]) {
        await page.setViewportSize({ width, height });
        // Where things are in the window, also while it is still moving.
        const [ends, close] = await page.locator('.win-head').evaluate((head) => {
          const name = head.querySelector('h2');
          return [name.offsetLeft + name.scrollWidth, head.querySelector('.win-close').offsetLeft];
        });
        expect(ends, `${section} on a screen of ${width}`).toBeLessThanOrEqual(close);
      }
    }
  });
}

test('the sound can be turned off, and it is remembered', async ({ page }) => {
  await open(page, 'contact');
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test.describe('the carousel of projects', () => {
  const title = (page) => page.locator('.flow-what h3');

  test('starts with the first one and goes round', async ({ page }) => {
    await open(page, 'projects');
    await expect(title(page)).toHaveText('Taverna');
    await page.getByRole('button', { name: 'Next project' }).click();
    await expect(title(page)).toHaveText('Poultry shop accounts');
    // Its code is private, so there is nothing to open.
    await expect(page.locator('.flow-what a')).toHaveCount(0);
    for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Previous project' }).click();
    await expect(title(page)).toHaveText('Habit-Tracker');
    await page.getByRole('button', { name: 'Next project' }).click();
    await expect(title(page)).toHaveText('Taverna');
  });

  test('shows every project, with its place', async ({ page }) => {
    await open(page, 'projects');
    const total = await page.locator('.flow-card').count();
    const names = new Set();
    for (let i = 1; i <= total; i++) {
      await expect(page.locator('.flow-what .hidden')).toHaveText(`${i} of ${total}`);
      names.add(await title(page).innerText());
      await page.getByRole('button', { name: 'Next project' }).click();
    }
    expect(names.size).toBe(total);
  });

  test('moves with the arrow keys, and with a press on another picture', async ({ page }) => {
    await open(page, 'projects');
    await page.locator('.flow').press('ArrowRight');
    await expect(title(page)).toHaveText('Poultry shop accounts');
    await page.locator('.flow').press('ArrowLeft');
    await expect(title(page)).toHaveText('Taverna');
    // The picture at the left of the first one is the last one. It is pressed when the row has stopped.
    await page.locator('.flow-card').first().click({ position: { x: 20, y: 60 } });
    await expect(title(page)).toHaveText('Habit-Tracker');
  });

  test('moves with the arrow keys as soon as it opens, from anywhere in the window', async ({ page }) => {
    await open(page, 'projects');
    await expect(title(page)).toHaveText('Taverna');
    await page.keyboard.press('ArrowRight');
    await expect(title(page)).toHaveText('Poultry shop accounts');
    await page.locator('.flow-what p').first().click();
    await page.keyboard.press('ArrowLeft');
    await expect(title(page)).toHaveText('Taverna');
  });

  test('follows the finger', async ({ page }) => {
    await open(page, 'projects');
    // It has its place once there is one in front.
    await expect(page.locator('.flow-card.front')).toHaveCount(1);
    await page.locator('.flow').evaluate((row) => row.scrollBy({ left: row.querySelector('.flow-card').offsetWidth }));
    await expect(title(page)).toHaveText('Poultry shop accounts');
    await expect(page.locator('.flow-card.front')).toHaveCount(1);
  });
});
