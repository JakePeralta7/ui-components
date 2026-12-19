import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkBundle,
  findEntrySrc,
  listJsChunks,
  parseBundleArgs,
  stripBase,
} from './check-bundle.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const scriptPath = path.join(scriptsDir, 'check-bundle.mjs');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function makeHost({
  indexHtml = '<script type="module" src="/assets/index-abc.js"></script>',
  createIndex = true,
  files = { 'assets/index-abc.js': 1000 },
} = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-check-bundle-'));
  tempDirs.push(root);
  const dist = path.join(root, 'dist');
  mkdirSync(dist, { recursive: true });
  if (createIndex) writeFileSync(path.join(dist, 'index.html'), indexHtml);
  for (const [relative, size] of Object.entries(files)) {
    const target = path.join(dist, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, Buffer.alloc(size));
  }
  return root;
}

function runCli(args, extraEnv = {}) {
  const env = { ...process.env, ...extraEnv };
  if (!('MAIN_CHUNK_BUDGET_KB' in extraEnv)) delete env.MAIN_CHUNK_BUDGET_KB;
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env,
  });
}

describe('parseBundleArgs', () => {
  it('defaults to the current dir, base / and no budget', () => {
    expect(parseBundleArgs([])).toEqual({
      root: '.',
      base: '/',
      budgetKb: undefined,
      listChunks: false,
      help: false,
    });
  });

  it('reads the host root, base, budget and chunk flags in both value forms', () => {
    expect(parseBundleArgs(['web', '--base', '/ui/', '--budget', '530', '--list-chunks'])).toEqual({
      root: 'web',
      base: '/ui/',
      budgetKb: '530',
      listChunks: true,
      help: false,
    });
    expect(parseBundleArgs(['--base=/app/', '--budget=725'])).toMatchObject({
      base: '/app/',
      budgetKb: '725',
    });
  });

  it('rejects unknown options, missing values and extra positional arguments', () => {
    expect(() => parseBundleArgs(['--nope'])).toThrow('unknown option: --nope');
    expect(() => parseBundleArgs(['--budget'])).toThrow('--budget requires a value');
    expect(() => parseBundleArgs(['a', 'b'])).toThrow('expected at most one host root');
  });

  it('rejects malformed budget values as usage errors', () => {
    for (const value of ['abc', '-5', '', '0', 'NaN']) {
      expect(() => parseBundleArgs([`--budget=${value}`])).toThrow(
        '--budget must be a positive number',
      );
    }
  });
});

describe('findEntrySrc and stripBase', () => {
  it('finds the module entry in double or single quotes', () => {
    expect(findEntrySrc('<script type="module" src="/assets/a.js"></script>')).toBe('/assets/a.js');
    expect(findEntrySrc("<script src='/assets/b.js' type='module'></script>")).toBe('/assets/b.js');
    expect(findEntrySrc('<script src="/assets/plain.js"></script>')).toBeNull();
  });

  it('strips only the leading slash for base /', () => {
    expect(stripBase('/assets/a.js', '/')).toBe('assets/a.js');
  });

  it('strips a nested base prefix when present, and leaves it alone otherwise', () => {
    expect(stripBase('/ui/assets/a.js', '/ui/')).toBe('assets/a.js');
    expect(stripBase('/ui/assets/a.js', 'ui')).toBe('assets/a.js');
    expect(stripBase('/assets/a.js', '/ui/')).toBe('assets/a.js');
    expect(stripBase('/uix/assets/a.js', '/ui/')).toBe('uix/assets/a.js');
  });
});

