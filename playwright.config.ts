import { defineConfig } from '@playwright/test';

/**
 * Playwright visual-regression pilot (D14) against the BUILT Storybook
 * (`pnpm build-storybook` -> storybook-static/), served statically by
 * tests/visual/serve-storybook.mjs. No dev server, no network at test time.
 * Baselines live in tests/visual/visual.spec.ts-snapshots/ and are committed;
 * refresh with `pnpm test:visual:update` (see README "Visual regression").
 *
 * Determinism set (Playwright docs, "Visual comparisons" / screenshot options):
 * chromium only, deviceScaleFactor 1, fixed viewports (desktop 1280 + 320px),
 * reduced-motion emulation, animations disabled and caret hidden in every
 * screenshot, fonts awaited in the spec, fixed locale/timezone, and a
 * platform-free snapshot path template so Windows-generated baselines keep
 * the same file names on Linux CI.
 */
export default defineConfig({
  testDir: './tests/visual',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  ...(process.env.CI ? { workers: 2 } : {}),
  reporter: 'list',
  outputDir: 'test-results',
  // {testFilePath} is relative to testDir, hence the explicit tests/visual prefix.
  snapshotPathTemplate: 'tests/visual/{testFilePath}-snapshots/{arg}-{projectName}{ext}',
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      // Per-pixel colour threshold plus a hard budget of differing pixels:
      // 0.2% of pixels may differ (anti-aliasing slack), anything beyond fails.
      threshold: 0.2,
      maxDiffPixelRatio: 0.002,
      animations: 'disabled',
      caret: 'hide',
    },
  },
  use: {
    baseURL: 'http://127.0.0.1:6006',
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: {
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 1,
      },
    },
    {
      name: 'chromium-mobile-320',
      use: {
        viewport: { width: 320, height: 568 },
        deviceScaleFactor: 1,
      },
    },
  ],
  webServer: {
    command: 'node tests/visual/serve-storybook.mjs',
    url: 'http://127.0.0.1:6006/iframe.html',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
