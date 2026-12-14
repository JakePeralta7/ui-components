/**
 * Host Vite config factory for apps compiling ui-components source.
 *
 * Single implementation of the config shell the five hosts previously
 * copy-pasted into vite.config.ts: shared-icons + theme-init plugins,
 * peer dedupe aliases (tooling/dedupe.mjs), the '@ui' alias into the
 * submodule source, dev-server proxy, and the dist build defaults.
 * Hosts keep owning the plugins only they install (react, tailwindcss)
 * and pass them in via 'plugins' / 'extraPlugins', in their order.
 *
 * Host usage (from web/vite.config.ts, consuming this repo as a submodule):
 *   import { fileURLToPath } from 'node:url';
 *   import tailwindcss from '@tailwindcss/vite';
 *   import react from '@vitejs/plugin-react';
 *   import { defineConfig, mergeConfig } from 'vite';
 *   import { createHostViteConfig } from './ui-components/tooling/host-vite.mjs';
 *
 *   const webDir = (p) => fileURLToPath(new URL(p, import.meta.url));
 *   export default defineConfig(
 *     createHostViteConfig({
 *       base: '/',
 *       iconsDir: webDir('./icons'),
 *       publicDir: webDir('./public'),
 *       theme: { storageKey: 'ui-components:theme' },
 *       proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true } },
 *       server: { port: 5173, host: '127.0.0.1' },
 *       plugins: [react(), tailwindcss()],
 *     }),
 *   );
 *
 * Known host special cases, parameterized instead of forked:
 * - Gateway fs.allow: pass server: { fs: { allow: [repoRoot] } } (absolute
 *   path computed in the host config); gateway also passes
 *   publicDir: false and theme: { storageKey: 'mcp-gateway:theme' } (the
 *   documented legacy-key exception; do not rename that key).
 * - Ampy3 env proxy: the factory never reads env itself. Resolve the
 *   target in the host config (loadEnv(mode, process.cwd(), '')) and pass
 *   proxyTarget: env.VITE_PROXY_TARGET || 'http://localhost:8000', or a
 *   full proxy map. Ampy3's theme.js handling is theme: { fileName:
 *   'theme.js' } so its existing <script src="/theme.js"> tag is kept.
 * - Proxy targets: static maps go in 'proxy' (verbatim, multi-path maps
 *   such as Plogger's '/api' + '/ws' included); a single '/api' target may
 *   use the proxyTarget shorthand (changeOrigin: true).
 *
 * Legacy overrides follow the Vite mergeConfig idiom: pass 'overrides'
 * together with the host's own mergeConfig imported from 'vite'
 * (mergeConfig(config, overrides), object form). The factory imports no
 * build dependencies itself (same rule as dedupe.mjs), so mergeConfig is
 * injected; without it a small built-in merge applies instead. Note the
 * mergeConfig limitation, mirrored by the built-in merge: merging is
 * object-form only and null/undefined override values cannot clear a
 * factory default back to unset -- omit the option at the factory call
 * instead (for example publicDir: false is a factory option, not an
 * override).
 *
 * Plugin order is normalized to shared-icons, theme-init, then the
 * host's plugins/extraPlugins in the order given. Gateway previously
 * listed theme-init before shared-icons; the two plugins emit disjoint
 * files, so the swap has no observable effect.
 *
 * 'uiSource' defaults to ../src relative to this file (correct both in
 * this repo and in a web/ui-components submodule). 'nodeModulesDir'
 * defaults to ../../node_modules relative to this file, which is the
 * host's node_modules in the submodule layout
 * (web/ui-components/tooling -> web/node_modules); pass it explicitly
 * when the layout differs (for example when testing from this repo).
 * Path arguments should be absolute (as produced by fileURLToPath).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dedupeResolveConfig } from './dedupe.mjs';
import { sharedIconsPlugin } from './shared-icons.mjs';
import { themeInitPlugin } from './theme-init.mjs';

const toolingDir = dirname(fileURLToPath(import.meta.url));
const DEFAULT_UI_SOURCE = join(toolingDir, '..', 'src');
const DEFAULT_NODE_MODULES_DIR = join(toolingDir, '..', '..', 'node_modules');

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Built-in merge for 'overrides' when the host does not inject Vite's
 * mergeConfig: plain objects merge recursively, arrays concatenate (the
 * mergeConfig behaviour for plugins/alias/dedupe), everything else is
 * replaced by the override. undefined override values are skipped, so
 * they cannot clear a factory default (see the header note).
 */