describe('checkBundle', () => {
  it('measures the entry chunk in decimal kB and passes at the exact budget', () => {
    const root = makeHost({ files: { 'assets/index-abc.js': 1500 } });
    const result = checkBundle({ root, budgetKb: 1.5 });
    expect(result.entrySrc).toBe('/assets/index-abc.js');
    expect(result.entryRelative).toBe('assets/index-abc.js');
    expect(result.sizeKb).toBe(1.5);
    expect(result.budgetKb).toBe(1.5);
    expect(result.chunks).toBeNull();
  });

  it('falls back to MAIN_CHUNK_BUDGET_KB and lets the flag win', () => {
    const root = makeHost();
    expect(checkBundle({ root, env: { MAIN_CHUNK_BUDGET_KB: '12' } }).budgetKb).toBe(12);
    expect(checkBundle({ root, budgetKb: '3', env: { MAIN_CHUNK_BUDGET_KB: '12' } }).budgetKb).toBe(
      3,
    );
  });

  it('requires a positive budget', () => {
    const root = makeHost();
    expect(() => checkBundle({ root })).toThrow('no budget');
    expect(() => checkBundle({ root, budgetKb: '0' })).toThrow('positive number');
    expect(() => checkBundle({ root, budgetKb: 'abc' })).toThrow('positive number');
  });

  it('lists every JS chunk largest first with dist-relative POSIX paths', () => {
    const root = makeHost({
      files: {
        'assets/index-abc.js': 300,
        'assets/lazy-a.js': 900,
        'assets/nested/lazy-b.js': 600,
        'assets/style.css': 5000,
      },
    });
    const chunks = listJsChunks(path.join(root, 'dist'));
    expect(chunks.map((chunk) => [chunk.relativePath, chunk.sizeKb])).toEqual([
      ['assets/lazy-a.js', 0.9],
      ['assets/nested/lazy-b.js', 0.6],
      ['assets/index-abc.js', 0.3],
    ]);
  });

  it('fails on a missing index.html, missing entry tag or missing entry file', () => {
    expect(() => checkBundle({ root: makeHost({ createIndex: false }), budgetKb: 1 })).toThrow(
      'dist/index.html not found',
    );
    expect(() =>
      checkBundle({
        root: makeHost({ indexHtml: '<script src="/assets/x.js"></script>' }),
        budgetKb: 1,
      }),
    ).toThrow('no module entry script');
    expect(() =>
      checkBundle({
        root: makeHost({ indexHtml: '<script type="module" src="/assets/gone.js"></script>' }),
        budgetKb: 1,
      }),
    ).toThrow('does not exist on disk');
  });

  it('refuses an entry src that escapes dist/', () => {
    const root = makeHost({
      indexHtml: '<script type="module" src="/../outside.js"></script>',
      files: {},
    });
    expect(() => checkBundle({ root, budgetKb: 1 })).toThrow('resolves outside dist/');
  });
});

describe('check-bundle CLI', () => {
  it('exits 0 under budget and prints the entry size', () => {
    const root = makeHost({ files: { 'assets/index-abc.js': 1000 } });
    const run = runCli([root, '--budget', '2']);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('Main chunk /assets/index-abc.js: 1.00 kB (budget 2 kB).');
  });

  it('exits 1 over budget with the failure hint', () => {
    const root = makeHost({ files: { 'assets/index-abc.js': 2000 } });
    const run = runCli([root, '--budget', '1']);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('exceeds budget 1 kB');
  });

  it('honors --list-chunks and marks the entry', () => {
    const root = makeHost({
      files: { 'assets/index-abc.js': 300, 'assets/lazy-a.js': 900 },
    });
    const run = runCli([root, '--budget', '5', '--list-chunks']);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('JS chunks (2):');
    const lazyIndex = run.stdout.indexOf('assets/lazy-a.js: 0.90 kB');
    const entryIndex = run.stdout.indexOf('assets/index-abc.js: 0.30 kB (entry)');
    expect(lazyIndex).toBeGreaterThan(-1);
    expect(entryIndex).toBeGreaterThan(lazyIndex);
  });

  it('applies --base before resolving the entry file', () => {
    const root = makeHost({
      indexHtml: '<script type="module" src="/ui/assets/index-abc.js"></script>',
      files: { 'assets/index-abc.js': 1000 },
    });
    const run = runCli([root, '--base', '/ui/', '--budget', '5']);
    expect(run.status).toBe(0);
  });

  it('reads MAIN_CHUNK_BUDGET_KB when --budget is absent', () => {
    const root = makeHost({ files: { 'assets/index-abc.js': 1000 } });
    const run = runCli([root], { MAIN_CHUNK_BUDGET_KB: '0.5' });
    expect(run.status).toBe(1);
  });

  it('exits 2 for a malformed budget instead of reporting a check failure', () => {
    const root = makeHost();
    for (const value of ['abc', '-5', '']) {
      const run = runCli([root, `--budget=${value}`]);
      expect(run.status, `--budget=${value}`).toBe(2);
      expect(run.stderr).toContain('--budget must be a positive number');
    }
  });

  it('prints usage for --help and exits 2 for a bad option', () => {
    const help = runCli(['--help']);
    expect(help.status).toBe(0);
    expect(help.stdout).toContain('Usage: node scripts/check-bundle.mjs');
    const bad = runCli(['--nope']);
    expect(bad.status).toBe(2);
    expect(bad.stderr).toContain('unknown option: --nope');
  });
});
