#!/usr/bin/env node
/**
 * Generates .storybook/host-themes.ts (the Storybook host-accent matrix)
 * from the five consumer apps' real accent.css scales.
 *
 * Usage (from the ui-components repo root):
 *   node scripts/storybook-themes.mjs            # rewrite .storybook/host-themes.ts
 *   node scripts/storybook-themes.mjs --check    # exit 1 if the generated file is stale
 *   node scripts/storybook-themes.mjs --root <dir>  # operate on another tree (tests)
 *   node scripts/storybook-themes.mjs --accent <id>=<path>  # read one host from a live
 *                                                # consumer checkout instead of its fixture
 *
 * Source of truth: scripts/fixtures/host-accents/<id>.css — verbatim copies
 * (LF line endings only) of each consumer app's web/src/accent.css, refreshed
 * by copying the live file over the fixture and re-running this script:
 *   cp <app>/web/src/accent.css scripts/fixtures/host-accents/<id>.css
 *   pnpm generate:storybook-themes
 * CI cannot reach the consumer checkouts, so the fixtures are committed and
 * the --check freshness gate (pnpm check:storybook-themes, wired into CI)
 * proves the generated matrix still matches them. The anchors below are the
 * host brand hexes the shipped accent-500 HSL triples were derived from;
 * they are documentation/traceability only and are not rendered.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const HOST_ACCENT_VAR_NAMES = [
  '--accent-50',
  '--accent-100',
  '--accent-500',
  '--accent-600',
  '--accent-700',
  '--accent-fg',
];

/** Host order and labels are fixed here; scales come from the fixture CSS. */
export const HOSTS = [
  { id: 'plogger', label: 'Plogger', anchorLight: '#0F766E', anchorDark: '#2DD4BF' },
  { id: 'dossier', label: 'Dossier', anchorLight: '#8A5A12', anchorDark: '#E3B341' },
  { id: 'ampy3', label: 'Ampy3', anchorLight: '#86198F', anchorDark: '#E879F9' },
  { id: 'mcp-gateway', label: 'mcp-gateway', anchorLight: '#3730A3', anchorDark: '#A5B4FC' },
  { id: 'dispatch', label: 'Dispatch', anchorLight: '#B45309', anchorDark: '#FBBF24' },
];

const HSL_CHANNELS_RE = /^(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%$/;

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function normalizeValue(raw) {
  return raw.trim().replace(/\s+/g, ' ');
}

function validateScale(scale, where) {
  const problems = [];
  for (const name of HOST_ACCENT_VAR_NAMES) {
    const value = scale[name];
    if (value === undefined) {
      problems.push(`${where}: missing ${name}`);
      continue;
    }
    const match = HSL_CHANNELS_RE.exec(value);
    if (!match) {
      problems.push(`${where}: ${name} is not an HSL channel triple: '${value}'`);
      continue;
    }
    const hue = Number(match[1]);
    const saturation = Number(match[2]);
    const lightness = Number(match[3]);
    if (hue > 360) problems.push(`${where}: ${name} hue out of range: '${value}'`);
    if (saturation > 100 || lightness > 100) {
      problems.push(`${where}: ${name} saturation/lightness out of range: '${value}'`);
    }
  }
  for (const name of Object.keys(scale)) {
    if (!HOST_ACCENT_VAR_NAMES.includes(name)) {
      problems.push(
        `${where}: unexpected accent token ${name} (contract is the six --accent-* vars)`,
      );
    }
  }
  return problems;
}

/**
 * Parses one consumer accent.css into { light, dark } scales. Light
 * declarations must live in a top-level :root/.light block, dark ones in a
 * .dark (or html.dark) block, mirroring scripts/check-contrast.mjs: accent
 * declarations anywhere else (including @media blocks) are rejected instead
 * of being silently dropped. Throws with every problem found.
 */
export function parseAccentCss(css, sourceLabel = 'accent.css') {
  const clean = stripComments(css.replace(/\r\n/g, '\n'));
  const scales = { light: {}, dark: {} };
  const problems = [];
  let i = 0;
  while (i < clean.length) {
    const open = clean.indexOf('{', i);
    if (open === -1) break;
    const selector = clean.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < clean.length && depth > 0) {
      if (clean[j] === '{') depth += 1;
      else if (clean[j] === '}') depth -= 1;
      j += 1;
    }
    const body = clean.slice(open + 1, j - 1);
    // Split combined selectors (e.g. Dossier's live `:root,\n.light`):
    // any matching part classifies the block, mirroring check-contrast.mjs.
    const selectors = selector.split(',').map((part) => part.trim());
    const isLight = selectors.includes(':root') || selectors.includes('.light');
    const isDark = selectors.includes('.dark') || selectors.includes('html.dark');
    const declarations = [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)];
    if (isLight || isDark) {
      const scale = isLight ? scales.light : scales.dark;
      for (const [, name, raw] of declarations) {
        if (name.startsWith('--accent')) scale[name] = normalizeValue(raw);
      }
    } else {
      for (const [, name] of declarations) {
        if (name.startsWith('--accent')) {
          problems.push(
            sourceLabel +
              ': ' +
              name +
              " declared under '" +
              selector +
              "'; accents belong in :root/.light and .dark blocks",
          );
        }
      }
    }
    i = j;
  }
  problems.push(...validateScale(scales.light, `${sourceLabel} light`));
  problems.push(...validateScale(scales.dark, `${sourceLabel} dark`));
  if (problems.length > 0) throw new Error(problems.join('\n'));
  return scales;
}

