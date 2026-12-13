import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  compositeOver,
  contrastRatio,
  hslToRgb,
  PAIRS,
  parseStylesheet,
  relativeLuminance,
  resolveTokenColor,
  runContrastChecks,
} from './check-contrast.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const tokensCss = readFileSync(path.join(repoRoot, 'src/styles/tokens.css'), 'utf8');
const brokenAccentCss = readFileSync(path.join(scriptsDir, 'fixtures/broken-accent.css'), 'utf8');

describe('contrast math', () => {
  it('converts HSL channels to RGB', () => {
    expect(hslToRgb([0, 0, 100])).toEqual([255, 255, 255]);
    expect(hslToRgb([0, 0, 0])).toEqual([0, 0, 0]);
    expect(hslToRgb([0, 100, 50])).toEqual([255, 0, 0]);
    expect(hslToRgb([120, 100, 50])).toEqual([0, 255, 0]);
    expect(hslToRgb([360, 100, 50])).toEqual([255, 0, 0]);
  });

  it('computes WCAG relative luminance', () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0);
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 10);
    expect(relativeLuminance([128, 128, 128])).toBeCloseTo(0.216, 2);
  });

  it('computes contrast ratio (black on white is 21:1)', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 10);
    expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 10);
    expect(contrastRatio([128, 128, 128], [128, 128, 128])).toBe(1);
  });

  it('composites alpha over the underlying surface', () => {
    expect(compositeOver([0, 0, 0], 0.5, [255, 255, 255])).toEqual([127.5, 127.5, 127.5]);
    expect(compositeOver([10, 20, 30], 1, [200, 200, 200])).toEqual([10, 20, 30]);
    expect(compositeOver([10, 20, 30], 0, [200, 200, 200])).toEqual([200, 200, 200]);
    const midGrey = compositeOver([0, 0, 0], 0.5, [255, 255, 255]);
    expect(contrastRatio([255, 255, 255], midGrey)).toBeCloseTo(
      contrastRatio([255, 255, 255], [127.5, 127.5, 127.5]),
      10,
    );
  });
});

describe('token resolution', () => {
  it('parses light/dark blocks and follows var() aliases', () => {
    const { light, dark } = parseStylesheet(tokensCss);
    expect(light.get('--fg-faint')).toBe('215 18% 42%');
    expect(dark.get('--accent-fg')).toBe('222 25% 8%');
    expect(light.get('--fg-on-accent')).toBe('var(--accent-fg)');
    expect(resolveTokenColor(light, '--selection-bg').rgb).toEqual(
      resolveTokenColor(light, '--accent-100').rgb,
    );
  });

  it('resolves hsl(var(--x) / alpha) token values', () => {
    const { light } = parseStylesheet(':root { --base: 0 0% 0%; --tint: hsl(var(--base) / 0.5); }');
    const tint = resolveTokenColor(light, '--tint');
    expect(tint.alpha).toBe(0.5);
    expect(tint.rgb).toEqual([0, 0, 0]);
    expect(compositeOver(tint.rgb, tint.alpha, [255, 255, 255])).toEqual([127.5, 127.5, 127.5]);
  });

  it('throws a named error for undefined tokens', () => {
    const { light } = parseStylesheet(':root { --bg-app: 0 0% 100%; }');
    expect(() => resolveTokenColor(light, '--missing')).toThrow('--missing');
  });
});

