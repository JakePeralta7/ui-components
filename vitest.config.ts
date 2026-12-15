import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Playwright specs (tests/visual/*.spec.ts) run under `pnpm test:visual`,
    // never under Vitest; without this exclude Vitest would try to load them.
    exclude: [...configDefaults.exclude, '**/tests/visual/**'],
    coverage: {
      // CLI tooling under scripts/ (check-tokens, check-contrast) and the
      // host Vite config helpers under tooling/ are not shipped library
      // source and have their own unit tests (plus fixture host builds for
      // tooling/); keep them out of the library coverage ratchet below
      // (thresholds unchanged).
      exclude: ['scripts/**', 'tooling/**'],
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
