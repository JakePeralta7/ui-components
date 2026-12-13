import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { themeInitScript } from '../src/theme-init.ts';
import { dedupeResolveConfig, PEER_DEDUPE } from './dedupe.mjs';
import { sharedIconsPlugin } from './shared-icons.mjs';
import { themeInitPlugin } from './theme-init.mjs';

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
