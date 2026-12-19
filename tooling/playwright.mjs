/**
 * Host Playwright config factory and responsive/a11y helpers.
 *
 * Same shape as tooling/host-vite.mjs and tooling/vitest.mjs: ui-components
 * owns the repeated shell, the host keeps its app-specific values. The four
 * host playwright.config.ts copies differed only in port, base path, server
 * command and reuseExistingServer; the responsive specs repeated the same
 * no-horizontal-scroll, 44px touch-target, axe-serious and screenshot
 * helpers.
 *
 * This module imports nothing from '@playwright/test'. The factory returns a
 * plain config object for the host's defineConfig(...), and the helpers take
 * page/locator objects structurally, so Playwright stays a host
 * devDependency and this package adds no runtime dependency.
 *
 * Host usage (web/playwright.config.ts):
 *   import { defineConfig } from '@playwright/test';
 *   import { createHostPlaywrightConfig } from './ui-components/tooling/playwright.mjs';
 *
 *   export default defineConfig(
 *     createHostPlaywrightConfig({
 *       port: 5317,
 *       projects: ['desktop', 'tablet', 'mobile'],
 *       webServer: {
 *         command: 'pnpm exec vite --port 5317 --strictPort --host 127.0.0.1',
 *         reuseExistingServer: false,
 *       },
 *     }),
 *   );
 *
 * Spec usage:
 *   import { expectNoHorizontalScroll, expectMinTouchTarget,
 *     expectNoSeriousAxe, screenshot } from '../ui-components/tooling/playwright.mjs';
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const VIEWPORT_PRESETS = {
  desktop: {
    name: 'chromium-desktop',
    use: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  },
  tablet: {
    name: 'chromium-tablet-768',
    use: { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1 },
  },
  mobile: {
    name: 'chromium-mobile-320',
    use: {
      viewport: { width: 320, height: 568 },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
    },
  },
};

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Recursive merge: plain objects merge, arrays and scalars are replaced. */
function mergeConfig(base, override) {
  const merged = { ...base };
  for (const [key, value] of Object.entries(override)) {
    merged[key] =
      isPlainObject(value) && isPlainObject(merged[key]) ? mergeConfig(merged[key], value) : value;
  }
  return merged;
}

