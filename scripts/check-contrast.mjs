#!/usr/bin/env node
/**
 * WCAG contrast gate for the shared design tokens.
 *
 * Usage (from this repo's root, or a consuming repo's web/ dir):
 *   node scripts/check-contrast.mjs
 *   node ui-components/scripts/check-contrast.mjs src/accent.css
 *
 * Resolves HSL-channel token values from src/styles/tokens.css relative to
 * this script (light from :root/.light, dark from .dark layered over light)
 * and checks the PAIRS table below at WCAG AA thresholds: 4.5:1 for text,
 * 3:1 for non-text indicators. Extra file arguments are host accent
 * stylesheets; only their --accent-* declarations override the library
 * values, per mode (the accent contract). Alpha token values such as
 * hsl(var(--x) / 0.5) and alpha pair backgrounds are composited over the
 * pair's underlying surface before measuring.
 *
 * Excluded pairs, by design:
 * - --fg-subtle: decorative-only text per tokens.css (masked values,
 *   separators). Informational copy uses --fg-faint, which is gated.
 * --fg-on-accent aliases --accent-fg in tokens.css (both modes) and is
 * gated on --accent-500/600 alongside --accent-fg.
 *
 * Accent files must use top-level per-mode blocks: light declarations in a
 * :root / .light block, dark declarations in a .dark (or html.dark) block.
 * --accent-* declarations inside @media blocks or under any other selector
 * are rejected: the gate fails and lists them instead of silently checking
 * the library values.
 *
 * Exit codes: 0 = every pair passes, 1 = at least one pair fails,
 * 2 = usage or IO error.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEXT_MIN = 4.5;
const NON_TEXT_MIN = 3;

const PAIRS = [];
for (const fg of ['--fg-default', '--fg-muted', '--fg-faint']) {
  for (const bg of ['--bg-app', '--bg-surface', '--bg-muted', '--bg-inset']) {
    PAIRS.push({ fg, bg, min: TEXT_MIN, kind: 'text' });
  }
}
for (const bg of ['--accent-500', '--accent-600']) {
  PAIRS.push({ fg: '--accent-fg', bg, min: TEXT_MIN, kind: 'text' });
  PAIRS.push({ fg: '--fg-on-accent', bg, min: TEXT_MIN, kind: 'text' });
}
for (const fg of ['--accent-600', '--accent-700']) {
  for (const bg of ['--bg-surface', '--bg-app']) {
    PAIRS.push({ fg, bg, min: TEXT_MIN, kind: 'text' });
  }
}
for (const bg of ['--danger-500', '--danger-600']) {
  PAIRS.push({ fg: '--danger-fg', bg, min: TEXT_MIN, kind: 'text' });
}
PAIRS.push({ fg: '--success-600', bg: '--bg-surface', min: TEXT_MIN, kind: 'text' });
PAIRS.push({ fg: '--selection-fg', bg: '--selection-bg', min: TEXT_MIN, kind: 'text' });
PAIRS.push({ fg: '--overlay-fg', bg: '--overlay-scrim', min: TEXT_MIN, kind: 'text' });
PAIRS.push({ fg: '--accent-700', bg: '--accent-50', min: TEXT_MIN, kind: 'text' });
PAIRS.push({
  fg: '--success-700',
  bg: '--success-500',
  bgAlpha: 0.1,
  bgOver: '--bg-surface',
  min: TEXT_MIN,
  kind: 'text',
});
PAIRS.push({
  fg: '--danger-700',
  bg: '--danger-500',
  bgAlpha: 0.1,
  bgOver: '--bg-surface',
  min: TEXT_MIN,
  kind: 'text',
});
PAIRS.push({
  fg: '--warning-700',
  bg: '--warning-50',
  bgAlpha: 0.1,
  bgOver: '--bg-surface',
  min: TEXT_MIN,
  kind: 'text',
});
PAIRS.push({
  fg: '--overlay-fg',
  bg: '--overlay-scrim',
  bgAlpha: 0.6,
  bgOver: '--bg-app',
  min: TEXT_MIN,
  kind: 'text',
});
for (const fg of ['--border-focus', '--border-strong', '--accent-500']) {
  for (const bg of ['--bg-app', '--bg-surface', '--bg-muted']) {
    PAIRS.push({ fg, bg, min: NON_TEXT_MIN, kind: 'non-text' });
  }
}
// --border-control is the control boundary (WCAG 1.4.11), gated on the app and
// surface backgrounds controls actually sit on. It is not a divider, so it is
// not gated on the muted/inset surfaces where it measures below 3:1.
for (const bg of ['--bg-app', '--bg-surface']) {
  PAIRS.push({ fg: '--border-control', bg, min: NON_TEXT_MIN, kind: 'non-text' });
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function stripAtBlocks(css) {
  const unsupportedAccent = [];
  let out = '';
  let i = 0;
  while (i < css.length) {
    const at = css.indexOf('@', i);
    if (at === -1) {
      out += css.slice(i);
      break;
    }
    out += css.slice(i, at);
    const open = css.indexOf('{', at);
    const semi = css.indexOf(';', at);
    if (open === -1 || (semi !== -1 && semi < open)) {
      i = semi === -1 ? css.length : semi + 1;
      continue;
    }
    const context = css.slice(at, open).trim().replace(/\s+/g, ' ');
    let depth = 0;
    let j = open;
    for (; j < css.length; j += 1) {
      if (css[j] === '{') depth += 1;
      else if (css[j] === '}') {
        depth -= 1;
        if (depth === 0) {
          j += 1;
          break;
        }
      }
    }
    const inner = css.slice(open + 1, j - 1);
    for (const match of inner.matchAll(/(--accent-[\w-]+)\s*:/g)) {
      unsupportedAccent.push(`${match[1]} in ${context}`);
    }
    i = j;
  }
  return { clean: out, unsupportedAccent };
}

function parseStylesheet(css) {
  const { clean, unsupportedAccent } = stripAtBlocks(stripComments(css));
  const light = new Map();
  const dark = new Map();
  let i = 0;
  while (i < clean.length) {
    const open = clean.indexOf('{', i);
    if (open === -1) break;
    const selector = clean.slice(i, open).trim();
    let depth = 0;
    let j = open;
    for (; j < clean.length; j += 1) {
      if (clean[j] === '{') depth += 1;
      else if (clean[j] === '}') {
        depth -= 1;
        if (depth === 0) {
          j += 1;
          break;
        }
      }
    }
    const body = clean.slice(open + 1, j - 1);
    const selectors = selector.split(',').map((s) => s.trim());
    const isDark = selectors.some((s) => s === '.dark' || s === 'html.dark' || s === ':root.dark');
    const isLight = selectors.some(
      (s) =>
        s === ':root' ||
        s === '.light' ||
        s === 'html' ||
        s === 'html.light' ||
        s === ':root.light',
    );
    const target = isDark ? dark : isLight ? light : null;
    if (target) {
      for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g)) {
        target.set(match[1], match[2].trim());
      }
    } else {
      const label = selector.replace(/\s+/g, ' ').slice(0, 60);
      for (const match of body.matchAll(/(--accent-[\w-]+)\s*:/g)) {
        unsupportedAccent.push(`${match[1]} in selector '${label}'`);
      }
    }
    i = j;
  }
  return { light, dark, unsupportedAccent };
}

function effectiveMaps(libraryCss, accentCssList) {
  const library = parseStylesheet(libraryCss);
  const light = new Map(library.light);
  const darkOnly = new Map(library.dark);
  const ignored = [];
  const unsupportedAccent = [...library.unsupportedAccent];
  for (const css of accentCssList) {
    const parsed = parseStylesheet(css);
    unsupportedAccent.push(...parsed.unsupportedAccent);
    for (const [name, value] of parsed.light) {
      if (name.startsWith('--accent-')) light.set(name, value);
      else ignored.push(name);
    }
    for (const [name, value] of parsed.dark) {
      if (name.startsWith('--accent-')) darkOnly.set(name, value);
      else ignored.push(name);
    }
  }
  const dark = new Map([...light, ...darkOnly]);
  return { maps: { light, dark }, ignored, unsupportedAccent: [...new Set(unsupportedAccent)] };
}

function parseAlpha(text) {
  const value = text.trim();
  const parsed = value.endsWith('%') ? Number.parseFloat(value) / 100 : Number.parseFloat(value);
  if (Number.isNaN(parsed)) throw new Error(`invalid alpha value: ${text}`);
  return Math.min(1, Math.max(0, parsed));
}

function parsePercent(text) {
  return Number.parseFloat(text);
}

function hslToRgb([h, s, l]) {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const light = l / 100;
  const k = (n) => (n + hue / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function resolveTokenColor(map, name, depth = 0) {
  if (depth > 10) throw new Error(`cyclic var() reference at ${name}`);
  const raw = map.get(name);
  if (raw === undefined) throw new Error(`token ${name} is not defined`);
  const value = raw.trim();
  let match = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value);
  if (match) return resolveTokenColor(map, match[1], depth + 1);
  match = /^hsl\(\s*var\(\s*(--[\w-]+)\s*\)\s*(?:\/\s*([\d.]+%?\s*)?)?\)$/i.exec(value);
  if (match) {
    const ref = resolveTokenColor(map, match[1], depth + 1);
    const alpha = match[2] === undefined ? ref.alpha : ref.alpha * parseAlpha(match[2]);
    return { rgb: ref.rgb, alpha };
  }
  match = /^hsla?\((.+)\)$/i.exec(value);
  if (match) {
    const inner = match[1].trim();
    const slashParts = inner.split('/');
    const main = slashParts[0].trim();
    const parts = main.includes(',') ? main.split(',').map((p) => p.trim()) : main.split(/\s+/);
    let alpha = 1;
    if (slashParts.length > 1) alpha = parseAlpha(slashParts[1]);
    else if (parts.length > 3) alpha = parseAlpha(parts[3]);
    return {
      rgb: hslToRgb([Number.parseFloat(parts[0]), parsePercent(parts[1]), parsePercent(parts[2])]),
      alpha,
    };
  }
  match = /^(-?[\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%(?:\s*\/\s*([\d.]+%?))?$/.exec(value);
  if (match) {
    return {
      rgb: hslToRgb([Number(match[1]), Number(match[2]), Number(match[3])]),
      alpha: match[4] === undefined ? 1 : parseAlpha(match[4]),
    };
  }
  match = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value);
  if (match) {
    const hex = match[1];
    if (hex.length <= 4) {
      const channels = [...hex].map((ch) => Number.parseInt(ch + ch, 16));
      return { rgb: channels.slice(0, 3), alpha: (channels[3] ?? 255) / 255 };
    }
    return {
      rgb: [0, 2, 4].map((n) => Number.parseInt(hex.slice(n, n + 2), 16)),
      alpha: hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1,
    };
  }
  match = /^rgba?\((.+)\)$/i.exec(value);
  if (match) {
    const inner = match[1].trim();
    const slashParts = inner.split('/');
    const main = slashParts[0].trim();
    const parts = main.includes(',') ? main.split(',').map((p) => p.trim()) : main.split(/\s+/);
    const channel = (text) =>
      text.endsWith('%') ? (Number.parseFloat(text) / 100) * 255 : Number.parseFloat(text);
    let alpha = 1;
    if (slashParts.length > 1) alpha = parseAlpha(slashParts[1]);
    else if (parts.length > 3) alpha = parseAlpha(parts[3]);
    return { rgb: [channel(parts[0]), channel(parts[1]), channel(parts[2])], alpha };
  }
  throw new Error(`unsupported color value for ${name}: ${value}`);
}

function compositeOver(foreground, alpha, background) {
  return foreground.map(
    (channel, index) => channel * alpha + (background[index] ?? 0) * (1 - alpha),
  );
}

function relativeLuminance(rgb) {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foreground, background) {
  const fg = relativeLuminance(foreground);
  const bg = relativeLuminance(background);
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
}

function pairLabel(pair) {
  const alpha = pair.bgAlpha === undefined ? '' : `/${Math.round(pair.bgAlpha * 100)}`;
  const over = pair.bgOver === undefined ? '' : ` over ${pair.bgOver}`;
  return `${pair.fg} on ${pair.bg}${alpha}${over}`;
}

function evaluatePair(map, pair) {
  const fgToken = resolveTokenColor(map, pair.fg);
  const bgToken = resolveTokenColor(map, pair.bg);
  const bgAlpha = (pair.bgAlpha ?? 1) * bgToken.alpha;
  let bgEff;
  if (bgAlpha >= 1) {
    bgEff = bgToken.rgb;
  } else {
    const over = resolveTokenColor(map, pair.bgOver ?? '--bg-surface');
    bgEff = compositeOver(bgToken.rgb, bgAlpha, over.rgb);
  }
  const fgEff = compositeOver(fgToken.rgb, fgToken.alpha, bgEff);
  return contrastRatio(fgEff, bgEff);
}

function runContrastChecks({ libraryCss, accentCssList = [] }) {
  const { maps, ignored, unsupportedAccent } = effectiveMaps(libraryCss, accentCssList);
  const results = [];
  for (const mode of ['light', 'dark']) {
    for (const pair of PAIRS) {
      const label = pairLabel(pair);
      try {
        const ratio = evaluatePair(maps[mode], pair);
        results.push({
          mode,
          pair: label,
          kind: pair.kind,
          min: pair.min,
          ratio,
          pass: ratio >= pair.min,
        });
      } catch (error) {
        results.push({
          mode,
          pair: label,
          kind: pair.kind,
          min: pair.min,
          ratio: null,
          pass: false,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }
  return { results, ignoredOverrides: [...new Set(ignored)], unsupportedAccent };
}

const EXCLUSIONS_NOTE = 'Excluded (not gated): --fg-subtle (decorative-only per tokens.css)';

function main(argv) {
  const libraryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const tokensPath = path.join(libraryRoot, 'src', 'styles', 'tokens.css');
  let libraryCss;
  try {
    libraryCss = readFileSync(tokensPath, 'utf8');
  } catch {
    console.error(`check-contrast: cannot read ${tokensPath}`);
    return 2;
  }
  const files = argv.filter((arg) => arg !== '-h' && arg !== '--help');
  if (files.length !== argv.length) {
    console.log('Usage: node scripts/check-contrast.mjs [accent.css ...]');
    return 0;
  }
  const accentCssList = [];
  for (const file of files) {
    const resolved = path.resolve(file);
    try {
      accentCssList.push(readFileSync(resolved, 'utf8'));
    } catch {
      console.error(`check-contrast: cannot read accent file ${file} (resolved: ${resolved})`);
      return 2;
    }
  }
  const { results, ignoredOverrides, unsupportedAccent } = runContrastChecks({
    libraryCss,
    accentCssList,
  });
  if (files.length > 0) {
    console.log(`Accent file(s): ${files.join(', ')} (--accent-* overrides only)`);
  }
  if (ignoredOverrides.length > 0) {
    console.log(
      `Note: ignored non-accent declarations in accent file(s): ${ignoredOverrides.join(', ')}`,
    );
  }
  const failures = results.filter((result) => !result.pass);
  for (const mode of ['light', 'dark']) {
    const modeResults = results.filter((result) => result.mode === mode);
    const passed = modeResults.filter((result) => result.pass).length;
    console.log(`${mode}: ${passed}/${modeResults.length} pairs passed`);
  }
  console.log(EXCLUSIONS_NOTE);
  if (unsupportedAccent.length > 0) {
    for (const entry of unsupportedAccent) {
      console.error(`FAIL accent declaration in unsupported context: ${entry}`);
    }
    console.error(
      'Accent files must use top-level :root/.light (light) and .dark or html.dark (dark) blocks.',
    );
  }
  if (failures.length === 0 && unsupportedAccent.length === 0) {
    console.log(`Contrast check passed (${results.length} checks, light + dark).`);
    return 0;
  }
  for (const failure of failures) {
    if (failure.error) {
      console.error(
        'FAIL ' +
          failure.mode +
          ' ' +
          failure.pair +
          ': ' +
          failure.error +
          ' (required >= ' +
          failure.min +
          ':1)',
      );
    } else {
      console.error(
        'FAIL ' +
          failure.mode +
          ' ' +
          failure.pair +
          ': ' +
          failure.ratio.toFixed(2) +
          ':1 (required >= ' +
          failure.min +
          ':1)',
      );
    }
  }
  console.error(`\n${failures.length + unsupportedAccent.length} contrast failure(s) found.`);
  return 1;
}

const entryPoint = process.argv[1];
if (entryPoint && import.meta.url === pathToFileURL(path.resolve(entryPoint)).href) {
  process.exit(main(process.argv.slice(2)));
}

export {
  compositeOver,
  contrastRatio,
  hslToRgb,
  PAIRS,
  parseStylesheet,
  relativeLuminance,
  resolveTokenColor,
  runContrastChecks,
};
