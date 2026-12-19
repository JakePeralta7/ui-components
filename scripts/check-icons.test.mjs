import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { extractIconReferences } from './check-icons.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const scriptPath = path.join(scriptsDir, 'check-icons.mjs');
const fixtureHost = path.join(scriptsDir, 'fixtures', 'host');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function makeHost({
  icons = ['example.svg'],
  publicFiles = [],
  registry = null,
  registryPath = 'src/icons.ts',
} = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-check-icons-'));
  tempDirs.push(root);
  mkdirSync(path.join(root, 'icons'), { recursive: true });
  for (const name of icons) writeFileSync(path.join(root, 'icons', name), '<svg/>');
  if (publicFiles.length > 0) {
    mkdirSync(path.join(root, 'public'), { recursive: true });
    for (const name of publicFiles) writeFileSync(path.join(root, 'public', name), '<svg/>');
  }
  if (registry !== null) {
    const target = path.join(root, registryPath);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, registry);
  }
  return root;
}

function runCli(args, cwd = repoRoot) {
  return spawnSync(process.execPath, [scriptPath, ...args], { cwd, encoding: 'utf8' });
}

describe('extractIconReferences', () => {
  it('reads const declarations in either quote style', () => {
    const source = 'const A = \'alpha.svg\';\nexport const B = "beta.svg";';
    expect(extractIconReferences(source)).toEqual(['alpha', 'beta']);
  });

  it('reads URL map entries and strips the leading slash', () => {
    const source = 'export const ICONS = { alpha: "/alpha.svg", beta: "/beta.svg" } as const;';
    expect(extractIconReferences(source)).toEqual(['alpha', 'beta']);
  });

  it('reads light/dark themed pairs', () => {
    const source = 'export const F = { thing: { light: "thing-light.svg", dark: "thing.svg" } };';
    expect(extractIconReferences(source)).toEqual(['thing-light', 'thing']);
  });

  it('reads categorized as-const arrays without extensions', () => {
    const source =
      'export const UI_ICONS = ["alpha",\n "beta"] as const;\nexport const MCP_ICONS = ["gamma"] as const;';
    expect(extractIconReferences(source)).toEqual(['alpha', 'beta', 'gamma']);
  });

  it('dedupes references across shapes', () => {
    const source = "const A = 'alpha.svg';\nexport const X = { a: '/alpha.svg' };";
    expect(extractIconReferences(source)).toEqual(['alpha']);
  });
});

describe('check-icons CLI', () => {
  it('passes on the committed fixture host', () => {
    const run = runCli([fixtureHost]);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('Icon check passed (3 referenced icons, 3 on disk).');
  });

  it('fails when a referenced icon is missing from the icons dir', () => {
    const root = makeHost({ registry: "export const A = 'missing.svg';\n" });
    const run = runCli([root]);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('missing shared icon: missing.svg');
  });

  it('rejects local SVGs in public/ but allows the favicon by default', () => {
    const withFavicon = makeHost({
      publicFiles: ['favicon.svg'],
      registry: "export const A = 'example.svg';\n",
    });
    expect(runCli([withFavicon]).status).toBe(0);

    const withEvil = makeHost({
      publicFiles: ['evil.svg'],
      registry: "export const A = 'example.svg';\n",
    });
    const run = runCli([withEvil]);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('local SVG asset is not allowed');
  });

  it('--no-favicon rejects even the favicon in public/', () => {
    const run = runCli([fixtureHost, '--no-favicon']);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('local SVG asset is not allowed');
  });

  it('fails when a present registry matches no references', () => {
    const root = makeHost({ registry: 'export const A = 1;\n' });
    const run = runCli([root]);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('no icon references matched');
  });

  it('passes with only the public/ check when no registry exists', () => {
    const root = makeHost({ publicFiles: ['favicon.svg'] });
    const run = runCli([root]);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('no icon registry found');
  });

  it('exits 2 when the icons dir cannot be read', () => {
    const root = makeHost({ icons: [] });
    rmSync(path.join(root, 'icons'), { recursive: true, force: true });
    const run = runCli([root]);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain('cannot read icons dir');
  });

  it('reads the src/lib/icons.ts registry shape', () => {
    const root = makeHost({
      registry: 'export const ICONS = { example: "/example.svg" } as const;\n',
      registryPath: 'src/lib/icons.ts',
    });
    expect(runCli([root]).status).toBe(0);
  });

  it('reads both registry files when both exist and dedupes their references', () => {
    const root = makeHost({
      registry: "export const A = 'example.svg';\n",
      registryPath: 'src/icons.ts',
    });
    mkdirSync(path.join(root, 'src', 'lib'), { recursive: true });
    writeFileSync(
      path.join(root, 'src', 'lib', 'icons.ts'),
      'export const ICONS = { example: "/example.svg" } as const;\n',
    );
    const run = runCli([root]);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('Icon check passed (1 referenced icons, 1 on disk).');
  });

  it('honors --icons-dir and --public-dir overrides', () => {
    const root = makeHost({
      publicFiles: ['favicon.svg'],
      registry: "export const A = 'example.svg';\n",
    });
    const run = runCli([
      root,
      '--icons-dir',
      path.join(root, 'icons'),
      '--public-dir',
      path.join(root, 'public'),
    ]);
    expect(run.status).toBe(0);
  });

  it('prints usage for --help and exits 2 for a bad option or missing value', () => {
    const help = runCli(['--help']);
    expect(help.status).toBe(0);
    expect(help.stdout).toContain('Usage: node scripts/check-icons.mjs');
    const bad = runCli(['--bogus']);
    expect(bad.status).toBe(2);
    expect(bad.stderr).toContain('unknown option: --bogus');
    const missing = runCli(['--icons-dir']);
    expect(missing.status).toBe(2);
    expect(missing.stderr).toContain('icons-dir requires a path value');
  });
});
