#!/usr/bin/env node
/**
 * Fails when the entry (main) chunk grows past its budget, so code-splitting
 * cannot silently regress. This is the shared form of the five host copies
 * (Dispatch, Dossier, Ampy3, mcp-gateway, Plogger): the host keeps its own
 * budget, base path and hint, and this script does the reading, base-prefix
 * stripping, size math and optional chunk listing.
 *
 * Run `pnpm build` first. Host usage (from web/, with ui-components checked
 * out as a submodule):
 *   node ui-components/scripts/check-bundle.mjs --budget 555
 *   node ui-components/scripts/check-bundle.mjs . --base /ui/ --budget 530 --list-chunks
 * The budget may also come from MAIN_CHUNK_BUDGET_KB (the flag wins). There is
 * no built-in default: every host budget is app-specific.
 *
 * Options:
 *   [hostRoot]       Host web/ directory holding dist/ (default: cwd).
 *   --base <path>    Vite base the entry src is served under (default: /).
 *   --budget <kB>    Entry chunk budget in kB (decimal, bytes / 1000).
 *   --list-chunks    Print every emitted JS chunk, largest first.
 *   -h, --help       Print usage.
 *
 * Exit codes: 0 = under budget, 1 = check failed, 2 = usage error.
 */
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const USAGE =
  'Usage: node scripts/check-bundle.mjs [hostRoot] [--base path] [--budget kB] [--list-chunks]';

function readOptionValue(argv, index, flag) {
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) throw new Error(`${flag} requires a value`);
  return value;
}

function parseBundleArgs(argv) {
  const options = { root: '.', base: '/', budgetKb: undefined, listChunks: false, help: false };
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--list-chunks') {
      options.listChunks = true;
    } else if (arg === '--base') {
      options.base = readOptionValue(argv, index, '--base');
      index += 1;
    } else if (arg.startsWith('--base=')) {
      options.base = arg.slice('--base='.length);
    } else if (arg === '--budget') {
      options.budgetKb = readOptionValue(argv, index, '--budget');
      index += 1;
    } else if (arg.startsWith('--budget=')) {
      options.budgetKb = arg.slice('--budget='.length);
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
  if (options.budgetKb !== undefined) {
    const value = Number(options.budgetKb);
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(
        `--budget must be a positive number, got ${JSON.stringify(options.budgetKb)}`,
      );
    }
  }
  return options;
}

function normalizeBase(base) {
  if (typeof base !== 'string') throw new TypeError('base must be a string');
  return base.replace(/^\/+|\/+$/g, '');
}

/** Strip the leading slash and the configured Vite base from an entry src. */
function stripBase(src, base) {
  let entry = src.replace(/^\/+/, '');
  const prefix = normalizeBase(base);
  if (prefix && (entry === prefix || entry.startsWith(`${prefix}/`))) {
    entry = entry.slice(prefix.length).replace(/^\/+/, '');
  }
  return entry;
}

function resolveBudget({ budgetKb, env }) {
  const raw = budgetKb ?? env.MAIN_CHUNK_BUDGET_KB;
  if (raw === undefined) {
    throw new Error('no budget: pass --budget <kB> or set MAIN_CHUNK_BUDGET_KB');
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`budget must be a positive number, got ${JSON.stringify(raw)}`);
  }
  return value;
}

function findEntrySrc(html) {
  const scriptTags = html.match(/<script[^>]*>/g) ?? [];
  const entryTag = scriptTags.find(
    (tag) => /type\s*=\s*["']module["']/.test(tag) && /\.js(\?|["'])/.test(tag),
  );
  return entryTag?.match(/src=["']([^"']+)["']/)?.[1] ?? null;
}

function collectJsFiles(dir) {
  if (!existsSync(dir)) return [];
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsFiles(entryPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(entryPath);
    }
  }
  return files;
}

