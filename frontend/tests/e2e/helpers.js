import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

export const SECTIONS = ['about', 'cv', 'projects', 'tech', 'recs', 'looking', 'contact'];

/** Opens a section by its link and waits until its content is there. */
export async function open(page, section, lang = 'en') {
  await page.goto(`/?lang=${lang}#/${section}`);
  const body = page.locator('.win-body');
  await expect(body.locator('.rise').first()).toBeVisible({ timeout: 20_000 });
  return body;
}

/** Fails the test if the page logs an error. The missing 3D of a test machine does not count. */
export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error' && !/WebGL/i.test(message.text())) errors.push(message.text());
  });
  return errors;
}

/** The accessibility problems of the page (WCAG 2.1, level AA). */
export const problems = async (page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
};
