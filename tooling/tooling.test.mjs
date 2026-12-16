import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { themeInitScript } from '../src/theme-init.ts';
import { dedupeResolveConfig, PEER_DEDUPE } from './dedupe.mjs';
import { createHostViteConfig } from './host-vite.mjs';
import { sharedIconsPlugin } from './shared-icons.mjs';
import { themeInitPlugin } from './theme-init.mjs';
import { createHostVitestConfig } from './vitest.mjs';

function fakeDevHandler(plugin) {
  let handler;
  plugin.configureServer({
    middlewares: {
      use(fn) {
        handler = fn;
      },
    },
  });
  return (url) => {
    const res = { headers: {}, body: undefined };
    res.setHeader = (name, value) => {
      res.headers[name] = value;
    };
    res.end = (body) => {
      res.body = body;
    };
    let nextCalled = false;
    handler({ url }, res, () => {
      nextCalled = true;
    });
    return { res, nextCalled };
  };
}

function emittedFiles(plugin) {
  const files = [];
  plugin.generateBundle.call({
    emitFile(file) {
      files.push(file);
    },
  });
  return files;
}

describe('sharedIconsPlugin', () => {
  let iconsDir;
  let publicDir;
  const tempDirs = [];

  beforeEach(() => {
    const root = mkdtempSync(join(tmpdir(), 'ui-tooling-icons-'));
    tempDirs.push(root);
    iconsDir = join(root, 'icons');
    publicDir = join(root, 'public');
    mkdirSync(join(iconsDir, 'nested'), { recursive: true });
    mkdirSync(publicDir, { recursive: true });
    writeFileSync(join(iconsDir, 'alpha.svg'), '<svg>alpha</svg>');
    writeFileSync(join(iconsDir, 'favicon.svg'), '<svg>icons favicon</svg>');
    writeFileSync(join(iconsDir, 'README.md'), 'not an icon');
    writeFileSync(join(iconsDir, 'nested', 'inner.svg'), '<svg>nested</svg>');
    writeFileSync(join(publicDir, 'favicon.svg'), '<svg>local favicon</svg>');
  });

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  it("serves icons under base '/ui/' and lets local public files win in dev", () => {
    const run = fakeDevHandler(sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' }));

    const alpha = run('/ui/alpha.svg');
    expect(alpha.nextCalled).toBe(false);
    expect(alpha.res.headers['Content-Type']).toBe('image/svg+xml');
    expect(alpha.res.body.toString()).toBe('<svg>alpha</svg>');

    const local = run('/ui/favicon.svg');
    expect(local.nextCalled).toBe(true);
    expect(local.res.body).toBeUndefined();
  });

  it('ignores requests outside the base, nested paths, and missing icons', () => {
    const run = fakeDevHandler(sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' }));
    expect(run('/alpha.svg').nextCalled).toBe(true);
    expect(run('/ui/nested/inner.svg').nextCalled).toBe(true);
    expect(run('/ui/missing.svg').nextCalled).toBe(true);
    expect(run('/ui/alpha.svg?v=2').nextCalled).toBe(false);
  });

  it("serves from the root when base is '/'", () => {
    const run = fakeDevHandler(sharedIconsPlugin({ iconsDir, publicDir, base: '/' }));
    expect(run('/alpha.svg').res.body.toString()).toBe('<svg>alpha</svg>');
  });

  it('serves the icons favicon when publicDir is false', () => {
    const run = fakeDevHandler(sharedIconsPlugin({ iconsDir, publicDir: false, base: '/' }));
    expect(run('/favicon.svg').res.body.toString()).toBe('<svg>icons favicon</svg>');
  });

  it('emits only top-level SVGs without a local public override', () => {
    const files = emittedFiles(sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' }));
    expect(files).toEqual([
      { type: 'asset', fileName: 'alpha.svg', source: Buffer.from('<svg>alpha</svg>') },
    ]);
  });

  it('prefers the resolved Vite base over the base option', () => {
    const plugin = sharedIconsPlugin({ iconsDir, publicDir });
    plugin.configResolved({ base: '/ui/' });
    const run = fakeDevHandler(plugin);
    expect(run('/ui/alpha.svg').nextCalled).toBe(false);
    expect(run('/alpha.svg').nextCalled).toBe(true);
  });

  it('requires iconsDir and fails clearly when it cannot be read', () => {
    expect(() => sharedIconsPlugin({})).toThrow(TypeError);
    const plugin = sharedIconsPlugin({ iconsDir: join(publicDir, 'does-not-exist') });
    expect(() => emittedFiles(plugin)).toThrow(/cannot read iconsDir/);
  });

  it('serves manifest ∩ on-disk when a manifest is present, ignoring rows without files', () => {
    writeFileSync(join(iconsDir, 'beta.svg'), '<svg>beta</svg>');
    writeFileSync(
      join(iconsDir, 'icons.manifest.json'),
      JSON.stringify({
        version: 1,
        icons: [{ filename: 'alpha.svg' }, { filename: 'ghost.svg' }],
      }),
    );

    const files = emittedFiles(sharedIconsPlugin({ iconsDir, publicDir: false, base: '/ui/' }));
    expect(files.map((file) => file.fileName)).toEqual(['alpha.svg']);

    const run = fakeDevHandler(sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' }));
    const alpha = run('/ui/alpha.svg');
    expect(alpha.nextCalled).toBe(false);
    expect(alpha.res.body.toString()).toBe('<svg>alpha</svg>');
    // On disk but not in the manifest: not served.
    const beta = run('/ui/beta.svg');
    expect(beta.nextCalled).toBe(true);
    expect(beta.res.body).toBeUndefined();
    // In the manifest but not on disk: falls through like a missing icon.
    expect(run('/ui/ghost.svg').nextCalled).toBe(true);
  });

  it('resolves the same set with a full manifest as with the directory scan', () => {
    writeFileSync(
      join(iconsDir, 'icons.manifest.json'),
      JSON.stringify({
        version: 1,
        icons: [{ filename: 'alpha.svg' }, { filename: 'favicon.svg' }],
      }),
    );
    const withManifest = emittedFiles(
      sharedIconsPlugin({ iconsDir, publicDir: false, base: '/ui/' }),
    ).map((file) => file.fileName);
    rmSync(join(iconsDir, 'icons.manifest.json'));
    const withoutManifest = emittedFiles(
      sharedIconsPlugin({ iconsDir, publicDir: false, base: '/ui/' }),
    ).map((file) => file.fileName);
    expect(withManifest).toEqual(withoutManifest);
  });

  it('fails loudly on a malformed manifest instead of falling back to the scan', () => {
    writeFileSync(join(iconsDir, 'icons.manifest.json'), '{not json');
    expect(() => emittedFiles(sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' }))).toThrow(
      /cannot parse icons manifest/,
    );

    writeFileSync(join(iconsDir, 'icons.manifest.json'), '{"icons": "nope"}');
    expect(() => emittedFiles(sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' }))).toThrow(
      /must be an object with an "icons" list/,
    );

    const run = fakeDevHandler(sharedIconsPlugin({ iconsDir, publicDir, base: '/ui/' }));
    const result = run('/ui/alpha.svg');
    expect(result.nextCalled).toBe(true);
    expect(result.res.body).toBeUndefined();
  });
});

describe('themeInitPlugin', () => {
  it('emits the library themeInitScript body for the configured storage key', () => {
    const files = emittedFiles(themeInitPlugin({ storageKey: 'mcp-gateway:theme' }));
    expect(files).toEqual([
      {
        type: 'asset',
        fileName: 'theme-init.js',
        source: themeInitScript({ storageKey: 'mcp-gateway:theme' }),
      },
    ]);
    expect(files[0].source).toContain('mcp-gateway:theme');
  });

  it('uses the library default storage key when none is configured', () => {
    const files = emittedFiles(themeInitPlugin());
    expect(files[0].source).toBe(themeInitScript());
  });

  it('replaces the legacy placeholder with the external script tag', () => {
    const plugin = themeInitPlugin({ storageKey: 'mcp-gateway:theme' });
    const html = '<html><head><title>x</title><!-- theme-init --></head><body></body></html>';
    const result = plugin.transformIndexHtml(html);
    expect(result).toContain('<script src="/theme-init.js"></script>');
    expect(result).not.toContain('<!-- theme-init -->');
    expect(result).not.toContain('localStorage');
  });

  it('injects before module scripts when there is no placeholder', () => {
    const plugin = themeInitPlugin({ storageKey: 'fixture:theme' });
    plugin.configResolved({ base: '/ui/' });
    const html =
      '<html><head><title>x</title></head><body><div id="root"></div>' +
      '<script type="module" src="/src/main.js"></script></body></html>';
    const result = plugin.transformIndexHtml(html);
    const tagIndex = result.indexOf('<script src="/ui/theme-init.js"></script>');
    expect(tagIndex).toBeGreaterThan(-1);
    expect(tagIndex).toBeLessThan(result.indexOf('</head>'));
    expect(tagIndex).toBeLessThan(result.indexOf('<script type="module"'));
  });

  it('injects before a module script located in <head>', () => {
    const plugin = themeInitPlugin({});
    const html =
      '<html><head><script type="module" src="/src/main.js"></script></head><body></body></html>';
    const result = plugin.transformIndexHtml(html);
    expect(result.indexOf('<script src="/theme-init.js">')).toBeLessThan(
      result.indexOf('<script type="module"'),
    );
  });

  it('does not duplicate the tag when index.html already loads the emitted file', () => {
    const plugin = themeInitPlugin({});
    const html =
      '<html><head><script src="%BASE_URL%theme-init.js"></script></head><body></body></html>';
    expect(plugin.transformIndexHtml(html)).toBe(html);
  });

  it('serves the script in dev at the resolved base and passes other paths through', () => {
    const plugin = themeInitPlugin({ storageKey: 'fixture:theme' });
    plugin.configResolved({ base: '/ui/' });
    const run = fakeDevHandler(plugin);

    const served = run('/ui/theme-init.js');
    expect(served.nextCalled).toBe(false);
    expect(served.res.headers['Content-Type']).toBe('application/javascript');
    expect(served.res.body).toBe(themeInitScript({ storageKey: 'fixture:theme' }));
    expect(run('/ui/other.js').nextCalled).toBe(true);
  });

  it('honours a custom fileName', () => {
    const files = emittedFiles(themeInitPlugin({ fileName: 'theme.js' }));
    expect(files[0].fileName).toBe('theme.js');
    const plugin = themeInitPlugin({ fileName: 'theme.js' });
    expect(plugin.transformIndexHtml('<head></head>')).toContain(
      '<script src="/theme.js"></script>',
    );
  });

  it('rejects an empty fileName', () => {
    expect(() => themeInitPlugin({ fileName: '' })).toThrow(TypeError);
  });

  it('keeps the dependency-free tooling copy in parity with src/theme-init.ts', () => {
    const matrix = [
      {},
      { storageKey: 'fixture:theme' },
      { defaultTheme: 'dark' },
      { defaultTheme: 'light' },
      { storageKey: 'mcp-gateway:theme', defaultTheme: 'dark' },
      { storageKey: 'host:theme', defaultTheme: 'system' },
    ];
    for (const options of matrix) {
      expect(emittedFiles(themeInitPlugin(options))[0].source).toBe(themeInitScript(options));
    }
  });
});

describe('dedupeResolveConfig', () => {
  it('exports the host peer dedupe list', () => {
    expect(PEER_DEDUPE).toEqual([
      'react',
      'react-dom',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-slot',
      '@radix-ui/react-switch',
      'lucide-react',
      'sonner',
      '@xyflow/react',
    ]);
  });

  it('roots react and react-dom aliases at the host node_modules', () => {
    const nodeModulesDir = join(tmpdir(), 'host', 'node_modules');
    const config = dedupeResolveConfig(nodeModulesDir);
    expect(config.dedupe).toEqual(PEER_DEDUPE);
    expect(config.dedupe).not.toBe(PEER_DEDUPE);
    expect(config.alias).toHaveLength(5);
    expect(config.alias[0].find.test('react')).toBe(true);
    expect(config.alias[0].find.test('react-router-dom')).toBe(false);
    expect(config.alias[0].replacement).toBe(join(nodeModulesDir, 'react'));
    expect(config.alias[1].find.test('react/jsx-runtime')).toBe(true);
    expect(config.alias[1].replacement).toBe(join(nodeModulesDir, 'react', 'jsx-runtime.js'));
    expect(config.alias[2].replacement).toBe(join(nodeModulesDir, 'react', 'jsx-dev-runtime.js'));
    expect(config.alias[3].replacement).toBe(join(nodeModulesDir, 'react-dom'));
    expect(config.alias[4].find.test('react-dom/client')).toBe(true);
    expect(config.alias[4].replacement).toBe(join(nodeModulesDir, 'react-dom', 'client.js'));
  });

  it('requires nodeModulesDir', () => {
    expect(() => dedupeResolveConfig()).toThrow(TypeError);
    expect(() => dedupeResolveConfig('')).toThrow(TypeError);
  });
});

describe('createHostViteConfig', () => {
  const hostPaths = {
    iconsDir: '/host/web/icons',
    publicDir: '/host/web/public',
    uiSource: '/host/web/ui-components/src',
    nodeModulesDir: '/host/web/node_modules',
  };
  const fakeReact = { name: 'react' };
  const fakeTailwind = { name: 'tailwindcss' };

  it('reproduces the Dispatch-shaped host config key fields', () => {
    const config = createHostViteConfig({
      ...hostPaths,
      base: '/',
      theme: { storageKey: 'ui-components:theme' },
      proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true } },
      server: { port: 5173, host: '127.0.0.1' },
      aliasStyle: 'regex',
      plugins: [fakeReact, fakeTailwind],
    });

    expect(config.base).toBe('/');
    expect(config.plugins.map((plugin) => plugin.name)).toEqual([
      'shared-icons',
      'theme-init',
      'react',
      'tailwindcss',
    ]);
    // Dispatch sets publicDir 'public' explicitly; the factory leaves the
    // top-level option unset for a string publicDir, which Vite resolves
    // to the same default directory (effective equivalence, see header).
    expect(config.publicDir).toBeUndefined();
    expect(config.build).toEqual({ outDir: 'dist', sourcemap: false });
    expect(config.server).toEqual({
      port: 5173,
      host: '127.0.0.1',
      proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true } },
    });
    expect(config.resolve.dedupe).toEqual(PEER_DEDUPE);
    expect(config.resolve.alias).toHaveLength(7);
    const uiAliases = config.resolve.alias.slice(5);
    expect(uiAliases[0].find.test('@ui')).toBe(true);
    expect(uiAliases[0].find.test('@ui/ui/Button')).toBe(false);
    expect(uiAliases[0].replacement).toBe('/host/web/ui-components/src/index.ts');
    expect(uiAliases[1].find.test('@ui/ui/Button')).toBe(true);
    expect(uiAliases[1].replacement).toBe('/host/web/ui-components/src/');
    expect(emittedFiles(config.plugins[1])[0].source).toContain('ui-components:theme');
  });

  it('reproduces the Ampy3 theme.js plus env proxyTarget shape', () => {
    const config = createHostViteConfig({
      ...hostPaths,
      theme: { storageKey: 'ui-components:theme', fileName: 'theme.js' },
      proxyTarget: 'http://localhost:8000',
      aliasStyle: 'regex',
      plugins: [fakeTailwind, fakeReact],
    });

    expect(config.base).toBeUndefined();
    expect(config.plugins.map((plugin) => plugin.name)).toEqual([
      'shared-icons',
      'theme-init',
      'tailwindcss',
      'react',
    ]);
    expect(emittedFiles(config.plugins[1])[0].fileName).toBe('theme.js');
    expect(config.server).toEqual({
      proxy: { '/api': { target: 'http://localhost:8000', changeOrigin: true } },
    });
  });

  it('reproduces the Gateway fs.allow, publicDir false and legacy-key shape', () => {
    const config = createHostViteConfig({
      ...hostPaths,
      publicDir: false,
      theme: { storageKey: 'mcp-gateway:theme' },
      server: { port: 5173, host: '127.0.0.1', fs: { allow: ['/host/repo'] } },
      plugins: [fakeReact, fakeTailwind],
    });

    expect(config.publicDir).toBe(false);
    expect(emittedFiles(config.plugins[1])[0].source).toContain('mcp-gateway:theme');
    expect(config.server).toEqual({
      port: 5173,
      host: '127.0.0.1',
      fs: { allow: ['/host/repo'] },
    });
    const uiAliases = config.resolve.alias.slice(5);
    expect(uiAliases).toEqual([{ find: '@ui', replacement: '/host/web/ui-components/src' }]);
  });

  it('applies overrides through injected mergeConfig and through the manual merge', () => {
    const shared = {
      ...hostPaths,
      proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true } },
    };
    const merged = createHostViteConfig({
      ...shared,
      mergeConfig,
      overrides: { build: { sourcemap: true }, server: { port: 9999 } },
    });
    expect(merged.build).toEqual({ outDir: 'dist', sourcemap: true });
    expect(merged.server.port).toBe(9999);
    expect(merged.server.proxy).toEqual(shared.proxy);

    const manual = createHostViteConfig({
      ...shared,
      overrides: { build: { outDir: 'other' } },
    });
    expect(manual.build).toEqual({ outDir: 'other', sourcemap: false });

    // mergeConfig limitation, mirrored by the manual merge: an undefined
    // override cannot clear a factory default back to unset.
    const uncleared = createHostViteConfig({
      ...shared,
      overrides: { build: { sourcemap: undefined } },
    });
    expect(uncleared.build.sourcemap).toBe(false);
  });

  it('validates its required options', () => {
    expect(() => createHostViteConfig({})).toThrow(TypeError);
    expect(() => createHostViteConfig({ ...hostPaths, aliasStyle: 'bogus' })).toThrow(TypeError);
    expect(() => createHostViteConfig({ ...hostPaths, proxyTarget: 42 })).toThrow(TypeError);
    expect(() => createHostViteConfig({ ...hostPaths, proxy: 'x' })).toThrow(TypeError);
  });
});