function normalizeBasePath(basePath) {
  if (typeof basePath !== 'string') throw new TypeError('basePath must be a string');
  const trimmed = basePath.replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

/**
 * Build a host Playwright config object.
 *
 * @param {object} [options]
 * @param {string} [options.baseURL] Full origin (plus base path) override.
 * @param {number} [options.port] Dev/preview server port; used when baseURL is absent.
 * @param {string} [options.host] Server host for the generated baseURL (default 127.0.0.1).
 * @param {string} [options.basePath] Vite base path for the generated baseURL (default /).
 * @param {{ command: string, url?: string, reuseExistingServer?: boolean, timeout?: number }} [options.webServer]
 *   webServer block; url defaults to baseURL, reuseExistingServer to !CI, timeout to 60s.
 * @param {Array<'desktop' | 'tablet' | 'mobile' | { name: string, use: object }>} [options.projects]
 *   Named viewport presets or custom project objects, in order (default desktop + mobile).
 * @param {string} [options.testDir] Default './e2e'.
 * @param {string} [options.outputDir] Default 'test-results'.
 * @param {string | unknown[]} [options.reporter] Default 'list'.
 * @param {number} [options.retries] Default 0.
 * @param {number} [options.timeout] Per-test timeout; omitted when undefined.
 * @param {number} [options.expectTimeout] expect timeout (default 10_000).
 * @param {boolean} [options.fullyParallel] Default false.
 * @param {boolean} [options.forbidOnly] Default Boolean(process.env.CI).
 * @param {Record<string, unknown>} [options.use] Extra use options (merged over the shared defaults).
 * @param {Record<string, unknown>} [options.overrides] Last-word config overrides (recursive merge).
 * @returns {Record<string, unknown>} A plain config object for defineConfig(...).
 */
export function createHostPlaywrightConfig({
  baseURL,
  port,
  host = '127.0.0.1',
  basePath = '/',
  webServer,
  projects = ['desktop', 'mobile'],
  testDir = './e2e',
  outputDir = 'test-results',
  reporter = 'list',
  retries = 0,
  timeout,
  expectTimeout = 10_000,
  fullyParallel = false,
  forbidOnly = Boolean(process.env.CI),
  use = {},
  overrides = {},
} = {}) {
  if (baseURL === undefined) {
    if (port === undefined) {
      throw new TypeError('createHostPlaywrightConfig: pass baseURL or port.');
    }
    baseURL = `http://${host}:${port}${normalizeBasePath(basePath)}`;
  }
  if (!Array.isArray(projects)) {
    throw new TypeError('createHostPlaywrightConfig: projects must be an array.');
  }

  const resolvedProjects = projects.map((project) => {
    if (typeof project !== 'string') return project;
    const preset = VIEWPORT_PRESETS[project];
    if (!preset) {
      throw new TypeError(
        `createHostPlaywrightConfig: unknown project preset '${project}' (desktop, tablet, mobile).`,
      );
    }
    return { name: preset.name, use: { ...preset.use } };
  });

  const config = {
    testDir,
    fullyParallel,
    forbidOnly,
    retries,
    reporter,
    outputDir,
    expect: { timeout: expectTimeout },
    use: {
      baseURL,
      deviceScaleFactor: 1,
      locale: 'en-US',
      timezoneId: 'UTC',
      reducedMotion: 'reduce',
      trace: 'retain-on-failure',
      screenshot: 'only-on-failure',
      ...use,
    },
    projects: resolvedProjects,
  };
  if (timeout !== undefined) config.timeout = timeout;
  if (webServer !== undefined) {
    if (!isPlainObject(webServer) || typeof webServer.command !== 'string' || !webServer.command) {
      throw new TypeError(
        'createHostPlaywrightConfig: webServer.command is required when webServer is given.',
      );
    }
    // Keep every host webServer field (cwd, env, stdout, gracefulShutdown,
    // ...) and only fill the shared defaults the host omitted.
    const defined = Object.fromEntries(
      Object.entries(webServer).filter(([, value]) => value !== undefined),
    );
    config.webServer = {
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      ...defined,
    };
  }
  return mergeConfig(config, overrides);
}

/**
 * Fail unless the page (or one selector inside it) fits horizontally.
 *
 * @param {object} page Playwright Page (structurally typed).
 * @param {object} [options]
 * @param {string} [options.label] Name used in the failure message.
 * @param {number} [options.tolerance] Allowed overflow in px (default 0).
 * @param {string} [options.selector] Element to measure instead of documentElement.
 * @param {number} [options.maxWidth] Optional hard cap for scrollWidth.
 * @returns {Promise<{ scrollWidth: number, clientWidth: number }>}
 *
 * Measures documentElement.clientWidth (which excludes the vertical
 * scrollbar) instead of window.innerWidth, the host copies' choice: it is
 * stricter and closer to the usable viewport. Pass tolerance to allow the
 * old innerWidth slack.
 */
export async function expectNoHorizontalScroll(
  page,
  { label = 'page', tolerance = 0, selector, maxWidth } = {},
) {
  const metrics = await page.evaluate(
    ({ selector }) => {
      const element = selector ? document.querySelector(selector) : document.documentElement;
      if (!element) return null;
      return { scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
    },
    { selector: selector ?? null },
  );
  if (!metrics) throw new Error(`${label}: no element matches ${selector}`);
  if (metrics.scrollWidth > metrics.clientWidth + tolerance) {
    throw new Error(
      `${label} scrolls horizontally: scrollWidth ${metrics.scrollWidth} > ` +
        `clientWidth ${metrics.clientWidth} (tolerance ${tolerance}px)`,
    );
  }
  if (maxWidth !== undefined && metrics.scrollWidth > maxWidth) {
    throw new Error(`${label} is wider than ${maxWidth}px: scrollWidth ${metrics.scrollWidth}`);
  }
  return metrics;
}

/**
 * Fail unless the locator is at least `minHeight` px tall (default 44px, the
 * ui-components --size-control-touch token).
 *
 * @param {object} locator Playwright Locator (boundingBox only).
 * @param {object} [options]
 * @param {string} [options.label] Name used in failure messages.
 * @param {number} [options.minHeight] Minimum height in px (default 44).
 * @returns {Promise<{ x: number, y: number, width: number, height: number }>}
 */
export async function expectMinTouchTarget(locator, { label = 'locator', minHeight = 44 } = {}) {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`${label} has no bounding box (not visible?)`);
  if (box.height < minHeight) {
    throw new Error(`${label} is ${box.height}px tall, below the ${minHeight}px touch target`);
  }
  return box;
}

/**
 * Resolve axe-core's browser bundle from node_modules without requiring it in
 * this package: the caller's tree must have it (all five hosts do).
 *
 * @param {object} [options]
 * @param {string} [options.cwd] Directory whose node_modules is searched (default process.cwd()).
 * @returns {string} Absolute path to axe.min.js.
 */
export function resolveAxePath({ cwd = process.cwd() } = {}) {
  const candidate = join(cwd, 'node_modules', 'axe-core', 'axe.min.js');
  if (existsSync(candidate)) return candidate;
  // pnpm workspace: axe-core may be hoisted to an ancestor node_modules.
  // Node resolution is a builtin capability, so this adds no dependency.
  try {
    return createRequire(join(cwd, 'package.json')).resolve('axe-core/axe.min.js');
  } catch {
    throw new Error(
      `axe-core not found from ${cwd}; install it in the host or pass axePath/axeSource.`,
    );
  }
}

/**
 * Inject axe and fail on serious/critical violations (moderate and below are
 * ignored, matching the fleet gate).
 *
 * @param {object} page Playwright Page.
 * @param {object} [options]
 * @param {string} [options.axePath] axe.min.js path (default resolveAxePath()).
 * @param {string} [options.axeSource] Inline axe source; wins over axePath.
 * @param {string[]} [options.exclude] Violation ids to ignore (document each one).
 * @param {string} [options.context] CSS selector limiting the axe run (default document).
 * @returns {Promise<Array<{ id: string, impact: string | null, help: string, nodes: string[] }>>}
 */
export async function expectNoSeriousAxe(page, { axePath, axeSource, exclude = [], context } = {}) {
  const source = axeSource ?? readFileSync(axePath ?? resolveAxePath(), 'utf8');
  await page.addScriptTag({ content: source });
  const violations = await page.evaluate(
    async ({ exclude, context }) => {
      const axe = window.axe;
      if (!axe) throw new Error('axe not injected');
      const target = context ? document.querySelector(context) : document;
      if (!target) throw new Error(`no element matches ${context}`);
      const results = await axe.run(target, { resultTypes: ['violations'] });
      return results.violations
        .filter(
          (violation) =>
            (violation.impact === 'serious' || violation.impact === 'critical') &&
            !exclude.includes(violation.id),
        )
        .map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          help: violation.help,
          nodes: violation.nodes.map((node) => node.target.join(' ')),
        }));
    },
    { exclude, context: context ?? null },
  );
  if (violations.length > 0) {
    throw new Error(
      `axe found ${violations.length} serious/critical violation(s): ` +
        JSON.stringify(violations, null, 2),
    );
  }
  return violations;
}

/**
 * Save a full-page screenshot under a gitignored evidence dir, creating it.
 *
 * @param {object} page Playwright Page.
 * @param {string} name File stem; unsafe characters become '-'.
 * @param {object} [options]
 * @param {string} [options.dir] Output dir relative to cwd (default test-results/320).
 * @param {boolean} [options.fullPage] Default true.
 * @param {string} [options.cwd] Base dir for options.dir (default process.cwd()).
 * @returns {Promise<string>} The written file path.
 */
export async function screenshot(
  page,
  name,
  { dir = 'test-results/320', fullPage = true, cwd = process.cwd() } = {},
) {
  const safeName = String(name)
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!safeName) throw new Error('screenshot: name must contain a safe character');
  const targetDir = resolve(cwd, dir);
  mkdirSync(targetDir, { recursive: true });
  const target = join(targetDir, `${safeName}.png`);
  await page.screenshot({ path: target, fullPage });
  return target;
}

export { VIEWPORT_PRESETS };
