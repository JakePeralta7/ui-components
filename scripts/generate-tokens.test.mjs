import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { countTokens, renderTokens, validateTokens } from './generate-tokens.mjs';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, '..');
const scriptPath = path.join(scriptsDir, 'generate-tokens.mjs');
const stylesDir = path.join(repoRoot, 'src/styles');

const tempDirs = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function runCli(args) {
  return spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
}

function makeTree() {
  const root = mkdtempSync(path.join(tmpdir(), 'ui-generate-tokens-'));
  tempDirs.push(root);
  const targetStyles = path.join(root, 'src/styles');
  mkdirSync(targetStyles, { recursive: true });
  copyFileSync(
    path.join(stylesDir, 'tokens.tokens.json'),
    path.join(targetStyles, 'tokens.tokens.json'),
  );
  return root;
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function token(value, representation, extra = {}) {
  return { $value: value, $extensions: { 'ui-components': { representation } }, ...extra };
}

function minimalDoc() {
  return {
    light: { background: { 'bg-app': token('210 20% 98%', 'hsl-channels') } },
    dark: { background: { 'bg-app': token('222 25% 7%', 'hsl-channels') } },
    reducedMotion: { motion: { 'motion-fast': token('120ms', 'duration') } },
  };
}

/**
 * Ordered declaration list (block label, property, whitespace-normalized
 * value) with comments stripped, so BASE-vs-generated equivalence is
 * proved on declarations rather than formatting.
 */
function parseDeclarations(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const declarations = [];
  const normalize = (text) => text.trim().replace(/\s+/g, ' ');
  const collect = (label, body) => {
    for (const match of body.matchAll(/([a-z-]+|--[\w-]+)\s*:\s*([^;]+);/g)) {
      declarations.push(`${label} :: ${match[1].trim()}: ${normalize(match[2])}`);
    }
  };
  let i = 0;
  while (i < clean.length) {
    const open = clean.indexOf('{', i);
    if (open === -1) break;
    const selector = normalize(clean.slice(i, open));
    let depth = 1;
    let j = open + 1;
    while (j < clean.length && depth > 0) {
      if (clean[j] === '{') depth += 1;
      else if (clean[j] === '}') depth -= 1;
      j += 1;
    }
    const body = clean.slice(open + 1, j - 1);
    if (body.includes('{')) {
      let k = 0;
      while (k < body.length) {
        const innerOpen = body.indexOf('{', k);
        if (innerOpen === -1) break;
        const innerSelector = normalize(body.slice(k, innerOpen));
        let innerDepth = 1;
        let innerEnd = innerOpen + 1;
        while (innerEnd < body.length && innerDepth > 0) {
          if (body[innerEnd] === '{') innerDepth += 1;
          else if (body[innerEnd] === '}') innerDepth -= 1;
          innerEnd += 1;
        }
        collect(`${selector} >> ${innerSelector}`, body.slice(innerOpen + 1, innerEnd - 1));
        k = innerEnd;
      }
    } else {
      collect(selector, body);
    }
    i = j;
  }
  return declarations;
}

describe('validateTokens', () => {
  it('accepts a minimal valid document', () => {
    expect(validateTokens(minimalDoc())).toEqual([]);
  });

  it('rejects a missing mode block', () => {
    const doc = minimalDoc();
    delete doc.dark;
    expect(validateTokens(doc)).toContain(" $: missing mode block 'dark'".trim());
  });

  it('rejects a token without $value or without a declared representation', () => {
    const missingValue = minimalDoc();
    delete missingValue.light.background['bg-app'].$value;
    expect(validateTokens(missingValue).join('\n')).toMatch(/\$value must be a non-empty string/);

    const missingKind = minimalDoc();
    delete missingKind.light.background['bg-app'].$extensions;
    expect(validateTokens(missingKind).join('\n')).toMatch(/representation is required/);
  });

  it('rejects hex and out-of-range values declared as hsl-channels', () => {
    const hex = minimalDoc();
    hex.light.background['bg-app'].$value = '#f8fafc';
    expect(validateTokens(hex).join('\n')).toMatch(/not an HSL channel triple/);

    const range = minimalDoc();
    range.light.background['bg-app'].$value = '400 20% 98%';
    expect(validateTokens(range).join('\n')).toMatch(/hue out of range/);
  });

  it('rejects a duplicate custom property within one mode', () => {
    const doc = minimalDoc();
    doc.light.foreground = { 'bg-app': token('0 0% 100%', 'hsl-channels') };
    expect(validateTokens(doc).join('\n')).toMatch(/duplicate --bg-app in the same mode/);
  });

  it('rejects an unknown representation', () => {
    const doc = minimalDoc();
    doc.light.background['bg-app'].$extensions['ui-components'].representation = 'hex';
    expect(validateTokens(doc).join('\n')).toMatch(
      /unknown \$extensions\.ui-components\.representation 'hex'/,
    );
  });
});

describe('renderTokens', () => {
  it('marks the output generated and keeps HSL channel triples verbatim', () => {
    const rendered = renderTokens(minimalDoc());
    expect(rendered).toContain(
      '@generated by scripts/generate-tokens.mjs from src/styles/tokens.tokens.json',
    );
    expect(rendered).toContain('do not edit by hand');
    expect(rendered).toContain('pnpm generate:tokens');
    expect(rendered).toContain('--bg-app: 210 20% 98%;');
    expect(rendered).not.toContain('#');
    expect(rendered.endsWith('\n')).toBe(true);
  });

  it('renders group and token $description values as comments above them', () => {
    const doc = minimalDoc();
    doc.light.background.$description = 'Surfaces and foregrounds';
    doc.light.background['bg-app'].$description = 'App background.';
    const rendered = renderTokens(doc);
    expect(rendered).toContain('/* Surfaces and foregrounds */');
    expect(rendered).toContain('/* App background. */');
    expect(rendered.indexOf('/* Surfaces')).toBeLessThan(rendered.indexOf('--bg-app'));
  });

  it('keeps parenthesized CSS functions atomic when wrapping long declarations', () => {
    const doc = minimalDoc();
    doc.light.effects = {
      'token-shadow-md': token(
        '0 0.25rem 0.75rem -0.125rem rgb(16 24 40 / 0.08), 0 0.125rem 0.375rem -0.125rem rgb(16 24 40 / 0.05)',
        'shadow',
      ),
    };
    const rendered = renderTokens(doc);
    // Wrapped at the comma boundary, never inside rgb(...).
    expect(rendered).toContain('rgb(16 24 40 / 0.08),');
    expect(rendered).toContain('rgb(16 24 40 / 0.05);');
    expect(rendered).not.toMatch(/rgb\(16 24 40 \/\n/);
  });

  it('throws instead of rendering an invalid document', () => {
    const doc = minimalDoc();
    delete doc.dark;
    expect(() => renderTokens(doc)).toThrow(/missing mode block 'dark'/);
  });

  it('counts the committed document per mode', () => {
    const doc = readJson(path.join(stylesDir, 'tokens.tokens.json'));
    expect(countTokens(doc)).toEqual({ light: 131, dark: 44, reducedMotion: 8, total: 183 });
  });
});

describe('committed tokens.css', () => {
  it('is fresh relative to tokens.tokens.json (freshness gate)', () => {
    const result = runCli(['--check']);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('183 tokens');
  });

  // scripts/fixtures/tokens-base.css is a verbatim copy of tokens.css at the
  // pre-generation BASE commit. An intentional future token change must
  // update it deliberately — that is what makes this a change detector.
  it('is declaration-identical to the BASE tokens.css fixture', () => {
    const generated = parseDeclarations(readFileSync(path.join(stylesDir, 'tokens.css'), 'utf8'));
    const base = parseDeclarations(
      readFileSync(path.join(repoRoot, 'scripts/fixtures/tokens-base.css'), 'utf8'),
    );
    expect(generated).toEqual(base);
    expect(generated.filter((entry) => entry.includes(' :: --')).length).toBe(183);
  });

  it('only overrides dark and reduced-motion tokens that light mode declares', () => {
    const doc = readJson(path.join(stylesDir, 'tokens.tokens.json'));
    const names = (node, acc = []) => {
      for (const [key, child] of Object.entries(node)) {
        if (key.startsWith('$')) continue;
        if (child && typeof child === 'object' && '$value' in child) acc.push(key);
        else if (child && typeof child === 'object') names(child, acc);
      }
      return acc;
    };
    const light = new Set(names(doc.light));
    for (const mode of ['dark', 'reducedMotion']) {
      expect(
        names(doc[mode]).filter((name) => !light.has(name)),
        mode,
      ).toEqual([]);
    }
  });
});

describe('CLI in a temp tree', () => {
  it('writes, checks clean, and is idempotent', () => {
    const root = makeTree();
    const outputPath = path.join(root, 'src/styles/tokens.css');
    const first = runCli(['--root', root]);
    expect(first.status, first.stderr).toBe(0);
    const firstText = readFileSync(outputPath, 'utf8');
    const second = runCli(['--root', root]);
    expect(second.status, second.stderr).toBe(0);
    expect(readFileSync(outputPath, 'utf8')).toBe(firstText);
    const check = runCli(['--root', root, '--check']);
    expect(check.status, check.stderr).toBe(0);
  });

  it('fails --check when the JSON is edited without regeneration', () => {
    const root = makeTree();
    const outputPath = path.join(root, 'src/styles/tokens.css');
    const jsonPath = path.join(root, 'src/styles/tokens.tokens.json');
    expect(runCli(['--root', root]).status).toBe(0);
    const before = readFileSync(outputPath, 'utf8');

    const doc = readJson(jsonPath);
    doc.light.background['bg-app'].$value = '211 20% 98%';
    writeFileSync(jsonPath, `${JSON.stringify(doc, null, 2)}\n`);

    const stale = runCli(['--root', root, '--check']);
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('stale');
    expect(readFileSync(outputPath, 'utf8')).toBe(before);
  });

  it('exits non-zero on malformed JSON without corrupting the output', () => {
    const root = makeTree();
    const stylesTarget = path.join(root, 'src/styles');
    const outputPath = path.join(stylesTarget, 'tokens.css');
    const jsonPath = path.join(stylesTarget, 'tokens.tokens.json');
    expect(runCli(['--root', root]).status).toBe(0);
    const before = readFileSync(outputPath, 'utf8');

    writeFileSync(jsonPath, '{ this is not json');
    const broken = runCli(['--root', root]);
    expect(broken.status).not.toBe(0);
    expect(readFileSync(outputPath, 'utf8')).toBe(before);
    expect(readdirSync(stylesTarget).filter((name) => name.includes('.tmp'))).toEqual([]);
  });

  it('exits non-zero on a token missing $value without corrupting the output', () => {
    const root = makeTree();
    const stylesTarget = path.join(root, 'src/styles');
    const outputPath = path.join(stylesTarget, 'tokens.css');
    const jsonPath = path.join(stylesTarget, 'tokens.tokens.json');
    expect(runCli(['--root', root]).status).toBe(0);
    const before = readFileSync(outputPath, 'utf8');

    const doc = readJson(jsonPath);
    delete doc.light.background['bg-app'].$value;
    writeFileSync(jsonPath, `${JSON.stringify(doc, null, 2)}\n`);
    const broken = runCli(['--root', root]);
    expect(broken.status).toBe(1);
    expect(broken.stderr).toContain('$value must be a non-empty string');
    expect(readFileSync(outputPath, 'utf8')).toBe(before);
  });
});