describe('contrast gate pairs', () => {
  it('passes every pair on library defaults', () => {
    const { results } = runContrastChecks({ libraryCss: tokensCss });
    expect(results).toHaveLength(PAIRS.length * 2);
    expect(results.filter((result) => !result.pass)).toEqual([]);
  });

  it('gates --accent-fg and --fg-on-accent, and never gates --fg-subtle', () => {
    const foregrounds = PAIRS.map((pair) => pair.fg);
    expect(foregrounds).toContain('--accent-fg');
    expect(foregrounds).toContain('--fg-on-accent');
    expect(foregrounds).not.toContain('--fg-subtle');
  });

  it('fails the broken accent fixture in both modes', () => {
    const { results } = runContrastChecks({
      libraryCss: tokensCss,
      accentCssList: [brokenAccentCss],
    });
    const failures = results.filter((result) => !result.pass);
    expect(failures.length).toBeGreaterThan(0);
    for (const mode of ['light', 'dark']) {
      const failure = failures.find(
        (result) => result.mode === mode && result.pair === '--accent-fg on --accent-500',
      );
      expect(failure, mode).toBeDefined();
      expect(failure.ratio).toBeCloseTo(1.75, 1);
    }
  });

  it('applies only --accent-* overrides from accent files', () => {
    const accentCss =
      ':root { --accent-500: 224 67% 51%; --bg-surface: 0 0% 0%; } .dark { --fg-default: 0 0% 0%; }';
    const { ignoredOverrides } = runContrastChecks({
      libraryCss: tokensCss,
      accentCssList: [accentCss],
    });
    expect(ignoredOverrides).toContain('--bg-surface');
    expect(ignoredOverrides).toContain('--fg-default');
  });

  it('applies html.dark accent blocks to dark mode only', () => {
    const accentCss = 'html.dark { --accent-500: 45 93% 50%; --accent-fg: 0 0% 100%; }';
    const { results, unsupportedAccent } = runContrastChecks({
      libraryCss: tokensCss,
      accentCssList: [accentCss],
    });
    expect(unsupportedAccent).toEqual([]);
    const darkFailure = results.find(
      (result) => result.mode === 'dark' && result.pair === '--accent-fg on --accent-500',
    );
    expect(darkFailure.pass).toBe(false);
    const lightResult = results.find(
      (result) => result.mode === 'light' && result.pair === '--accent-fg on --accent-500',
    );
    expect(lightResult.pass).toBe(true);
  });

  it('reports accent declarations in @media blocks as unsupported', () => {
    const accentCss = '@media (prefers-color-scheme: dark) { :root { --accent-500: 45 93% 50%; } }';
    const { unsupportedAccent } = runContrastChecks({
      libraryCss: tokensCss,
      accentCssList: [accentCss],
    });
    expect(unsupportedAccent.some((entry) => entry.includes('--accent-500'))).toBe(true);
    expect(unsupportedAccent.some((entry) => entry.includes('@media'))).toBe(true);
  });

  it('reports accent declarations under unrecognized selectors as unsupported', () => {
    const accentCss = '.theme-x { --accent-600: 0 0% 0%; }';
    const { unsupportedAccent } = runContrastChecks({
      libraryCss: tokensCss,
      accentCssList: [accentCss],
    });
    expect(unsupportedAccent.some((entry) => entry.includes('--accent-600'))).toBe(true);
  });
});

describe('check-contrast CLI', () => {
  const scriptPath = path.join(scriptsDir, 'check-contrast.mjs');

  it('exits 0 on library defaults and documents exclusions', () => {
    const run = spawnSync(process.execPath, [scriptPath], { cwd: repoRoot, encoding: 'utf8' });
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('Contrast check passed');
    expect(run.stdout).toContain('--fg-subtle');
  });

  it('exits 1 on the broken fixture, printing pair, mode, ratio and threshold', () => {
    const run = spawnSync(process.execPath, [scriptPath, 'scripts/fixtures/broken-accent.css'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(run.status).toBe(1);
    const output = run.stdout + run.stderr;
    expect(output).toContain('FAIL light --accent-fg on --accent-500: 1.75:1 (required >= 4.5:1)');
    expect(output).toContain('FAIL dark --accent-fg on --accent-500');
  });

  it('exits 1 on an accent file whose declarations sit in an @media block', () => {
    const run = spawnSync(process.execPath, [scriptPath, 'scripts/fixtures/media-accent.css'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(run.status).toBe(1);
    const output = run.stdout + run.stderr;
    expect(output).toContain('unsupported context');
    expect(output).toContain('--accent-500');
  });

  it('exits 2 for a missing accent file', () => {
    const run = spawnSync(process.execPath, [scriptPath, 'does-not-exist.css'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(run.status).toBe(2);
  });
});
