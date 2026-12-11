import { defineConfig } from '@playwright/test';

/**
 * Runs the real API and web app and drives them in a browser.
 * Locally it reuses servers you already started and your installed Chrome;
 * in CI it starts both servers and uses Playwright's Chromium.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.CI ? undefined : 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    { command: 'npm --prefix ../backend run dev', url: 'http://localhost:4000/api/health', reuseExistingServer: !process.env.CI, timeout: 60_000 },
    { command: 'npm --prefix ../frontend run dev', url: 'http://localhost:5173', reuseExistingServer: !process.env.CI, timeout: 60_000 },
  ],
});
