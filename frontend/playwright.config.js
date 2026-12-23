import { defineConfig, devices } from '@playwright/test';

// Runs against the finished site in build/site, the same files that get published.
// SITE_URL points the tests somewhere else, like the live site.
const url = process.env.SITE_URL ?? 'http://localhost:4173/';
// BROWSER_CHANNEL=msedge uses the Edge of the computer instead of downloading Chromium.
const channel = process.env.BROWSER_CHANNEL;
// Test machines have no graphics card. Only the intro needs the 3D, drawn slowly by software.
const flat = { channel, launchOptions: { args: ['--disable-3d-apis'] } };
const software = { channel, launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } };
const everywhere = /sections\.spec\.js/;

export default defineConfig({
  testDir: 'tests/e2e',
  // The same expected text on every system and browser.
  snapshotPathTemplate: '{testDir}/expected/{arg}{ext}',
  // Something new in a section counts as a change too, not only what is missing.
  expect: { toMatchAriaSnapshot: { children: 'deep-equal' } },
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, locale: 'en-GB', timezoneId: 'Europe/Madrid', trace: 'retain-on-failure' },
  webServer: process.env.SITE_URL ? undefined : {
    command: 'npx vite preview --outDir ../build/site --port 4173 --strictPort',
    url,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', testIgnore: /intro\.spec\.js/, use: { ...devices['Desktop Chrome'], ...flat } },
    { name: 'intro', testMatch: /intro\.spec\.js/, use: { ...devices['Desktop Chrome'], ...software, viewport: { width: 640, height: 400 } } },
    { name: 'android', testMatch: everywhere, use: { ...devices['Pixel 7'], ...flat } },
    { name: 'firefox', testMatch: everywhere, use: devices['Desktop Firefox'] },
    { name: 'iphone', testMatch: everywhere, use: devices['iPhone 15'] },
    { name: 'ipad', testMatch: everywhere, use: devices['iPad Mini'] },
  ],
});
