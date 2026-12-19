import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { extractQueryKeyValue, parseQueryKeyArgs, runQueryKeyCheck } from './check-query-keys.mjs';

const toolingDir = path.dirname(fileURLToPath(import.meta.url));
const scriptPath = path.join(toolingDir, 'check-query-keys.mjs');
const repoRoot = path.resolve(toolingDir, '..');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function makeHost({ owner = 'src/api/queryKeys.ts', ownerSource, files = {} } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-query-keys-'));
  tempDirs.push(root);
  if (ownerSource !== undefined) {
    const target = path.join(root, owner);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, ownerSource);
  }
  for (const [relative, source] of Object.entries(files)) {
    const target = path.join(root, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, source);
  }
  return root;
}

const namedOwner =
  "export const tasksQueryKey = ['tasks'] as const;\n" +
  'export const taskQueryKey = (id: number) => [...tasksQueryKey, id];\n';

const objectOwner =
  'export const QUERY_KEYS = {\n' +
  "  tasks: ['tasks'] as const,\n" +
  '  task: (id: number) => [...QUERY_KEYS.tasks, id],\n' +
  '} as const;\n';

function runCli(args) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
}

describe('parseQueryKeyArgs', () => {
  it('requires an owner and defaults the rest', () => {
    expect(parseQueryKeyArgs(['--owner', 'src/api/queryKeys.ts'])).toMatchObject({
      root: '.',
      owner: 'src/api/queryKeys.ts',
      srcDir: 'src',
      style: 'auto',
      objectName: 'QUERY_KEYS',
      keySuffix: 'QueryKey',
    });
    expect(() => parseQueryKeyArgs([])).toThrow('--owner is required');
    expect(() => parseQueryKeyArgs(['--owner=x', '--style=bogus'])).toThrow('--style must be');
  });
});

function valueAfter(source) {
  const marker = 'queryKey: ';
  return extractQueryKeyValue(source, source.indexOf(marker) + marker.length);
}

describe('extractQueryKeyValue', () => {
  it('has no length cap and keeps nested brackets balanced', () => {
    const nested = `[\n  '${'a'.repeat(300)}',\n  { deep: [factory(id, { x: [1, 2] })] },\n]`;
    expect(valueAfter(`useQuery({ queryKey: ${nested}, staleTime: 1000 });`)).toBe(nested);
  });

  it('ignores delimiters inside strings, templates and escapes', () => {
    expect(valueAfter("useQuery({ queryKey: fn('a,b}', [1]), next: 1 })")).toBe("fn('a,b}', [1])");
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the fixture is host template-literal source
    const templateSource = 'useQuery({ queryKey: `item/${id({ a: 1 })}/detail`, next: 1 })';
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the expected extracted value
    const templateValue = '`item/${id({ a: 1 })}/detail`';
    expect(valueAfter(templateSource)).toBe(templateValue);
    expect(valueAfter('useQuery({ queryKey: fn("a\\",b"), next: 1 })')).toBe('fn("a\\",b")');
  });

  it('returns the rest of the text for an unterminated value', () => {
    expect(valueAfter('useQuery({ queryKey: [1, 2')).toBe('[1, 2');
  });
});

