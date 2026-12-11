import { defineConfig } from 'vitest/config';

// Fast tests that need no database: services with in-memory repositories.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['test/unit/**/*.spec.ts'],
    setupFiles: ['./test/setupEnv.ts'],
  },
});
