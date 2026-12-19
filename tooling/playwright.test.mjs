import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createHostPlaywrightConfig,
  expectMinTouchTarget,
  expectNoHorizontalScroll,
  expectNoSeriousAxe,
  resolveAxePath,
  screenshot,
  VIEWPORT_PRESETS,
} from './playwright.mjs';

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  delete window.axe;
});

function makeTempDir() {
  const dir = mkdtempSync(path.join(tmpdir(), 'ui-playwright-'));
  tempDirs.push(dir);
  return dir;
}

const METRICS_KEYS = ['scrollWidth', 'clientWidth'];

/**
 * A Playwright Page stand-in that actually runs the helper callbacks in
 * jsdom: scroll metrics are installed on documentElement, and axe-core is
 * stubbed on window so the serious/critical filter and exclusions execute.
 */
function fakePage({ metrics, violations = [] } = {}) {
  const calls = { scriptTags: [], evaluated: [], screenshots: [] };
  return {
    calls,
    async addScriptTag(options) {
      calls.scriptTags.push(options);
      window.axe = { run: async () => ({ violations }) };
    },
    async evaluate(callback, arg) {
      calls.evaluated.push(arg);
      if (arg && 'selector' in arg) {
        if (metrics === null) return callback(arg);
        if (metrics) {
          for (const key of METRICS_KEYS) {
            Object.defineProperty(document.documentElement, key, {
              configurable: true,
              value: metrics[key],
            });
          }
        }
      }
      return callback(arg);
    },
    async screenshot(options) {
      calls.screenshots.push(options);
      mkdirSync(path.dirname(options.path), { recursive: true });
      writeFileSync(options.path, 'png');
    },
  };
}

describe('createHostPlaywrightConfig', () => {
  it('builds the shared defaults from a port', () => {
    const config = createHostPlaywrightConfig({ port: 5317 });
    expect(config.testDir).toBe('./e2e');
    expect(config.fullyParallel).toBe(false);
    expect(config.retries).toBe(0);
    expect(config.reporter).toBe('list');
    expect(config.outputDir).toBe('test-results');
    expect(config.expect).toEqual({ timeout: 10_000 });
    expect(config.use).toMatchObject({
      baseURL: 'http://127.0.0.1:5317/',
      deviceScaleFactor: 1,
      locale: 'en-US',
      timezoneId: 'UTC',
      reducedMotion: 'reduce',
      trace: 'retain-on-failure',
      screenshot: 'only-on-failure',
    });
    expect(config.projects).toEqual([
      { name: 'chromium-desktop', use: VIEWPORT_PRESETS.desktop.use },
      { name: 'chromium-mobile-320', use: VIEWPORT_PRESETS.mobile.use },
    ]);
    expect(config.webServer).toBeUndefined();
  });

  it('keeps the base path in the generated baseURL', () => {
    expect(createHostPlaywrightConfig({ port: 4187, basePath: '/ui/' }).use.baseURL).toBe(
      'http://127.0.0.1:4187/ui/',
    );
    expect(createHostPlaywrightConfig({ port: 4187, basePath: 'ui' }).use.baseURL).toBe(
      'http://127.0.0.1:4187/ui/',
    );
    expect(createHostPlaywrightConfig({ baseURL: 'http://127.0.0.1:9000/app/' }).use.baseURL).toBe(
      'http://127.0.0.1:9000/app/',
    );
    expect(() => createHostPlaywrightConfig({})).toThrow('pass baseURL or port');
  });

  it('fills the webServer block and lets the host override each part', () => {
    const defaults = createHostPlaywrightConfig({
      port: 5317,
      webServer: { command: 'vite' },
    });
    expect(defaults.webServer).toEqual({
      command: 'vite',
      url: 'http://127.0.0.1:5317/',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    });

    const explicit = createHostPlaywrightConfig({
      port: 5317,
      webServer: {
        command: 'vite --strictPort',
        url: 'http://127.0.0.1:5317/ui/',
        reuseExistingServer: false,
        timeout: 180_000,
        cwd: 'web',
        env: { NODE_ENV: 'test' },
        stdout: 'pipe',
        gracefulShutdown: { signal: 'SIGTERM', timeout: 500 },
      },
    });
    expect(explicit.webServer).toMatchObject({
      command: 'vite --strictPort',
      url: 'http://127.0.0.1:5317/ui/',
      reuseExistingServer: false,
      timeout: 180_000,
      // Extra Playwright webServer fields are preserved, not dropped.
      cwd: 'web',
      env: { NODE_ENV: 'test' },
      stdout: 'pipe',
      gracefulShutdown: { signal: 'SIGTERM', timeout: 500 },
    });

    expect(() => createHostPlaywrightConfig({ port: 1, webServer: { command: '' } })).toThrow(
      'webServer.command',
    );
  });

  it('supports the tablet preset and custom project objects in order', () => {
    const config = createHostPlaywrightConfig({
      port: 1,
      projects: [
        'desktop',
        'tablet',
        'mobile',
        { name: 'custom', use: { viewport: { width: 1, height: 1 } } },
      ],
    });
    expect(config.projects.map((project) => project.name)).toEqual([
      'chromium-desktop',
      'chromium-tablet-768',
      'chromium-mobile-320',
      'custom',
    ]);
    expect(() => createHostPlaywrightConfig({ port: 1, projects: ['bogus'] })).toThrow(
      "unknown project preset 'bogus'",
    );
  });

  it('applies use options and overrides with object merge, array replace', () => {
    const config = createHostPlaywrightConfig({
      port: 1,
      retries: 2,
      timeout: 60_000,
      use: { hasTouch: true },
      overrides: { projects: [], use: { locale: 'de-DE' } },
    });
    expect(config.timeout).toBe(60_000);
    expect(config.retries).toBe(2);
    expect(config.projects).toEqual([]);
    expect(config.use).toMatchObject({ hasTouch: true, locale: 'de-DE' });
  });
});

