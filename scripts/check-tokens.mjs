#!/usr/bin/env node
/**
 * Guardrail against token/style drift in consuming apps.
 *
 * Usage (from a consuming repo):
 *   node web/ui-components/scripts/check-tokens.mjs web/src
 *   node web/ui-components/scripts/check-tokens.mjs web/src web/app
 *
 * In addition to undefined shared variables and legacy token names, this
 * checks raw colors, Tailwind escape hatches, arbitrary stacking/spacing,
 * inline animation, non-semantic focus rings, and redefinitions of shared
 * tokens outside the library's source styles (app overrides must be --accent-*).
 * It also flags numeric z/duration bypasses, arbitrary typography and
 * animation values, outline removal, forced-color-adjust: none,
 * element.animate(), and smooth scrollIntoView() (see strictPatterns).
 *
 * Intentional exceptions use a line-scoped pragma on the same line or the
 * line immediately above it:
 *   // ui-token-allow: raw-color
 *   ui-token-allow: raw-color, arbitrary-color
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const libraryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tokensCss = readFileSync(path.join(libraryRoot, 'src/styles/tokens.css'), 'utf8');
const definedTokens = new Set(
  [...tokensCss.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((match) => match[1]),
);

const legacyPatterns = [
  {
    id: 'legacy',
    re: /\bbg-(?:bg-base|bg-subtle|bg-elevated|bg)(?![-\w])/g,
    hint: 'use bg-bg-surface/bg-bg-muted/bg-bg-inset',
  },
  { id: 'legacy', re: /border-input\b/g, hint: 'use border-border' },
  { id: 'legacy', re: /border-error-\d+/g, hint: 'use border-danger-*' },
  { id: 'legacy', re: /text-error-\d+/g, hint: 'use text-danger-*' },
  { id: 'legacy', re: /text-link-(?:default|hover)\b/g, hint: 'use text-accent-*' },
  { id: 'legacy', re: /\b(?:bg|text|border|ring|from|to)-warn-\d+/g, hint: 'use warning-* tokens' },
  { id: 'legacy', re: /var\(--warn-/g, hint: 'use --warning-* tokens' },
  { id: 'legacy', re: /var\(--fg\)/g, hint: 'use --fg-default or text-fg' },
  {
    id: 'legacy',
    re: /\b(?:bg|text|border|ring|from|to)-(?:green|red|blue|yellow|gray|grey|slate|zinc|purple|orange|amber|teal|cyan|sky|indigo|violet|pink|rose|fuchsia|lime|emerald|stone|neutral)-\d+/g,
    hint: 'use the shared semantic token scale',
  },
];

const strictPatterns = [
  {
    id: 'raw-color',
    re: /(?:^|[^\w-])#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})\b/gi,
    hint: 'raw hex color; use a shared semantic token or an --accent-* override',
  },
  {
    id: 'arbitrary-color',
    re: /\b(?:bg|text|border|ring|outline|from|via|to|fill|stroke|decoration|divide|shadow|inset-shadow|drop-shadow)-\[[^\]]*(?:#[0-9a-f]{3,8}|rgb\(|hsl\(|oklch\(|var\(|\b(?:white|black|transparent|current)\b)[^\]]*\]/gi,
    hint: 'arbitrary color utility; use a semantic token class',
  },
  {
    id: 'fixed-color',
    re: /\b(?:text|bg)-(?:white|black)(?:\/\d+)?\b/gi,
    hint: 'use text-fg/bg-bg-surface/bg-overlay-scrim or a semantic token',
  },
  {
    id: 'important',
    re: /!important|(?<![\w=!])!(?=[a-z][\w-]*[-/])/gi,
    hint: 'no !important or Tailwind ! prefixes; fix the cascade instead',
  },
  {
    id: 'arbitrary-layout',
    re: /\b(?:z|p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y|top|right|bottom|left|inset|inset-x|inset-y|min-h|max-h|min-w|max-w|w|h|size)-\[[^\]\s]+\]/g,
    hint: 'arbitrary spacing/top/inset/z value; use a shared scale token or utility',
  },
  {
    id: 'inline-animation',
    re: /(?:style\s*=\s*["'][^"']*|style\s*:\s*\{[^}]*)\b(?:animation|transition(?:-duration|-delay)?|animation-duration|animation-delay)\b/gi,
    hint: 'inline animation/timing; use --motion-* and the shared animate utilities',
  },
  {
    id: 'non-semantic-ring',
    re: /\bring-(?:white|black|transparent|current|inherit|red|blue|green|yellow|gray|grey|slate|zinc|purple|orange|amber|teal|cyan|sky|indigo|violet|pink|rose|fuchsia|lime|emerald|stone|neutral)(?:-\d{2,3})?(?:\/\d+)?\b/gi,
    hint: 'use the focus-ring utility or ring-border-focus',
  },
  {
    id: 'numeric-z',
    re: /\bz-\d+\b/g,
    hint: 'numeric z-index bypass; use a semantic z-* utility (z-dropdown, z-modal, ...)',
  },
  {
    id: 'numeric-duration',
    re: /\bduration-\d+\b/g,
    hint: 'numeric duration bypass; use duration-fast/duration-base/duration-slow',
  },
  {
    id: 'arbitrary-type',
    re: /\b(?:leading|tracking)-\[[^\]\s]+\]|\btext-\[(?!#|rgb\(|hsl\(|oklch\(|var\(|white|black|transparent|current)[^\]\s]+\]/g,
    hint: 'arbitrary typography value; use the shared text-* sizes and leading/tracking tokens',
  },
  {
    id: 'outline-none',
    re: /\b(?:[\w-]+:)*outline-none\b/g,
    hint: 'removing the outline; use the shared focus-ring treatment instead',
  },
  {
    id: 'forced-color-adjust',
    re: /forced-color-adjust\s*:\s*none\b/gi,
    hint: 'forced-color-adjust: none hides content in forced-colors mode; keep system colors',
  },
  {
    id: 'element-animate',
    re: /\.animate\s*\(/g,
    hint: 'element.animate() bypasses shared motion tokens; use --motion-* utilities',
  },
  {
    id: 'smooth-scroll',
    re: /scrollIntoView\s*\((?:[^)]*?)behavior\s*:\s*['"]smooth['"]/g,
    hint: 'smooth scrolling must respect prefers-reduced-motion; use auto behavior or the shared utility',
  },
  {
    id: 'arbitrary-animate',
    re: /\banimate-\[/g,
    hint: 'arbitrary animation utility; use a shared animate-* utility',
  },
];

const skipDirs = new Set([
  'node_modules',
  'dist',
  'storybook-static',
  'coverage',
  '.git',
  'ui-components',
]);
const extensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css']);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(path.join(dir, entry.name), files);
    } else if (extensions.has(path.extname(entry.name))) {
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

function allowlistFor(lines, index) {
  const ids = new Set();
  for (const line of [lines[index - 1], lines[index]]) {
    if (!line) continue;
    const pragma = /ui-token-allow:\s*([^\r\n]+)/i.exec(line);
    if (!pragma) continue;
    for (const id of pragma[1].split(/[\s,]+/)) {
      if (id) ids.add(id.replace(/\*\/\s*$/, '').toLowerCase());
    }
  }
  return ids;
}

function isAllowed(allowed, ruleId) {
  return allowed.has('all') || allowed.has(ruleId);
}

const roots = process.argv.slice(2);
if (roots.length === 0) {
  console.error('Usage: check-tokens.mjs <source-dir> [source-dir...]');
  process.exit(2);
}

const problems = [];
for (const root of roots) {
  const absoluteRoot = path.resolve(root);
  if (!existsSync(absoluteRoot) || !statSync(absoluteRoot).isDirectory()) {
    console.error(`Skipping missing source directory: ${root}`);
    continue;
  }
  for (const file of walk(absoluteRoot)) {
    const content = readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    const libraryRelative = path.relative(libraryRoot, file).replace(/\\/g, '/');
    const isLibraryStyleSource = libraryRelative.startsWith('src/styles/');
    lines.forEach((line, index) => {
      const allowed = allowlistFor(lines, index);
      if (!isLibraryStyleSource) {
        for (const match of line.matchAll(/--([a-z0-9-]+)\s*:/gi)) {
          const name = `--${match[1]}`;
          if (!definedTokens.has(name) || name.startsWith('--accent-')) continue;
          if (isAllowed(allowed, 'token-override')) continue;
          problems.push({
            file,
            line: index + 1,
            text: match[0].trim(),
            hint: 'only --accent-* may be overridden; use a distinct local token name',
          });
        }
      }
      for (const match of line.matchAll(/var\((--[a-z0-9-]+)\)/gi)) {
        if (!definedTokens.has(match[1]) && !isAllowed(allowed, 'undefined-token')) {
          problems.push({
            file,
            line: index + 1,
            text: match[0],
            hint: 'undefined shared token',
          });
        }
      }
      for (const { id, re, hint } of [...legacyPatterns, ...strictPatterns]) {
        re.lastIndex = 0;
        for (const match of line.matchAll(re)) {
          if (isAllowed(allowed, id)) continue;
          problems.push({ file, line: index + 1, text: match[0].trim(), hint });
        }
      }
    });
  }
}

if (problems.length === 0) {
  console.log('Token check passed.');
  process.exit(0);
}

for (const problem of problems) {
  const relative = path.relative(process.cwd(), problem.file).replace(/\\/g, '/');
  console.error(`${relative}:${problem.line}: ${problem.text} — ${problem.hint}`);
}
console.error(`\n${problems.length} token issue(s) found.`);
process.exit(1);
