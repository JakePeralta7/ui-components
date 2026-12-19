import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * Consumer-level type probe: tooling.d.ts is not part of this repo's
 * tsconfig (hosts include it), so the declaration is compiled here against
 * the real @playwright/test Page type. A declaration that rejects Page
 * (the EAB-46 review finding) fails this test.
 */
const toolingDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(toolingDir, '..');
const tscPath = path.join(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc');
const playwrightTypes = path.join(repoRoot, 'node_modules', '@playwright', 'test');
const declarations = path.join(toolingDir, 'tooling.d.ts').split(path.sep).join('/');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const CONSUMER = `import { defineConfig, type Locator, type Page } from '@playwright/test';
import {
  createHostPlaywrightConfig,
  expectMinTouchTarget,
  expectNoHorizontalScroll,
  expectNoSeriousAxe,
  screenshot,
} from '../tooling/playwright.mjs';

declare const page: Page;
declare const locator: Locator;

export async function probe() {
  await expectNoHorizontalScroll(page);
  await expectNoHorizontalScroll(page, { selector: 'main', tolerance: 1, maxWidth: 320 });
  await expectMinTouchTarget(locator, { minHeight: 44 });
  await expectNoSeriousAxe(page, { axeSource: 'x', exclude: ['region'] });
  await screenshot(page, 'home', { dir: 'test-results/320' });
}

export default defineConfig(
  createHostPlaywrightConfig({ port: 5317, projects: ['desktop', 'mobile'] }),
);
`;

describe('tooling.d.ts consumer probe', () => {
  it('accepts the real Playwright Page for every helper under strict TS', {
    timeout: 60_000,
  }, () => {
    const dir = mkdtempSync(path.join(repoRoot, '.probe-eab46-types-'));
    tempDirs.push(dir);
    writeFileSync(path.join(dir, 'consumer.ts'), CONSUMER);
    const playwrightPath = path.relative(dir, playwrightTypes).split(path.sep).join('/');
    writeFileSync(
      path.join(dir, 'tsconfig.json'),
      JSON.stringify(
        {
          compilerOptions: {
            strict: true,
            noEmit: true,
            target: 'ES2022',
            lib: ['ES2022', 'DOM', 'DOM.Iterable'],
            module: 'ESNext',
            moduleResolution: 'Bundler',
            skipLibCheck: true,
            types: [],
            paths: {
              '@playwright/test': [
                playwrightPath.startsWith('.') ? playwrightPath : `./${playwrightPath}`,
              ],
            },
          },
          files: ['consumer.ts', declarations],
        },
        null,
        2,
      ),
    );
    const run = spawnSync(process.execPath, [tscPath, '-p', path.join(dir, 'tsconfig.json')], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(run.status, `${run.stdout}\n${run.stderr}`).toBe(0);
  });
});
