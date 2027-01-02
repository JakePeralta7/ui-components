#!/usr/bin/env node
/**
 * Export-surface guard: validates manifest/export-map alignment and fails on
 * undeclared public subpath regressions.
 *
 * Checks:
 * 1. Manifest <-> package.json exports alignment (delegates to
 *    generate-barrel.validateManifest) so export keys and manifest subpaths
 *    cannot drift.
 * 2. Every public source module under the supported deep-import directories has
 *    an explicit package.json export (not only a wildcard). This fails when a
 *    new module is added without declaring its public subpath.
 *
 * Wildcard exports are intentionally kept for compatibility (see README
 * deprecation policy) but do NOT satisfy the explicit-export requirement.
 *
 * Usage: node scripts/check-exports-surface.mjs [--root <dir>]
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isMain, repoRootFromMeta, walkFiles } from './_lib.mjs';
import { validateManifest } from './generate-barrel.mjs';

const PUBLIC_DIRS = ['lib', 'test', 'hooks', 'layout', 'ui', 'adapters', 'flow'];

/**
 * Internal modules that remain reachable only through compatibility wildcards.
 * They are NOT documented public subpaths and must not be added to the manifest.
 */
export const INTERNAL_WILDCARD_ONLY = new Set([
  'ui/DialogShell.tsx',
  'ui/KonamiBombOverlay.tsx',
  'ui/overlayStyles.ts',
]);

/** Files that exist in src but are not public subpath modules. */
function isPublicModule(relToSrc) {
  const normalized = relToSrc.replaceAll('\\', '/');
  const parts = normalized.split('/');
  if (parts.length !== 2) return false;
  const [dir, file] = parts;
  if (!PUBLIC_DIRS.includes(dir)) return false;
  if (file.endsWith('.test.ts') || file.endsWith('.test.tsx')) return false;
  if (file.endsWith('.stories.tsx') || file.endsWith('.stories.ts')) return false;
  if (file.endsWith('.d.ts')) return false;
  if (file === 'setup.ts') return false;
  // CSS assets are handled by explicit/wildcard exports but are not "modules"
  // in the same way; keep them out of the module scan (flow.css is covered by
  // the wildcard and may also be declared explicitly).
  if (file.endsWith('.css')) return false;
  if (INTERNAL_WILDCARD_ONLY.has(normalized)) return false;
  return /\.(ts|tsx)$/.test(file);
}

export function moduleSubpath(relToSrc) {
  const normalized = relToSrc.replaceAll('\\', '/');
  return `./${normalized.replace(/\.(tsx|ts)$/, '')}`;
}

export function collectPublicModules(srcDir) {
  const modules = [];
  for (const full of walkFiles(srcDir)) {
    const rel = path.relative(srcDir, full).replaceAll('\\', '/');
    if (isPublicModule(rel)) modules.push(rel);
  }
  return modules.sort();
}

export function collectProblems(root) {
  const manifestPath = path.join(root, 'src/component-manifest.json');
  const packagePath = path.join(root, 'package.json');
  const srcDir = path.join(root, 'src');
  let manifest;
  let pkg;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
  } catch (error) {
    return [`cannot read manifest/package.json under ${root}: ${error.message}`];
  }

  const problems = validateManifest(manifest, pkg).map((p) => `manifest/export-map: ${p}`);
  const exportsField = pkg.exports ?? {};
  const explicitKeys = new Set(Object.keys(exportsField).filter((k) => !k.includes('*')));

  for (const rel of collectPublicModules(srcDir)) {
    const subpath = moduleSubpath(rel);
    if (!explicitKeys.has(subpath)) {
      // Also accept an explicit manifest subpath that maps to this module (the
      // manifest is the declaration source); but the real regression is missing
      // explicit package.json export.
      problems.push(
        `undeclared export surface: '${subpath}' (${path.posix.join('src', rel)}) has no explicit package.json export (wildcard-only is not enough)`,
      );
    }
  }

  // Ensure every explicit non-built-in export points at an existing file.
  const allowedExtra = new Set([
    '.',
    './package.json',
    './styles/*',
    './tooling/*',
    './adapters/*',
    './flow/*',
    './test/*',
    './ui/*',
    './layout/*',
    './hooks/*',
    './lib/*',
  ]);
  for (const [key, target] of Object.entries(exportsField)) {
    if (key.includes('*') || allowedExtra.has(key)) continue;
    if (typeof target !== 'string') continue;
    const resolved = path.join(root, target);
    // target may be a file or a directory; accept either existing path.
    const exists =
      existsSync(resolved) ||
      existsSync(`${resolved}.ts`) ||
      existsSync(`${resolved}.tsx`) ||
      existsSync(path.join(resolved, 'index.ts')) ||
      existsSync(path.join(resolved, 'index.tsx'));
    if (!exists) {
      problems.push(`broken export target: '${key}' -> '${target}' does not exist`);
    }
  }

  return problems;
}

export function main(argv = process.argv.slice(2)) {
  const rootIndex = argv.indexOf('--root');
  const root =
    rootIndex >= 0 ? path.resolve(argv[rootIndex + 1]) : repoRootFromMeta(import.meta.url);
  const problems = collectProblems(root);
  for (const problem of problems) {
    console.error(`check-exports-surface: ${problem}`);
  }
  if (problems.length > 0) {
    console.error(`Export-surface check FAILED (${problems.length} problem(s)).`);
    process.exitCode = 1;
    return;
  }
  const srcDir = path.join(root, 'src');
  const count = collectPublicModules(srcDir).length;
  console.log(`Export-surface check passed (${count} public modules explicitly exported).`);
}

if (isMain(import.meta.url)) {
  main();
}
