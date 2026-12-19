#!/usr/bin/env node
/**
 * Proves every TanStack query key comes from one owner module.
 *
 * Two hosts had written the same guard twice: Dispatch's
 * scripts/check-query-keys.mjs (named *QueryKey constants/factories in
 * src/api/queryKeys.ts) and the query-key section of mcp-gateway's
 * scripts/check-api.mjs (a QUERY_KEYS object in src/api/query-keys.ts).
 * This is the shared rule; each host keeps its owner file and key style.
 *
 * Rules, applied to every .ts/.tsx file under the source dir (owner included):
 * 1. Every `queryKey:` value must reference the owner and must not contain
 *    an array literal.
 * 2. No file, owner included, may reference an owner key the owner does not
 *    export (catches ad-hoc keys even when rule 1's shape is satisfied).
 * 3. Outside the owner, no owner key namespace may be spread (...xQueryKey,
 *    ...QUERY_KEYS); add a named factory instead.
 *
 * Usage (from web/):
 *   node ui-components/tooling/check-query-keys.mjs --owner src/api/queryKeys.ts
 *   node ui-components/tooling/check-query-keys.mjs --owner src/api/query-keys.ts --style object
 * Style 'auto' (default) picks object when the owner declares
 * `export const QUERY_KEYS = {`, named otherwise.
 *
 * Exit codes: 0 = clean, 1 = violations, 2 = usage or IO error.
 */
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const USAGE =
  'Usage: node tooling/check-query-keys.mjs [hostRoot] --owner <path> ' +
  '[--src dir] [--style named|object|auto] [--object-name QUERY_KEYS] [--key-suffix QueryKey]';

function readOptionValue(argv, index, flag) {
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) throw new Error(`${flag} requires a value`);
  return value;
}

function parseQueryKeyArgs(argv) {
  const options = {
    root: '.',
    owner: undefined,
    srcDir: 'src',
    style: 'auto',
    objectName: 'QUERY_KEYS',
    keySuffix: 'QueryKey',
    help: false,
  };
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--owner') {
      options.owner = readOptionValue(argv, index, '--owner');
      index += 1;
    } else if (arg.startsWith('--owner=')) {
      options.owner = arg.slice('--owner='.length);
    } else if (arg === '--src') {
      options.srcDir = readOptionValue(argv, index, '--src');
      index += 1;
    } else if (arg.startsWith('--src=')) {
      options.srcDir = arg.slice('--src='.length);
    } else if (arg === '--style') {
      options.style = readOptionValue(argv, index, '--style');
      index += 1;
    } else if (arg.startsWith('--style=')) {
      options.style = arg.slice('--style='.length);
    } else if (arg === '--object-name') {
      options.objectName = readOptionValue(argv, index, '--object-name');
      index += 1;
    } else if (arg.startsWith('--object-name=')) {
      options.objectName = arg.slice('--object-name='.length);
    } else if (arg === '--key-suffix') {
      options.keySuffix = readOptionValue(argv, index, '--key-suffix');
      index += 1;
    } else if (arg.startsWith('--key-suffix=')) {
      options.keySuffix = arg.slice('--key-suffix='.length);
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
  if (!options.owner && !options.help) throw new Error('--owner is required');
  if (!['auto', 'named', 'object'].includes(options.style)) {
    throw new Error(`--style must be auto, named or object, got ${options.style}`);
  }
  return options;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function walkSourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(dir, entry.name);
    if (entry.isDirectory()) return walkSourceFiles(entryPath);
    return entry.isFile() && /\.(ts|tsx)$/.test(entry.name) ? [entryPath] : [];
  });
}

/**
 * Value of a `queryKey:` property, scanned to the first depth-0 ',', ')' or
 * '}'. Unlike the former fixed 260-char window it walks the whole text with a
 * state stack, so long values, nested brackets and strings/templates that
 * contain delimiters are not truncated. Comments and regex literals are not
 * parsed; an unterminated value returns the rest of the text.
 */
function extractQueryKeyValue(text, start) {
  let depth = 0;
  const stack = [{ kind: 'code' }];
  for (let index = start; index < text.length; index += 1) {
    const frame = stack[stack.length - 1];
    const char = text[index];
    const next = text[index + 1];
    if (frame.kind === 'string') {
      if (char === '\\') index += 1;
      else if (char === frame.quote) stack.pop();
    } else if (frame.kind === 'template') {
      if (char === '\\') index += 1;
      else if (char === '`') stack.pop();
      else if (char === '$' && next === '{') {
        stack.push({ kind: 'templateExpr', braces: 1 });
        index += 1;
      }
    } else if (frame.kind === 'templateExpr') {
      if (char === "'" || char === '"') stack.push({ kind: 'string', quote: char });
      else if (char === '`') stack.push({ kind: 'template' });
      else if (char === '{') frame.braces += 1;
      else if (char === '}') {
        frame.braces -= 1;
        if (frame.braces === 0) stack.pop();
      }
    } else if (char === '(' || char === '{' || char === '[') {
      depth += 1;
    } else if (char === ')' || char === '}') {
      if (depth === 0) return text.slice(start, index);
      depth -= 1;
    } else if (char === ']') {
      if (depth === 0) return text.slice(start, index);
      depth -= 1;
    } else if (char === ',' && depth === 0) {
      return text.slice(start, index);
    } else if (char === "'" || char === '"') {
      stack.push({ kind: 'string', quote: char });
    } else if (char === '`') {
      stack.push({ kind: 'template' });
    }
  }
  return text.slice(start);
}

