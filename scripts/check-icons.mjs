#!/usr/bin/env node
/**
 * Verifies that shared icon names referenced by a host's icon registry
 * exist in the host's icons submodule, and that no local SVG assets live
 * in the host's public dir (shared icons are emitted by the
 * sharedIcons Vite plugin instead).
 *
 * Canonical home beside check-tokens.mjs / check-contrast.mjs. Path
 * resolution is library-relative in the same sense as those scripts:
 * nothing about the host layout is derived from this script's own
 * location, so the submodule copy works from any host web/ dir. The
 * host root (the directory holding icons/, public/ and src/) is the
 * optional positional argument and defaults to the current directory.
 *
 * Usage (from a consuming repo's web/ dir):
 *   node ui-components/scripts/check-icons.mjs
 *   node ui-components/scripts/check-icons.mjs . --no-favicon
 * In this repo (against the committed fixture host):
 *   pnpm run check:icons
 *
 * Registry shapes recognised, in whichever of src/icons.ts or
 * src/lib/icons.ts the host keeps its registry (both files are read
 * when both exist):
 * - constant declarations: const X = 'name.svg' (either quote style)
 * - URL map entries:       key: '/name.svg' (Ampy3 ICONS map), and
 *   light/dark themed pairs: light: 'name.svg'
 * - categorized arrays:    export const NAMES = ['name', ...] as const
 *   (mcp-gateway UI_ICONS / MCP_ICONS / BRAND_ICONS), with names given
 *   without the .svg extension.
 *
 * Rules (the common core of the former per-host scripts):
 * - every referenced icon name must exist as a top-level .svg file in
 *   the icons dir;
 * - a registry file that is present but yields no references is an
 *   error; having no registry file at all is not (one host references
 *   icons without a registry module, so only its public/ dir is
 *   checked, with a note printed);
 * - .svg files under public/ are rejected, except favicon.svg, which
 *   hosts may keep locally; pass --no-favicon to reject that too
 *   (the stricter Dispatch rule). Missing public/ dir is fine.
 *
 * Not covered, deliberately host-local today: Ampy3's extra rules (no
 * .svg anywhere under src/, public/ holding only .gitkeep) and
 * mcp-gateway's literal <Icon name=... category=...> usage checks.
 * Those stay in the hosts until adoption decides they belong here.
 *
 * Exit codes: 0 = every check passes, 1 = at least one check fails,
 * 2 = usage or IO error (for example a missing icons dir).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const REGISTRY_RELATIVE_PATHS = [path.join('src', 'icons.ts'), path.join('src', 'lib', 'icons.ts')];

function normalizeIconName(raw) {
  return raw.replace(/^\//, '').replace(/\.svg$/, '');
}

/**
 * Extract deduped icon names (no leading slash, no .svg extension) from
 * registry source text, across the shapes documented in the header.
 */
function extractIconReferences(source) {
  const names = [];
  const seen = new Set();
  const add = (raw) => {
    const name = normalizeIconName(raw.trim());
    if (name && !seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  };
  // const X = 'name.svg' / export const X = "/name.svg" (either quote).
  for (const match of source.matchAll(/\bconst\s+\w+\s*=\s*['"]([^'"]+?)['"]/g)) {
    if (match[1].endsWith('.svg')) add(match[1]);
  }
  // URL map entries: key: '/name.svg'.
  for (const match of source.matchAll(/:\s*['"](\/[^'"]+?\.svg)['"]/g)) {
    add(match[1]);
  }
  // Themed pairs: light: 'name.svg', dark: 'name.svg'.
  for (const match of source.matchAll(/\b(?:light|dark):\s*['"]([^'"]+)['"]/g)) {
    add(match[1]);
  }
  // Categorized arrays: export const NAMES = ['name', ...] as const.
  for (const arrayMatch of source.matchAll(
    /export\s+const\s+\w+\s*=\s*\[([\s\S]*?)\]\s*as\s+const/g,
  )) {
    for (const match of arrayMatch[1].matchAll(/['"]([^'"]+)['"]/g)) {
      add(match[1]);
    }
  }
  return names;
}

function collectLocalSvgErrors(dir, root, allowFavicon, errors) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const entryPath = path.join(dir, entry);
    if (statSync(entryPath).isDirectory()) {
      collectLocalSvgErrors(entryPath, root, allowFavicon, errors);
    } else if (entry.endsWith('.svg') && !(allowFavicon && entry === 'favicon.svg')) {
      errors.push(`local SVG asset is not allowed: ${path.relative(root, entryPath)}`);
    }
  }
}

