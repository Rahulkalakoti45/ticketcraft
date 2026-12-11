import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './screenshots',
  timeout: 60_000,
  use: {
    contextOptions: { reducedMotion: 'reduce' },
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
  },
});