describe('runQueryKeyCheck named style', () => {
  it('passes when every queryKey references an owner export', () => {
    const root = makeHost({
      ownerSource: namedOwner,
      files: {
        'src/features/tasks.ts': 'useQuery({ queryKey: taskQueryKey(1), queryFn });\n',
        'src/api/queryKeys.test.ts': 'expect(tasksQueryKey).toBeDefined();\n',
      },
    });
    const result = runQueryKeyCheck({ root, owner: 'src/api/queryKeys.ts' });
    expect(result.style).toBe('named');
    expect(result.declaredKeys).toEqual(['tasksQueryKey', 'taskQueryKey']);
    expect(result.errors).toEqual([]);
    expect(result.scanned).toBe(3);
  });

  it('rejects array literals, bare values and unknown owner references', () => {
    const root = makeHost({
      ownerSource: namedOwner,
      files: {
        'src/a.ts':
          "useQuery({ queryKey: ['tasks'] });\n" +
          'useQuery({ queryKey: someLocalKey });\n' +
          'useQuery({ queryKey: missingQueryKey });\n',
      },
    });
    const result = runQueryKeyCheck({ root, owner: 'src/api/queryKeys.ts' });
    expect(result.errors).toEqual([
      'src/a.ts:1 declares an ad-hoc queryKey outside src/api/queryKeys.ts',
      'src/a.ts:2 declares an ad-hoc queryKey outside src/api/queryKeys.ts',
      'src/a.ts:3 references unknown missingQueryKey; query keys are owned by src/api/queryKeys.ts',
    ]);
  });

  it('does not truncate a long nested value before the owner reference', () => {
    const root = makeHost({
      ownerSource: namedOwner,
      files: {
        'src/a.ts': `useQuery({ queryKey: factory(\n  { a: '${'x'.repeat(300)}' },\n  taskQueryKey,\n), queryFn });\n`,
      },
    });
    expect(runQueryKeyCheck({ root, owner: 'src/api/queryKeys.ts' }).errors).toEqual([]);
  });

  it('rejects spreading an owner key outside the owner', () => {
    const root = makeHost({
      ownerSource: namedOwner,
      files: {
        'src/a.ts': 'const key = [...taskQueryKey(1)];\n',
        'src/api/queryKeys.ts': namedOwner,
      },
    });
    const result = runQueryKeyCheck({ root, owner: 'src/api/queryKeys.ts' });
    expect(result.errors).toContain(
      'src/a.ts spreads an owner query key; add a named factory in src/api/queryKeys.ts instead',
    );
  });

  it('does not flag a spread inside the owner itself', () => {
    const root = makeHost({ ownerSource: namedOwner });
    expect(runQueryKeyCheck({ root, owner: 'src/api/queryKeys.ts' }).errors).toEqual([]);
  });

  it('fails when the owner exports no keys or is missing', () => {
    const empty = makeHost({ ownerSource: 'export const nothing = 1;\n' });
    expect(runQueryKeyCheck({ root: empty, owner: 'src/api/queryKeys.ts' }).errors).toEqual([
      'src/api/queryKeys.ts: no exported *QueryKey keys found',
    ]);
    expect(() => runQueryKeyCheck({ root: empty, owner: 'src/api/nope.ts' })).toThrow(
      'owner module not found',
    );
    expect(() =>
      runQueryKeyCheck({ root: empty, owner: 'src/api/queryKeys.ts', srcDir: 'app' }),
    ).toThrow('source dir not found');
  });
});

describe('runQueryKeyCheck object style', () => {
  it('auto-detects the QUERY_KEYS object and accepts owner references', () => {
    const root = makeHost({
      owner: 'src/api/query-keys.ts',
      ownerSource: objectOwner,
      files: {
        'src/a.ts': 'useQuery({ queryKey: QUERY_KEYS.tasks });\n',
      },
    });
    const result = runQueryKeyCheck({ root, owner: 'src/api/query-keys.ts' });
    expect(result.style).toBe('object');
    expect(result.declaredKeys).toEqual(['tasks', 'task']);
    expect(result.errors).toEqual([]);
  });

  it('rejects ad-hoc keys, spreads and unknown object members', () => {
    const root = makeHost({
      owner: 'src/api/query-keys.ts',
      ownerSource: objectOwner,
      files: {
        'src/a.ts':
          "useQuery({ queryKey: ['tasks'] });\n" +
          'const spread = { ...QUERY_KEYS };\n' +
          'useQuery({ queryKey: QUERY_KEYS.missing });\n',
      },
    });
    const errors = runQueryKeyCheck({ root, owner: 'src/api/query-keys.ts' }).errors;
    expect(errors).toEqual([
      'src/a.ts:1 declares an ad-hoc queryKey outside src/api/query-keys.ts',
      'src/a.ts spreads an owner query key; add a named factory in src/api/query-keys.ts instead',
      'src/a.ts:3 references unknown missing; query keys are owned by src/api/query-keys.ts',
    ]);
  });

  it('supports a custom object name and explicit style', () => {
    const root = makeHost({
      owner: 'src/api/keys.ts',
      ownerSource: "export const KEYS = {\n  tasks: ['tasks'],\n} as const;\n",
      files: { 'src/a.ts': 'useQuery({ queryKey: KEYS.tasks });\n' },
    });
    expect(
      runQueryKeyCheck({
        root,
        owner: 'src/api/keys.ts',
        style: 'object',
        objectName: 'KEYS',
      }).errors,
    ).toEqual([]);
  });
});

describe('check-query-keys CLI', () => {
  it('exits 0 on a clean host and prints the summary', () => {
    const root = makeHost({
      ownerSource: namedOwner,
      files: { 'src/a.ts': 'useQuery({ queryKey: tasksQueryKey });\n' },
    });
    const run = runCli([root, '--owner', 'src/api/queryKeys.ts']);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('Query-key ownership OK: 2 named keys');
  });

  it('exits 1 with violations and 2 for usage errors', () => {
    const root = makeHost({
      ownerSource: namedOwner,
      files: { 'src/a.ts': "useQuery({ queryKey: ['tasks'] });\n" },
    });
    const failed = runCli([root, '--owner', 'src/api/queryKeys.ts']);
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain('Query-key ownership check failed:');
    const usage = runCli([root, '--bogus']);
    expect(usage.status).toBe(2);
    expect(usage.stderr).toContain('unknown option: --bogus');
    expect(runCli(['--help']).status).toBe(0);
  });
});