/**
 * Run the icon checks for one host tree. Throws on IO errors (missing
 * icons dir, unreadable registry); check failures are returned.
 */
function runIconChecks({ root, iconsDir, publicDir, allowFavicon = true }) {
  const resolvedRoot = path.resolve(root);
  const resolvedIconsDir = path.resolve(iconsDir ?? path.join(resolvedRoot, 'icons'));
  const resolvedPublicDir = path.resolve(publicDir ?? path.join(resolvedRoot, 'public'));

  let onDisk;
  try {
    onDisk = new Set(
      readdirSync(resolvedIconsDir)
        .filter((file) => file.endsWith('.svg'))
        .map((file) => file.slice(0, -4)),
    );
  } catch (error) {
    throw new Error(`cannot read icons dir ${resolvedIconsDir}: ${error.message}`, {
      cause: error,
    });
  }

  const errors = [];
  const notes = [];
  const references = [];
  const registriesFound = [];
  for (const relativePath of REGISTRY_RELATIVE_PATHS) {
    const registryPath = path.join(resolvedRoot, relativePath);
    if (!existsSync(registryPath)) continue;
    registriesFound.push(relativePath);
    const found = extractIconReferences(readFileSync(registryPath, 'utf8'));
    if (found.length === 0) {
      errors.push(`no icon references matched in ${relativePath}`);
    }
    for (const name of found) {
      if (!references.includes(name)) references.push(name);
    }
  }
  if (registriesFound.length === 0) {
    notes.push(
      'no icon registry found (looked for ' +
        REGISTRY_RELATIVE_PATHS.join(', ') +
        '); checking public/ only',
    );
  }

  for (const name of references) {
    if (!onDisk.has(name)) errors.push(`missing shared icon: ${name}.svg`);
  }

  collectLocalSvgErrors(resolvedPublicDir, resolvedRoot, allowFavicon, errors);

  return { errors, notes, references, onDiskCount: onDisk.size, registriesFound };
}

function parseArgs(argv) {
  const options = { root: '.', allowFavicon: true };
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--no-favicon') {
      options.allowFavicon = false;
    } else if (arg === '--icons-dir' || arg === '--public-dir') {
      const flag = arg.slice(2);
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error(`${flag} requires a path value`);
      options[flag === 'icons-dir' ? 'iconsDir' : 'publicDir'] = value;
      index += 1;
    } else if (arg.startsWith('--icons-dir=')) {
      options.iconsDir = arg.slice('--icons-dir='.length);
    } else if (arg.startsWith('--public-dir=')) {
      options.publicDir = arg.slice('--public-dir='.length);
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length > 1) {
    throw new Error(`expected at most one host root argument, got: ${positional.join(', ')}`);
  }
  if (positional.length === 1) options.root = positional[0];
  return options;
}

const USAGE =
  'Usage: node scripts/check-icons.mjs [hostRoot] [--icons-dir path] [--public-dir path] [--no-favicon]';

function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`check-icons: ${error.message}`);
    console.error(USAGE);
    return 2;
  }
  if (options.help) {
    console.log(USAGE);
    return 0;
  }

  let result;
  try {
    result = runIconChecks(options);
  } catch (error) {
    console.error(`check-icons: ${error.message}`);
    return 2;
  }
  for (const note of result.notes) console.log(`Note: ${note}`);
  if (result.errors.length > 0) {
    console.error('Icon check failed:');
    for (const error of result.errors) console.error(`  - ${error}`);
    return 1;
  }
  console.log(
    'Icon check passed (' +
      result.references.length +
      ' referenced icons, ' +
      result.onDiskCount +
      ' on disk).',
  );
  return 0;
}

const entryPoint = process.argv[1];
if (entryPoint && import.meta.url === pathToFileURL(path.resolve(entryPoint)).href) {
  process.exit(main(process.argv.slice(2)));
}

export { extractIconReferences, runIconChecks };