/** Every emitted JS chunk under dist/assets, largest first, entry included. */
function listJsChunks(distDir) {
  return collectJsFiles(join(distDir, 'assets'))
    .map((chunkPath) => ({
      path: chunkPath,
      relativePath: relative(distDir, chunkPath).split(sep).join('/'),
      sizeKb: statSync(chunkPath).size / 1000,
    }))
    .sort((a, b) => b.sizeKb - a.sizeKb || a.relativePath.localeCompare(b.relativePath));
}

/**
 * Run the bundle check for one host root. Throws on usage/IO/check failures;
 * the returned record carries the entry size, budget and (optionally) chunks.
 */
function checkBundle({
  root = '.',
  base = '/',
  budgetKb,
  listChunks = false,
  env = process.env,
} = {}) {
  const resolvedRoot = resolve(root);
  const distDir = join(resolvedRoot, 'dist');
  const budget = resolveBudget({ budgetKb, env });
  const indexHtml = join(distDir, 'index.html');

  if (!existsSync(indexHtml)) {
    throw new Error('dist/index.html not found. Run `pnpm build` first.');
  }

  const html = readFileSync(indexHtml, 'utf8');
  const entrySrc = findEntrySrc(html);
  if (!entrySrc) {
    throw new Error('no module entry script found in dist/index.html.');
  }

  const entryRelative = stripBase(entrySrc.split(/[?#]/)[0], base);
  const entryPath = resolve(distDir, entryRelative);
  if (entryPath !== distDir && !entryPath.startsWith(distDir + sep)) {
    throw new Error(`entry chunk ${entrySrc} resolves outside dist/.`);
  }
  if (!existsSync(entryPath)) {
    throw new Error(`entry chunk ${entrySrc} does not exist on disk.`);
  }

  return {
    root: resolvedRoot,
    distDir,
    entrySrc,
    entryPath,
    entryRelative: relative(distDir, entryPath).split(sep).join('/'),
    sizeKb: statSync(entryPath).size / 1000,
    budgetKb: budget,
    chunks: listChunks ? listJsChunks(distDir) : null,
  };
}

function main(argv = process.argv.slice(2), { env = process.env, cwd = process.cwd() } = {}) {
  let options;
  try {
    options = parseBundleArgs(argv);
  } catch (error) {
    console.error(`check-bundle: ${error.message}`);
    console.error(USAGE);
    return 2;
  }
  if (options.help) {
    console.log(USAGE);
    return 0;
  }

  let result;
  try {
    result = checkBundle({ ...options, root: resolve(cwd, options.root), env });
  } catch (error) {
    console.error(`Bundle check failed: ${error.message}`);
    return 1;
  }

  console.log(
    `Main chunk ${result.entrySrc}: ${result.sizeKb.toFixed(2)} kB (budget ${result.budgetKb} kB).`,
  );
  if (result.chunks) {
    console.log(`JS chunks (${result.chunks.length}):`);
    for (const chunk of result.chunks) {
      const marker = chunk.relativePath === result.entryRelative ? ' (entry)' : '';
      console.log(`  ${chunk.relativePath}: ${chunk.sizeKb.toFixed(2)} kB${marker}`);
    }
  }
  if (result.sizeKb > result.budgetKb) {
    console.error(
      `Bundle check failed: main chunk ${result.sizeKb.toFixed(2)} kB exceeds budget ` +
        `${result.budgetKb} kB. Code-split heavy sections or re-baseline deliberately.`,
    );
    return 1;
  }
  return 0;
}

function isEntryPoint() {
  const entryPoint = process.argv[1];
  if (!entryPoint) return false;
  try {
    return realpathSync(resolve(entryPoint)) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return import.meta.url === pathToFileURL(resolve(entryPoint)).href;
  }
}

if (isEntryPoint()) {
  process.exit(main());
}

export { checkBundle, findEntrySrc, listJsChunks, main, parseBundleArgs, stripBase };
