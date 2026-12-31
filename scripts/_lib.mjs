import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Repository root (one level up from scripts/). */
export function repoRootFromMeta(metaUrl) {
  return path.resolve(path.dirname(fileURLToPath(metaUrl)), '..');
}

/** Strict `--root <dir>` parser. Returns `{ root }` or `{ error }`. */
export function parseRootArg(argv) {
  const args = { root: undefined };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1]) {
      args.root = argv[++i];
    } else {
      return { error: `unknown or incomplete argument: ${argv[i]}` };
    }
  }
  return args;
}

/** True when the module is the process entry point. */
export function isMain(metaUrl) {
  return (
    process.argv[1] !== undefined && metaUrl === pathToFileURL(path.resolve(process.argv[1])).href
  );
}

/** Recursively collect file paths under `dir`. Optional `include(fullPath, name)` filter. */
export function walkFiles(dir, include) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, include));
    else if (entry.isFile() && (!include || include(full, entry.name))) out.push(full);
  }
  return out;
}
