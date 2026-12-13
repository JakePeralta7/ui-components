import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      // CLI tooling under scripts/ (check-tokens, check-contrast) is not
      // shipped library source (package "files" is src) and has its own
      // unit/CLI tests; keep it out of the library coverage ratchet below
      // (thresholds unchanged).
      exclude: ['scripts/**'],
      // Ratchet floors, just below the coverage measured on 2026-12-12 with
      // `pnpm test --coverage`: statements 79.55%, branches 76.03%,
      // functions 74.16%, lines 82.91%. Functions is lowered to 73.9 for
      // headroom: 74.1 is exactly the measured 376/507, so one new uncovered
      // function would fail CI.
      thresholds: {
        statements: 79.5,
        branches: 75.9,
        functions: 73.9,
        lines: 82.8,
      },
    },
  },
});
