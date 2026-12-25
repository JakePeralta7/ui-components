#!/usr/bin/env node
/**
 * Presentational-layer guard: `src/ui/**` and `src/layout/**` production
 * modules must stay pure presentation and may only depend on other
 * presentational primitives, hooks, lib helpers, and the framework-agnostic
 * `src/router.tsx` contract. They must never import transport/query/API
 * helpers (`lib/http`, `lib/query-client`, `lib/openapi`), router/optional-peer
 * adapters (`src/adapters/**`, `react-router-dom`, ...), or the optional
 * `flow/` module graph.
 *
 * Uses oxc-parser (the same TS-7-safe parser as scripts/generate-barrel.mjs),
 * so the guard works without the TypeScript 7 compiler API. Test and story
 * files (`.test.*`, `.stories.*`) are excluded because they legitimately mount
 * Storybook/adapter wiring; only shipped source is guarded.
 *
 * Usage (from the ui-components repo root):
 *   node scripts/check-presentational-layer.mjs
 *   node scripts/check-presentational-layer.mjs --root <dir>
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseSync } from 'oxc-parser';

export const PRESENTATIONAL_DIRS = ['src/ui', 'src/layout'];

const FORBIDDEN_PACKAGES = [
  { name: 'react-router-dom', reason: 'router adapter' },
  { name: 'react-router', reason: 'router adapter' },
  { name: '@tanstack/react-router', reason: 'router adapter' },
];

const FORBIDDEN_SOURCE_RULES = [
  { path: 'src/lib/http', reason: 'lib/http transport layer' },
  { path: 'src/lib/query-client', reason: 'lib/query-client' },
  { path: 'src/lib/openapi', reason: 'lib/openapi' },
  { path: 'src/adapters', reason: 'router/optional-peer adapter' },
  { path: 'src/flow', reason: 'flow layer' },
];

function toPosix(value) {
  return value.replaceAll('\\', '/');
}

function stripModuleSuffix(value) {
  return value.replace(/\.(?:[cm]?ts|tsx|[cm]?js|jsx|d\.ts)$/, '').replace(/\/index$/, '');
}

function stripQuotes(value) {
  return value.replace(/^['"`]|['"`]$/g, '');
}

function classifyRequest(request, filePath, root) {
  const bare = request.trim();
  if (bare.startsWith('.')) {
    const resolved = toPosix(path.relative(root, path.resolve(path.dirname(filePath), bare)));
    const normalized = stripModuleSuffix(resolved);
    for (const rule of FORBIDDEN_SOURCE_RULES) {
      if (normalized === rule.path || normalized.startsWith(`${rule.path}/`)) {
        return rule.reason;
      }
    }
    return null;
  }
  const mapped = bare.startsWith('@jakeperalta7/ui-components/')
    ? `src/${bare.slice('@jakeperalta7/ui-components/'.length)}`
    : null;
  if (mapped) {
    const normalized = stripModuleSuffix(toPosix(mapped));
    for (const rule of FORBIDDEN_SOURCE_RULES) {
      if (normalized === rule.path || normalized.startsWith(`${rule.path}/`)) {
        return rule.reason;
      }
    }
  }
  for (const pkg of FORBIDDEN_PACKAGES) {
    if (bare === pkg.name || bare.startsWith(`${pkg.name}/`)) return pkg.reason;
  }
  return null;
}

function lineOf(source, offset) {
  return source.slice(0, offset).split('\n').length;
}

function collectModuleRequests(source, filePath) {
  const lang = /\.(tsx|jsx)$/.test(filePath) ? 'tsx' : 'ts';
  const parsed = parseSync(filePath, source, { sourceType: 'module', lang });
  if (parsed.errors.length > 0) {
    return { requests: [], parseError: parsed.errors[0].message ?? 'parse error' };
  }
  const requests = [];
  const seen = new Set();
  const add = (value, start) => {
    if (!value) return;
    const key = `${start}:${value}`;
    if (seen.has(key)) return;
    seen.add(key);
    requests.push({ value, line: lineOf(source, start) });
  };
  for (const statement of parsed.module.staticImports) {
    add(statement.moduleRequest.value, statement.moduleRequest.start);
  }
  for (const statement of parsed.module.staticExports) {
    for (const entry of statement.entries) {
      if (entry.moduleRequest) add(entry.moduleRequest.value, entry.moduleRequest.start);
    }
  }
  for (const dynamicImport of parsed.module.dynamicImports) {
    const raw = source.slice(dynamicImport.moduleRequest.start, dynamicImport.moduleRequest.end);
    if (raw.includes('${')) continue;
    add(stripQuotes(raw).trim(), dynamicImport.moduleRequest.start);
  }
  return { requests, parseError: null };
}

function listSourceFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listSourceFiles(full));
    } else if (
      /\.(?:ts|tsx)$/.test(entry.name) &&
      !/\.(?:test|stories)\.(?:ts|tsx)$/.test(entry.name)
    ) {
      files.push(full);
    }
  }
  return files;
}

/**
 * Scans the presentational directories under `root` and returns a list of
 * violation strings (empty when clean), sorted deterministically.
 */
export function checkPresentationalLayer(root = path.resolve(process.cwd())) {
  const absoluteRoot = path.resolve(root);
  const problems = [];
  let filesChecked = 0;
  for (const relativeDir of PRESENTATIONAL_DIRS) {
    const dir = path.join(absoluteRoot, relativeDir);
    if (!existsSync(dir)) continue;
    const files = listSourceFiles(dir).sort((a, b) => a.localeCompare(b));
    for (const file of files) {
      filesChecked += 1;
      const relative = toPosix(path.relative(absoluteRoot, file));
      const source = readFileSync(file, 'utf8');
      const { requests, parseError } = collectModuleRequests(source, file);
      if (parseError) {
        problems.push(`${relative}:1: cannot parse presentational source: ${parseError}`);
        continue;
      }
      for (const request of requests) {
        const reason = classifyRequest(request.value, file, absoluteRoot);
        if (reason) {
          problems.push(
            `${relative}:${request.line}: forbidden import '${request.value}' (${reason})`,
          );
        }
      }
    }
  }
  return { problems, filesChecked };
}

function parseArgs(argv) {
  const args = { root: undefined };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1]) args.root = argv[++i];
    else return { error: `unknown or incomplete argument: ${argv[i]}` };
  }
  return args;
}

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.error) {
    console.error('Usage: check-presentational-layer.mjs [--root <dir>]');
    console.error(args.error);
    return 2;
  }
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const root = args.root ? path.resolve(args.root) : path.resolve(scriptDir, '..');
  let result;
  try {
    result = checkPresentationalLayer(root);
  } catch (error) {
    console.error(`check-presentational-layer: cannot scan ${root}: ${error.message}`);
    return 2;
  }
  if (result.problems.length > 0) {
    for (const problem of result.problems) {
      console.error(`check-presentational-layer: ${problem}`);
    }
    return 1;
  }
  console.log(
    `Presentational layer check passed (${result.filesChecked} files under ${PRESENTATIONAL_DIRS.join(' and ')}).`,
  );
  return 0;
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  process.exit(main());
}