describe('expectNoHorizontalScroll', () => {
  it('passes at or under the measured width', async () => {
    const page = fakePage({ metrics: { scrollWidth: 320, clientWidth: 320 } });
    await expect(expectNoHorizontalScroll(page)).resolves.toEqual({
      scrollWidth: 320,
      clientWidth: 320,
    });
  });

  it('fails over the width, honors tolerance and the maxWidth cap', async () => {
    const page = fakePage({ metrics: { scrollWidth: 321, clientWidth: 320 } });
    await expect(expectNoHorizontalScroll(page, { label: 'main' })).rejects.toThrow(
      'main scrolls horizontally: scrollWidth 321',
    );
    await expect(expectNoHorizontalScroll(page, { tolerance: 1 })).resolves.toBeTruthy();
    const fitting = fakePage({ metrics: { scrollWidth: 310, clientWidth: 320 } });
    await expect(expectNoHorizontalScroll(fitting, { maxWidth: 300 })).rejects.toThrow(
      'is wider than 300px',
    );
  });

  it('fails when the selector matches nothing', async () => {
    const page = fakePage({ metrics: null });
    await expect(expectNoHorizontalScroll(page, { selector: '#main' })).rejects.toThrow(
      'no element matches #main',
    );
  });
});

describe('expectMinTouchTarget', () => {
  it('passes at 44px and reports the measured height', async () => {
    const locator = { boundingBox: async () => ({ x: 0, y: 0, width: 100, height: 44 }) };
    await expect(expectMinTouchTarget(locator)).resolves.toMatchObject({ height: 44 });
  });

  it('fails below the minimum or without a box', async () => {
    const small = { boundingBox: async () => ({ x: 0, y: 0, width: 10, height: 43 }) };
    await expect(expectMinTouchTarget(small, { label: 'Save' })).rejects.toThrow(
      'Save is 43px tall',
    );
    const hidden = { boundingBox: async () => null };
    await expect(expectMinTouchTarget(hidden)).rejects.toThrow('has no bounding box');
  });
});

describe('expectNoSeriousAxe', () => {
  const serious = {
    id: 'button-name',
    impact: 'serious',
    help: 'Buttons need a name',
    nodes: [{ target: ['button'] }],
  };
  const moderate = {
    id: 'region',
    impact: 'moderate',
    help: 'Use landmarks',
    nodes: [{ target: ['div'] }],
  };

  it('injects the given source and ignores moderate violations', async () => {
    const page = fakePage({ violations: [moderate] });
    await expect(expectNoSeriousAxe(page, { axeSource: '/* axe */' })).resolves.toEqual([]);
    expect(page.calls.scriptTags).toEqual([{ content: '/* axe */' }]);
  });

  it('fails when the axe context selector matches nothing', async () => {
    const page = fakePage({ violations: [] });
    await expect(expectNoSeriousAxe(page, { axeSource: 'x', context: 'missing' })).rejects.toThrow(
      'no element matches missing',
    );
  });

  it('throws with the serious violation details', async () => {
    const page = fakePage({ violations: [serious] });
    await expect(expectNoSeriousAxe(page, { axeSource: 'x' })).rejects.toThrow(
      'axe found 1 serious/critical violation',
    );
  });

  it('lets a host exclude one documented rule id', async () => {
    const page = fakePage({ violations: [serious] });
    await expectNoSeriousAxe(page, { axeSource: 'x', exclude: ['button-name'] });
    expect(page.calls.evaluated[0]).toEqual({ exclude: ['button-name'], context: null });
  });

  it('resolves axe from the host node_modules or fails clearly', async () => {
    const empty = makeTempDir();
    expect(() => resolveAxePath({ cwd: empty })).toThrow('axe-core not found');

    const host = makeTempDir();
    const axeDir = path.join(host, 'node_modules', 'axe-core');
    mkdirSync(axeDir, { recursive: true });
    writeFileSync(path.join(axeDir, 'axe.min.js'), '/* axe-core */');
    expect(resolveAxePath({ cwd: host })).toBe(path.join(axeDir, 'axe.min.js'));

    const page = fakePage({ violations: [] });
    await expectNoSeriousAxe(page, { axePath: resolveAxePath({ cwd: host }) });
    expect(page.calls.scriptTags).toEqual([{ content: '/* axe-core */' }]);

    // pnpm hoisting: axe-core lives in an ancestor node_modules.
    const workspace = makeTempDir();
    const hoisted = path.join(workspace, 'node_modules', 'axe-core');
    mkdirSync(hoisted, { recursive: true });
    writeFileSync(path.join(hoisted, 'axe.min.js'), '/* hoisted */');
    const app = path.join(workspace, 'apps', 'web');
    mkdirSync(app, { recursive: true });
    expect(resolveAxePath({ cwd: app })).toBe(path.join(hoisted, 'axe.min.js'));
  });
});

describe('screenshot', () => {
  it('creates the evidence dir, sanitizes the name and returns the path', async () => {
    const cwd = makeTempDir();
    const page = fakePage();
    const target = await screenshot(page, 'login page/320', { cwd });
    expect(target).toBe(path.join(cwd, 'test-results', '320', 'login-page-320.png'));
    expect(existsSync(target)).toBe(true);
    expect(page.calls.screenshots).toEqual([{ path: target, fullPage: true }]);
  });

  it('rejects a name with no safe characters', async () => {
    await expect(screenshot(fakePage(), '///', { cwd: makeTempDir() })).rejects.toThrow(
      'name must contain a safe character',
    );
  });
});