function renderScale(scale, indent) {
  return HOST_ACCENT_VAR_NAMES.map((name) => `${indent}'${name}': '${scale[name]}',`).join('\n');
}

function renderHost(host) {
  return [
    '  {',
    `    id: '${host.id}',`,
    `    label: '${host.label}',`,
    `    anchorLight: '${host.anchorLight}',`,
    `    anchorDark: '${host.anchorDark}',`,
    '    light: {',
    renderScale(host.light, '      '),
    '    },',
    '    dark: {',
    renderScale(host.dark, '      '),
    '    },',
    '  },',
  ].join('\n');
}

/** Renders the full .storybook/host-themes.ts text (LF, trailing newline). */
export function renderHostThemes(hosts) {
  const lines = [
    '/**',
    " * Storybook host accent scales, GENERATED from the five consumer apps' real",
    ' * accent.css files by scripts/storybook-themes.mjs — do not edit by hand.',
    ' *',
    ' * Sources are the committed snapshots in scripts/fixtures/host-accents/',
    " * (verbatim copies of each app's web/src/accent.css). Refresh a snapshot from",
    ' * the live consumer file, then run `pnpm generate:storybook-themes`; the',
    ' * `pnpm check:storybook-themes` freshness gate fails CI when this file drifts.',
    ' * anchorLight/anchorDark are the brand hexes each shipped accent-500 scale was',
    ' * derived from (documentation/traceability; they are not rendered).',
    ' *',
    ' * preview.ts applies these scales as inline custom properties on <html>, the',
    ' * same CSS-custom-property mechanism the apps use — no forked component code.',
    ' */',
    '',
    'export type HostAccentVarName =',
    "  | '--accent-50'",
    "  | '--accent-100'",
    "  | '--accent-500'",
    "  | '--accent-600'",
    "  | '--accent-700'",
    "  | '--accent-fg';",
    '',
    'export type HostAccentScale = Record<HostAccentVarName, string>;',
    '',
    'export interface HostAccentTheme {',
    '  id: string;',
    '  label: string;',
    '  /** Brand hex the light accent-500 HSL triple was derived from. */',
    '  anchorLight: string;',
    '  /** Brand hex the dark accent-500 HSL triple was derived from. */',
    '  anchorDark: string;',
    '  light: HostAccentScale;',
    '  dark: HostAccentScale;',
    '}',
    '',
    'export const HOST_ACCENT_VAR_NAMES: HostAccentVarName[] = [',
    "  '--accent-50',",
    "  '--accent-100',",
    "  '--accent-500',",
    "  '--accent-600',",
    "  '--accent-700',",
    "  '--accent-fg',",
    '];',
    '',
    'export const HOST_ACCENT_THEMES: HostAccentTheme[] = [',
    ...hosts.map((host) => renderHost(host)),
    '];',
    '',
    'export function hostAccentTheme(id: string): HostAccentTheme | undefined {',
    '  return HOST_ACCENT_THEMES.find((theme) => theme.id === id);',
    '}',
    '',
  ];
  return lines.join('\n');
}