describe('createHostVitestConfig', () => {
  const fakeReact = { name: 'react' };

  it('builds the prefix fragment with peer dedupe by default', () => {
    const fragment = createHostVitestConfig({
      plugins: [fakeReact],
      uiSource: '/host/web/ui-components/src',
      nodeModulesDir: '/host/web/node_modules',
    });

    expect(fragment.plugins).toEqual([fakeReact]);
    expect(fragment.resolve.dedupe).toEqual(PEER_DEDUPE);
    expect(fragment.resolve.alias).toHaveLength(6);
    expect(fragment.resolve.alias[5]).toEqual({
      find: '@ui',
      replacement: '/host/web/ui-components/src',
    });
    expect(fragment.test).toMatchObject({
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      restoreMocks: true,
      clearMocks: true,
    });
  });

  it('builds the regex fragment without dedupe and applies test overrides', () => {
    const fragment = createHostVitestConfig({
      uiSource: '/host/web/ui-components/src',
      nodeModulesDir: '/host/web/node_modules',
      aliasStyle: 'regex',
      peerDedupe: false,
      test: { globals: true, coverage: { thresholds: { lines: 38 } } },
    });

    expect(fragment.resolve.dedupe).toBeUndefined();
    expect(fragment.resolve.alias).toHaveLength(2);
    expect(fragment.test.globals).toBe(true);
    expect(fragment.test.coverage).toEqual({ thresholds: { lines: 38 } });
  });

  it('validates aliasStyle', () => {
    expect(() => createHostVitestConfig({ aliasStyle: 'bogus' })).toThrow(TypeError);
  });
});

