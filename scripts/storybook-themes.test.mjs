import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { HOSTS, parseAccentCss, renderHostThemes } from './storybook-themes.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const scriptPath = path.join(scriptsDir, 'storybook-themes.mjs');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const VALID_CSS = `:root {
  --accent-50: 175 60% 96%;
  --accent-100: 175 65% 90%;
  --accent-500: 175 77% 26%;
  --accent-600: 175 77% 20%;
  --accent-700: 175 77% 15%;
  --accent-fg: 0 0% 100%;
}

.dark {
  --accent-50: 172 50% 14%;
  --accent-100: 172 55% 20%;
  --accent-500: 172 66% 50%;
  --accent-600: 172 66% 56%;
  --accent-700: 172 66% 63%;
  --accent-fg: 172 78% 7%;
}
`;

function runCli(args) {
  return spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
}

function makeTree() {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-storybook-themes-'));
  tempDirs.push(root);
  const fixturesDir = path.join(root, 'scripts/fixtures/host-accents');
  mkdirSync(fixturesDir, { recursive: true });
  mkdirSync(path.join(root, '.storybook'), { recursive: true });
  for (const host of HOSTS) {
    copyFileSync(
      path.join(repoRoot, 'scripts/fixtures/host-accents', `${host.id}.css`),
      path.join(fixturesDir, `${host.id}.css`),
    );
  }
  return root;
}

describe('parseAccentCss', () => {
  it('parses light (:root) and dark (.dark) scales', () => {
    const scales = parseAccentCss(VALID_CSS);
    expect(scales.light['--accent-500']).toBe('175 77% 26%');
    expect(scales.dark['--accent-fg']).toBe('172 78% 7%');
  });

  it('parses combined light selectors (:root, .light), as in the live Dossier accent.css', () => {
    const combined = VALID_CSS.replace(':root {', ':root,\n.light {');
    const scales = parseAccentCss(combined);
    expect(scales.light['--accent-500']).toBe('175 77% 26%');
    expect(scales.dark['--accent-fg']).toBe('172 78% 7%');
  });

  it('rejects a missing variable in either mode', () => {
    const broken = VALID_CSS.replace('  --accent-700: 175 77% 15%;\n', '');
    expect(() => parseAccentCss(broken)).toThrow(/missing --accent-700/);
  });

  it('rejects an unexpected accent token', () => {
    const broken = VALID_CSS.replace(':root {', ':root {\n  --accent-200: 175 60% 92%;');
    expect(() => parseAccentCss(broken)).toThrow(/unexpected accent token --accent-200/);
  });

  it('rejects non-HSL-channel values and out-of-range channels', () => {
    const hex = VALID_CSS.replace('175 77% 26%', '#0F766E');
    expect(() => parseAccentCss(hex)).toThrow(/not an HSL channel triple/);
    const range = VALID_CSS.replace('175 77% 26%', '400 77% 26%');
    expect(() => parseAccentCss(range)).toThrow(/hue out of range/);
  });

  it('rejects accent declarations outside :root/.light and .dark blocks', () => {
    const broken = `${VALID_CSS}\n@media (min-width: 768px) {\n  :root {\n    --accent-500: 1 2% 3%;\n  }\n}\n`;
    expect(() => parseAccentCss(broken)).toThrow(/declared under/);
  });
});

describe('renderHostThemes', () => {
  it('marks the output generated and carries every host scale', () => {
    const hosts = HOSTS.map((host) => ({
      ...host,
      ...parseAccentCss(VALID_CSS),
    }));
    const rendered = renderHostThemes(hosts);
    expect(rendered).toContain('GENERATED from the five consumer apps');
    expect(rendered).toContain(
      "  '--accent-50' | '--accent-100' | '--accent-500' | '--accent-600' | '--accent-700' | '--accent-fg';",
    );
    expect(rendered).toContain("id: 'plogger'");
    expect(rendered).toContain("'--accent-fg': '172 78% 7%'");
    expect(rendered.endsWith('\n')).toBe(true);
  });
});

describe('committed fixtures and generated matrix', () => {
  it('every fixture parses against the six-var contract in both modes', () => {
    for (const host of HOSTS) {
      const css = readFileSync(
        path.join(repoRoot, 'scripts/fixtures/host-accents', `${host.id}.css`),
        'utf8',
      );
      expect(() => parseAccentCss(css, host.id), host.id).not.toThrow();
    }
  });

  it('the committed .storybook/host-themes.ts matches a fresh render (freshness gate)', () => {
    const result = runCli(['--check']);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('in sync');
  });
});

describe('CLI', () => {
  it('writes then checks clean in a temp tree, and fails --check after drift', () => {
    const root = makeTree();
    const write = runCli(['--root', root]);
    expect(write.status, write.stderr).toBe(0);
    const ok = runCli(['--root', root, '--check']);
    expect(ok.status, ok.stderr).toBe(0);

    const outputPath = path.join(root, '.storybook/host-themes.ts');
    const drifted = readFileSync(outputPath, 'utf8').replace('175 77% 26%', '175 77% 27%');
    writeFileSync(outputPath, drifted);
    const stale = runCli(['--root', root, '--check']);
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('stale');
  });

  it('--accent reads a live consumer file instead of the fixture', () => {
    const root = makeTree();
    const livePath = path.join(root, 'live-accent.css');
    writeFileSync(livePath, VALID_CSS.replaceAll('175 77% 26%', '200 80% 40%'));
    const result = runCli(['--root', root, '--accent', `plogger=${livePath}`]);
    expect(result.status, result.stderr).toBe(0);
    const rendered = readFileSync(path.join(root, '.storybook/host-themes.ts'), 'utf8');
    expect(rendered).toContain("'--accent-500': '200 80% 40%'");
  });
});
