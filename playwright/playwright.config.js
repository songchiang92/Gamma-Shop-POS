const { defineConfig, devices } = require('@playwright/test')

/**
 * The tests drive the real UI against the real API, so both must be running first:
 *   - API  : ../gamma-shop-api  ->  http://localhost:8080  (with MySQL + seed data)
 *   - UI   : ../gamma-shop-ui   ->  npm run dev  ->  http://localhost:5173
 * or let `npm run test:isolated` start both against a temporary database.
 *
 * Override the UI URL with  BASE_URL=http://host:port  if you run it elsewhere.
 */
module.exports = defineConfig({
  testDir: './tests',
  globalSetup: './utils/globalSetup.js',
  globalTeardown: './utils/globalTeardown.js',
  // Each test creates its own customer, order, product or van, so tests can run side
  // by side (npm run test:isolated does). One worker is the default: easier to watch.
  fullyParallel: Number(process.env.WORKERS || 1) > 1,
  workers: Number(process.env.WORKERS || 1),
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  outputDir: './test-results',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    headless: true,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})
