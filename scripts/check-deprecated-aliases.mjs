#!/usr/bin/env node
/**
 * Deprecated-alias usage gate: fail when a deprecated alias is used inside
 * ui-components itself (library source or stories). The aliases stay
 * exported for consumers (removal is a human-gated next-minor decision);
 * this gate only stops NEW internal adoption.
 *
 * Guarded aliases (definition site -> replacement):
 *   - Badge `tone` prop + `BadgeTone` type -> `variant`          (src/ui/Badge.tsx)
 *   - MenuItem `destructive` boolean       -> `variant="danger"` (src/ui/Menu.tsx)
 *   - Field `htmlFor` prop                 -> `id`               (src/ui/FormField.tsx)
 *   - RouterAdapter.usePathname() call     -> useUiPathname()    (src/router.tsx)
 *
 * Scope: src/**.{ts,tsx} minus *.test.* (tests intentionally exercise the
 * aliases) minus src/index.ts (generated barrel re-exports the types).
 * Patterns are JSX-opening-tag anchored where the alias is a prop, so
 * legitimate look-alikes (data-tone attributes, <label htmlFor>, the word
 * "destructive" in prose, Meter's own `tone` prop) do not fire. This is a
 * proof-on-text heuristic like the sibling check scripts, not a parser.
 *
 * Usage: node scripts/check-deprecated-aliases.mjs [--root <dir>]
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const DEPRECATED_ALIASES = [
  {
    id: 'badge-tone-prop',
    detail: 'Badge tone prop is deprecated; use variant',
    pattern: /<Badge\b[^>]*?(?<![-\w])tone\s*=/s,
    allow: [],
  },
  {
    id: 'badge-tone-type',
    detail: 'BadgeTone type is a deprecated alias; use BadgeVariant',
    pattern: /\bBadgeTone\b/,
    allow: ['src/ui/Badge.tsx'],
  },
  {
    id: 'menu-destructive-prop',
    detail: 'MenuItem destructive boolean is deprecated; use variant="danger"',
    pattern: /<MenuItem\b[^>]*?(?<![-\w])destructive(?=[\s=>/])/s,
    allow: [],
  },
  {
    id: 'field-htmlfor-prop',
    detail: 'Field htmlFor prop is a deprecated alias for id; use id',
    pattern: /<Field\b[^>]*?(?<![-\w])htmlFor\s*=/s,
    allow: [],
  },
  {
    id: 'router-usepathname-call',
    detail: 'adapter usePathname() is deprecated; use useUiPathname()',
    pattern: /\.usePathname\s*\(/,
    allow: ['src/router.tsx'],
  },
];

function isScanned(relPath) {
  if (relPath === 'src/index.ts') return false;
  if (relPath.endsWith('.test.ts') || relPath.endsWith('.test.tsx')) return false;
  return relPath.endsWith('.ts') || relPath.endsWith('.tsx');
}

function lineAt(content, index) {
  return content.slice(0, index).split('\n').length;
}

/**
 * Scan [{ path, content }] (path relative to repo root, '\\' tolerated) for
 * deprecated-alias usage. Returns one entry per match with 1-based line.
 */
export function collectViolations(files, aliases = DEPRECATED_ALIASES) {
  const violations = [];
  for (const file of files) {
    const relPath = file.path.replaceAll('\\', '/');
    if (!isScanned(relPath)) continue;
    for (const alias of aliases) {
      if (alias.allow.includes(relPath)) continue;
      const pattern = new RegExp(
        alias.pattern.source,
        alias.pattern.flags.includes('g') ? alias.pattern.flags : `${alias.pattern.flags}g`,
      );
      for (const match of file.content.matchAll(pattern)) {
        violations.push({
          path: relPath,
          line: lineAt(file.content, match.index),
          rule: alias.id,
          detail: alias.detail,
        });
      }
    }
  }
  return violations;
}

function walk(dir, root, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, root, out);
    else if (entry.isFile())
      out.push({ path: path.relative(root, full), content: readFileSync(full, 'utf8') });
  }
  return out;
}

export function main(argv = process.argv.slice(2)) {
  const rootIndex = argv.indexOf('--root');
  const root =
    rootIndex >= 0
      ? path.resolve(argv[rootIndex + 1])
      : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const srcDir = path.join(root, 'src');
  if (!existsSync(srcDir)) {
    console.error(`check-deprecated-aliases: no src/ directory under ${root}`);
    process.exitCode = 1;
    return;
  }
  const violations = collectViolations(walk(srcDir, root, []));
  for (const violation of violations) {
    console.error(`${violation.path}:${violation.line} [${violation.rule}] ${violation.detail}.`);
  }
  if (violations.length > 0) {
    console.error(`Deprecated-alias check FAILED (${violations.length} internal usages).`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `Deprecated-alias check passed (no internal use of ${DEPRECATED_ALIASES.length} deprecated aliases).`,
  );
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) main();