describe('shipped bases and theme snippet', () => {
  const toolingDir = dirname(fileURLToPath(import.meta.url));
  const readToolingFile = (name) => readFileSync(join(toolingDir, name), 'utf8');

  it('tsconfig base carries only the common-denominator compiler options', () => {
    const base = JSON.parse(readToolingFile('tsconfig.base.json'));
    expect(base.compilerOptions).toMatchObject({
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'Bundler',
      jsx: 'react-jsx',
      strict: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      noEmit: true,
    });
    // D15: the library's strictest flags are reference, not inheritance.
    expect(base.compilerOptions).not.toHaveProperty('exactOptionalPropertyTypes');
    expect(base.compilerOptions).not.toHaveProperty('noUncheckedIndexedAccess');
    expect(base.compilerOptions).not.toHaveProperty('noFallthroughCasesInSwitch');
    expect(base.compilerOptions).not.toHaveProperty('forceConsistentCasingInFileNames');
    // Location-sensitive options stay host-side (they resolve relative
    // to the config file that declares them).
    expect(base.compilerOptions).not.toHaveProperty('paths');
    expect(base.compilerOptions).not.toHaveProperty('types');
    expect(base).not.toHaveProperty('include');
  });

  it('biome base encodes the common denominator with single quotes', () => {
    const base = JSON.parse(readToolingFile('biome.base.json'));
    expect(base.javascript.formatter.quoteStyle).toBe('single');
    expect(base.formatter).toMatchObject({ indentStyle: 'space', indentWidth: 2, lineWidth: 100 });
    expect(base.linter.rules.style.noNonNullAssertion).toBe('warn');
    expect(base.linter.rules.suspicious.noExplicitAny).toBe('warn');
    expect(base.linter.rules.a11y.noLabelWithoutControl).toBe('error');
    expect(base.linter.rules.correctness.useExhaustiveDependencies).toBe('warn');
    expect(base.css).toEqual({ parser: { tailwindDirectives: true }, linter: { enabled: false } });
    expect(base).not.toHaveProperty('files');
  });

  it('theme snippet matches the plugin end-state and documents the gateway key', () => {
    const snippet = readToolingFile('theme-snippet.html');
    expect(snippet).toContain('<meta name="color-scheme" content="light dark" />');
    expect(snippet).toContain('<script src="%BASE_URL%theme-init.js"></script>');
    expect(snippet).toContain('mcp-gateway:theme');
    expect(themeInitScript()).toContain('ui-components:theme');

    const html = `<html><head>${snippet}</head><body></body></html>`;
    expect(themeInitPlugin().transformIndexHtml(html)).toBe(html);
  });
});