function parseArgs(argv) {
  const args = { check: false, root: null, accents: new Map() };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--check') args.check = true;
    else if (arg === '--root') {
      index += 1;
      args.root = argv[index] ?? null;
    } else if (arg === '--accent') {
      index += 1;
      const spec = argv[index] ?? '';
      const eq = spec.indexOf('=');
      if (eq === -1) throw new Error(`--accent expects <id>=<path>, got '${spec}'`);
      args.accents.set(spec.slice(0, eq), spec.slice(eq + 1));
    } else {
      throw new Error(`unknown argument '${arg}'`);
    }
  }
  return args;
}

function firstDiffLine(expected, actual) {
  const expectedLines = expected.split('\n');
  const actualLines = actual.split('\n');
  const count = Math.max(expectedLines.length, actualLines.length);
  for (let line = 0; line < count; line += 1) {
    if (expectedLines[line] !== actualLines[line]) {
      return { line: line + 1, expected: expectedLines[line], actual: actualLines[line] };
    }
  }
  return null;
}

export function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    console.error(`storybook-themes: ${error.message}`);
    return 2;
  }
  const root = args.root
    ? path.resolve(args.root)
    : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const hosts = [];
  for (const host of HOSTS) {
    const override = args.accents.get(host.id);
    const fixturePath = path.join(root, 'scripts/fixtures/host-accents', `${host.id}.css`);
    const sourcePath = override ? path.resolve(override) : fixturePath;
    if (!existsSync(sourcePath)) {
      console.error(`storybook-themes: accent source for '${host.id}' not found: ${sourcePath}`);
      return 2;
    }
    try {
      const scales = parseAccentCss(
        readFileSync(sourcePath, 'utf8'),
        `${host.id} (${path.basename(sourcePath)})`,
      );
      hosts.push({ ...host, light: scales.light, dark: scales.dark });
    } catch (error) {
      console.error(error.message);
      return 1;
    }
  }
  for (const id of args.accents.keys()) {
    if (!HOSTS.some((host) => host.id === id)) {
      console.error(`storybook-themes: unknown --accent host '${id}'`);
      return 2;
    }
  }
  const rendered = renderHostThemes(hosts);
  const outputPath = path.join(root, '.storybook/host-themes.ts');
  if (args.check) {
    if (!existsSync(outputPath)) {
      console.error(
        'storybook-themes: .storybook/host-themes.ts does not exist; run pnpm generate:storybook-themes',
      );
      return 1;
    }
    const actual = readFileSync(outputPath, 'utf8').replace(/\r\n/g, '\n');
    if (actual !== rendered) {
      const diff = firstDiffLine(rendered, actual);
      console.error(
        'storybook-themes: .storybook/host-themes.ts is stale relative to scripts/fixtures/host-accents/',
      );
      if (diff) {
        console.error(`  first difference at line ${diff.line}:`);
        console.error(`    expected: ${diff.expected ?? '<missing>'}`);
        console.error(`    actual:   ${diff.actual ?? '<missing>'}`);
      }
      console.error('Run `pnpm generate:storybook-themes` and commit the regenerated file.');
      return 1;
    }
    console.log(`Storybook theme check passed (${hosts.length} host accents in sync).`);
    return 0;
  }
  writeFileSync(outputPath, rendered);
  console.log(`Wrote .storybook/host-themes.ts (${hosts.length} host accents).`);
  return 0;
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  process.exit(main());
}