function ownerKeys(ownerSource, style, { objectName, keySuffix }) {
  if (style === 'named') {
    const pattern = new RegExp(
      `export const ([A-Za-z_$][\\w$]*${escapeRegExp(keySuffix)})\\b`,
      'g',
    );
    return new Set([...ownerSource.matchAll(pattern)].map((match) => match[1]));
  }
  const block = ownerSource.match(
    new RegExp(
      `export const ${escapeRegExp(objectName)}\\s*=\\s*\\{([\\s\\S]*?)\\n?\\}\\s*(?:as const)?;`,
    ),
  );
  if (!block) return new Set();
  return new Set([...block[1].matchAll(/^\s{2}([A-Za-z_$][\w$]*)\s*:/gm)].map((match) => match[1]));
}

/**
 * Run the query-key ownership guard for one host tree.
 *
 * @param {object} options
 * @param {string} [options.root] Host web/ root (default '.').
 * @param {string} options.owner Owner module, relative to root.
 * @param {string} [options.srcDir] Source dir relative to root (default 'src').
 * @param {'auto' | 'named' | 'object'} [options.style] Key style (default 'auto').
 * @param {string} [options.objectName] Object-style owner name (default QUERY_KEYS).
 * @param {string} [options.keySuffix] Named-style suffix (default QueryKey).
 * @returns {{ style: 'named' | 'object', ownerPath: string, declaredKeys: string[], scanned: number, errors: string[] }}
 */
function runQueryKeyCheck({
  root = '.',
  owner,
  srcDir = 'src',
  style = 'auto',
  objectName = 'QUERY_KEYS',
  keySuffix = 'QueryKey',
} = {}) {
  const resolvedRoot = resolve(root);
  const ownerPath = resolve(resolvedRoot, owner);
  const sourceDir = resolve(resolvedRoot, srcDir);
  if (!existsSync(ownerPath)) throw new Error(`owner module not found: ${ownerPath}`);
  if (!existsSync(sourceDir)) throw new Error(`source dir not found: ${sourceDir}`);

  const ownerSource = readFileSync(ownerPath, 'utf8');
  const objectDeclared = new RegExp(`export const ${escapeRegExp(objectName)}\\s*=\\s*\\{`).test(
    ownerSource,
  );
  const resolvedStyle = style === 'auto' ? (objectDeclared ? 'object' : 'named') : style;
  const declaredKeys = ownerKeys(ownerSource, resolvedStyle, { objectName, keySuffix });
  const errors = [];
  if (declaredKeys.size === 0) {
    errors.push(
      `${owner}: no exported ${resolvedStyle === 'named' ? `*${keySuffix}` : objectName} keys found`,
    );
  }

  const keyRef =
    resolvedStyle === 'named'
      ? new RegExp(`\\b([A-Za-z_$][\\w$]*${escapeRegExp(keySuffix)})\\b`, 'g')
      : new RegExp(`\\b${escapeRegExp(objectName)}\\.(\\w+)`, 'g');
  const valueOk =
    resolvedStyle === 'named'
      ? new RegExp(`\\b[A-Za-z_$][\\w$]*${escapeRegExp(keySuffix)}\\b`)
      : new RegExp(`\\b${escapeRegExp(objectName)}\\.\\w+`);
  const spreadPattern =
    resolvedStyle === 'named'
      ? new RegExp(`\\.\\.\\.\\w*${escapeRegExp(keySuffix)}\\b`)
      : new RegExp(`\\.\\.\\.${escapeRegExp(objectName)}\\b`);

  let scanned = 0;
  for (const filePath of walkSourceFiles(sourceDir)) {
    const text = readFileSync(filePath, 'utf8');
    const label = relative(resolvedRoot, filePath).split(sep).join('/');
    scanned += 1;

    let position = 0;
    while (true) {
      const match = /queryKey\s*:/g.exec(text.slice(position));
      if (!match) break;
      const start = position + match.index;
      const value = extractQueryKeyValue(text, start + match[0].length);
      if (!valueOk.test(value) || /\[/.test(value)) {
        const line = text.slice(0, start).split('\n').length;
        errors.push(`${label}:${line} declares an ad-hoc queryKey outside ${owner}`);
      }
      position = start + match[0].length;
    }

    if (spreadPattern.test(text) && filePath !== ownerPath) {
      errors.push(`${label} spreads an owner query key; add a named factory in ${owner} instead`);
    }

    const reported = new Set();
    for (const match of text.matchAll(keyRef)) {
      const name = match[1];
      if (!declaredKeys.has(name) && !reported.has(name)) {
        reported.add(name);
        const line = text.slice(0, match.index).split('\n').length;
        errors.push(
          `${label}:${line} references unknown ${name}; query keys are owned by ${owner}`,
        );
      }
    }
  }

  return {
    style: resolvedStyle,
    ownerPath,
    declaredKeys: [...declaredKeys],
    scanned,
    errors,
  };
}

function main(argv = process.argv.slice(2), { cwd = process.cwd() } = {}) {
  let options;
  try {
    options = parseQueryKeyArgs(argv);
  } catch (error) {
    console.error(`check-query-keys: ${error.message}`);
    console.error(USAGE);
    return 2;
  }
  if (options.help) {
    console.log(USAGE);
    return 0;
  }

  let result;
  try {
    result = runQueryKeyCheck({ ...options, root: resolve(cwd, options.root) });
  } catch (error) {
    console.error(`check-query-keys: ${error.message}`);
    return 2;
  }
  if (result.errors.length > 0) {
    console.error('Query-key ownership check failed:');
    for (const error of result.errors) console.error(`  - ${error}`);
    return 1;
  }
  console.log(
    `Query-key ownership OK: ${result.declaredKeys.length} ${result.style} keys in ` +
      `${options.owner}, ${result.scanned} files scanned.`,
  );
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

export { extractQueryKeyValue, ownerKeys, parseQueryKeyArgs, runQueryKeyCheck };
