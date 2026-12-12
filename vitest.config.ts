import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      // Ratchet floors, just below the baseline measured on 2026-12-12:
      // statements 76.27%, branches 70.72%, functions 70.03%, lines 79.52%.
      thresholds: {
        statements: 76.2,
        branches: 70.6,
        functions: 69.9,
        lines: 79.4,
      },
    },
  },
});
