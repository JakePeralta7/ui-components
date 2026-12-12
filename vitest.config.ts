import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      // Ratchet floors, just below the coverage measured on 2026-12-12 with
      // `pnpm test --coverage`: statements 79.55%, branches 76.03%,
      // functions 74.16%, lines 82.91%.
      thresholds: {
        statements: 79.5,
        branches: 75.9,
        functions: 74.1,
        lines: 82.8,
      },
    },
  },
});
