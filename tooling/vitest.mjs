/**
 * Host Vitest fragment for apps testing against ui-components source.
 *
 * The fragment mirrors the resolve shape of tooling/host-vite.mjs (peer
 * dedupe plus the '@ui' alias) so tests resolve the library exactly as
 * the app build does, instead of each host hand-copying a second scheme
 * into vitest.config.ts. Hosts keep owning defineConfig, the react
 * plugin, setup files, coverage thresholds and any other test options;
 * everything host-specific arrives via the options below and is merged
 * into the fragment's 'test' block last.
 *
 * Host usage (from web/vitest.config.ts, consuming this repo as a submodule):
 *   import react from '@vitejs/plugin-react';
 *   import { defineConfig } from 'vitest/config';
 *   import { createHostVitestConfig } from './ui-components/tooling/vitest.mjs';
 *
 *   export default defineConfig(
 *     createHostVitestConfig({
 *       plugins: [react()],
 *       aliasStyle: 'regex', // match vite.config.ts; omit for the prefix form
 *       // peerDedupe: false, // for hosts whose vitest config omits dedupe
 *       test: { globals: true }, // example host override
 *     }),
 *   );
 *
 * Defaults mirror the majority host vitest config: jsdom environment,
 * './src/test/setup.ts' setup file, the src test-file glob include,
 * restoreMocks and clearMocks on. 'uiSource' and 'nodeModulesDir'
 * default relative to this file exactly as in tooling/host-vite.mjs
 * (../src, and ../../node_modules for the submodule layout); pass them
 * explicitly when the layout differs. Path arguments should be absolute
 * (as produced by fileURLToPath).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dedupeResolveConfig } from './dedupe.mjs';

const toolingDir = dirname(fileURLToPath(import.meta.url));
const DEFAULT_UI_SOURCE = join(toolingDir, '..', 'src');
const DEFAULT_NODE_MODULES_DIR = join(toolingDir, '..', '..', 'node_modules');

function uiAliasEntries(uiSource, aliasStyle) {
  if (aliasStyle === 'regex') {
    return [
      { find: /^@ui$/, replacement: `${uiSource}/index.ts` },
      { find: /^@ui\//, replacement: `${uiSource}/` },
    ];
  }
  return [{ find: '@ui', replacement: uiSource }];
}

/**
 * @param {object} [options]
 * @param {unknown[]} [options.plugins] Plugins (typically [react()]).
 * @param {string} [options.uiSource] Absolute path to the ui-components src
 *   directory. Defaults to ../src relative to this file.
 * @param {string} [options.nodeModulesDir] Absolute host node_modules for
 *   the peer-dedupe aliases. Defaults to ../../node_modules relative to
 *   this file (the host's node_modules in the submodule layout).
 * @param {'prefix' | 'regex'} [options.aliasStyle] '@ui' alias shape,
 *   matching vite.config.ts. Default 'prefix'.
 * @param {boolean} [options.peerDedupe] Include the peer-dedupe resolve
 *   fragment (default true; pass false for hosts whose vitest config
 *   defines only the '@ui' alias).
 * @param {string | string[]} [options.setupFiles] Test setup file(s).
 *   Default './src/test/setup.ts'.
 * @param {string[]} [options.include] Test file globs. Default is the
 *   src test-file glob (any .test.ts/.test.tsx file under src/).
 * @param {Record<string, unknown>} [options.test] Host test options
 *   merged last into the fragment's 'test' block (globals, coverage,
 *   environment, ...).
 * @returns {{ plugins: unknown[], resolve: object, test: object }} A
 *   Vitest config fragment for defineConfig(...) from 'vitest/config'.
 */
export function createHostVitestConfig({
  plugins = [],
  uiSource = DEFAULT_UI_SOURCE,
  nodeModulesDir = DEFAULT_NODE_MODULES_DIR,
  aliasStyle = 'prefix',
  peerDedupe = true,
  setupFiles = './src/test/setup.ts',
  include = ['src/**/*.test.{ts,tsx}'],
  test: testOverrides = {},
} = {}) {
  if (aliasStyle !== 'prefix' && aliasStyle !== 'regex') {
    throw new TypeError("createHostVitestConfig: aliasStyle must be 'prefix' or 'regex'.");
  }
  if (!Array.isArray(plugins)) {
    throw new TypeError('createHostVitestConfig: plugins must be an array.');
  }

  const alias = [];
  const resolve = {};
  if (peerDedupe) {
    const peerResolve = dedupeResolveConfig(nodeModulesDir);
    resolve.dedupe = peerResolve.dedupe;
    alias.push(...peerResolve.alias);
  }
  alias.push(...uiAliasEntries(uiSource, aliasStyle));
  resolve.alias = alias;

  return {
    plugins: [...plugins],
    resolve,
    test: {
      environment: 'jsdom',
      setupFiles: Array.isArray(setupFiles) ? [...setupFiles] : [setupFiles],
      include: [...include],
      restoreMocks: true,
      clearMocks: true,
      ...testOverrides,
    },
  };
}

export default createHostVitestConfig;