function manualMerge(baseConfig, overrideConfig) {
  const merged = { ...baseConfig };
  for (const [key, value] of Object.entries(overrideConfig)) {
    if (value === undefined) continue;
    const current = merged[key];
    if (Array.isArray(value) && Array.isArray(current)) {
      merged[key] = [...current, ...value];
    } else if (isPlainObject(value) && isPlainObject(current)) {
      merged[key] = manualMerge(current, value);
    } else {
      merged[key] = value;
    }
  }
  return merged;
}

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
 * @param {string} [options.base] Vite base ('/' or '/ui/'). Omitted when
 *   undefined (Vite default '/'); also passed to the shared-icons plugin.
 * @param {string} options.iconsDir Absolute path to the icons submodule root.
 * @param {string | false} [options.publicDir] Absolute host public dir passed
 *   to the shared-icons plugin (local files win over icons). false also sets
 *   the top-level Vite publicDir to false (gateway shape); a string leaves
 *   the top-level option unset, i.e. Vite's default 'public' directory,
 *   which is what an explicit 'public' setting resolves to anyway.
 * @param {{ storageKey?: string, defaultTheme?: string, fileName?: string } | false | null} [options.theme]
 *   Forwarded to themeInitPlugin; omitted/null uses its defaults (storage
 *   key 'ui-components:theme', file 'theme-init.js'); false disables the
 *   theme plugin entirely.
 * @param {Record<string, unknown>} [options.proxy] server.proxy map, verbatim.
 * @param {string} [options.proxyTarget] Single '/api' proxy target
 *   ({ target, changeOrigin: true }); ignored when 'proxy' is given.
 * @param {Record<string, unknown>} [options.server] Extra server options
 *   (port, host, fs.allow, ...), shallow-merged under proxy/proxyTarget.
 * @param {Record<string, unknown>} [options.build] Build options merged over
 *   the defaults { outDir: 'dist', sourcemap: false }.
 * @param {unknown[]} [options.plugins] Host framework plugins (react,
 *   tailwindcss, ...) in host order, after the shared plugins.
 * @param {unknown[]} [options.extraPlugins] Additional plugins appended last.
 * @param {'prefix' | 'regex'} [options.aliasStyle] '@ui' alias shape:
 *   'prefix' ({ find: '@ui', replacement: uiSource }) or 'regex'
 *   (/^@ui$/ -> index.ts plus /^@ui\// -> uiSource/). Default 'prefix'.
 * @param {string} [options.uiSource] Absolute path to the ui-components src
 *   directory. Defaults to ../src relative to this file.
 * @param {string} [options.nodeModulesDir] Absolute host node_modules for
 *   the peer-dedupe aliases. Defaults to ../../node_modules relative to
 *   this file (the host's node_modules in the submodule layout).
 * @param {boolean} [options.dedupe] Include peer dedupe (default true).
 * @param {Record<string, unknown>} [options.overrides] Config merged over
 *   the factory result (see the header mergeConfig note).
 * @param {(base: object, override: object) => object} [options.mergeConfig]
 *   Host-injected Vite mergeConfig used to apply 'overrides'.
 * @returns {Record<string, unknown>} A plain Vite config object, suitable
 *   for defineConfig(...) or for mergeConfig(base, thisResult).
 */
export function createHostViteConfig({
  base,
  iconsDir,
  publicDir,
  theme,
  proxy,
  proxyTarget,
  server: serverOptions,
  build: buildOptions,
  plugins = [],
  extraPlugins = [],
  aliasStyle = 'prefix',
  uiSource = DEFAULT_UI_SOURCE,
  nodeModulesDir = DEFAULT_NODE_MODULES_DIR,
  dedupe = true,
  overrides,
  mergeConfig,
} = {}) {
  if (!iconsDir || typeof iconsDir !== 'string') {
    throw new TypeError(
      'createHostViteConfig: iconsDir (absolute path to the icons submodule root) is required.',
    );
  }
  if (publicDir !== undefined && publicDir !== false && typeof publicDir !== 'string') {
    throw new TypeError('createHostViteConfig: publicDir must be a string path or false.');
  }
  if (aliasStyle !== 'prefix' && aliasStyle !== 'regex') {
    throw new TypeError("createHostViteConfig: aliasStyle must be 'prefix' or 'regex'.");
  }
  if (proxy !== undefined && !isPlainObject(proxy)) {
    throw new TypeError('createHostViteConfig: proxy must be a server.proxy object map.');
  }
  if (proxyTarget !== undefined && typeof proxyTarget !== 'string') {
    throw new TypeError('createHostViteConfig: proxyTarget must be a string URL.');
  }
  if (!Array.isArray(plugins) || !Array.isArray(extraPlugins)) {
    throw new TypeError('createHostViteConfig: plugins and extraPlugins must be arrays.');
  }
  if (mergeConfig !== undefined && typeof mergeConfig !== 'function') {
    throw new TypeError('createHostViteConfig: mergeConfig must be a function when given.');
  }

  const config = {};
  if (base !== undefined) config.base = base;

  const pluginList = [sharedIconsPlugin({ iconsDir, publicDir, base })];
  if (theme !== false && theme !== null) {
    pluginList.push(themeInitPlugin(theme ?? {}));
  }
  pluginList.push(...plugins, ...extraPlugins);
  config.plugins = pluginList;

  if (publicDir === false) config.publicDir = false;

  const alias = [];
  if (dedupe) {
    const peerResolve = dedupeResolveConfig(nodeModulesDir);
    config.resolve = { dedupe: peerResolve.dedupe, alias };
    alias.push(...peerResolve.alias);
  } else {
    config.resolve = { alias };
  }
  alias.push(...uiAliasEntries(uiSource, aliasStyle));

  const server = { ...serverOptions };
  if (proxy !== undefined) {
    server.proxy = proxy;
  } else if (proxyTarget !== undefined) {
    server.proxy = { '/api': { target: proxyTarget, changeOrigin: true } };
  }
  if (Object.keys(server).length > 0) config.server = server;

  config.build = { outDir: 'dist', sourcemap: false, ...buildOptions };

  if (overrides !== undefined) {
    return mergeConfig ? mergeConfig(config, overrides) : manualMerge(config, overrides);
  }
  return config;
}

export default createHostViteConfig;
