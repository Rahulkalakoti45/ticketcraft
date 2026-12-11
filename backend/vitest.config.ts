import { defineConfig } from 'vitest/config';

// Integration tests share one real PostgreSQL test database,
// so test files run one after another instead of in parallel.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    globalSetup: ['./test/globalSetup.ts'],
    setupFiles: ['./test/setupEnv.ts'],
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts', 'src/docs/**'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
