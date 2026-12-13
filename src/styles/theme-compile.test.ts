import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

const stylesDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(stylesDir, '../..');
const themeCss = readFileSync(path.join(stylesDir, 'theme.css'), 'utf8');

async function loadStylesheet(id: string, base: string) {
  let filePath: string;
  if (id.startsWith('.')) {
    filePath = path.resolve(base, id);
  } else if (id === 'tailwindcss') {
    filePath = path.join(repoRoot, 'node_modules/tailwindcss/index.css');
  } else if (id === 'tw-animate-css') {
    filePath = path.join(repoRoot, 'node_modules/tw-animate-css/dist/tw-animate.css');
  } else {
    filePath = path.join(repoRoot, 'node_modules', id);
  }
  return {
    path: filePath,
    base: path.dirname(filePath),
    content: readFileSync(filePath, 'utf8'),
  };
}

// Compile the host contract entry (tailwindcss + tokens + theme) and ask
// Tailwind which utilities it generates for the candidates. This proves the
// semantic easing and touch-target utilities actually reach the output CSS,
// not just that the declarations exist in theme.css.
async function compileCandidates(candidates: string[]): Promise<string> {
  const css = ['@import "tailwindcss";', '@import "./tokens.css";', themeCss].join(
    String.fromCharCode(10),
  );
  const { build } = await compile(css, {
    base: stylesDir,
    loadStylesheet,
    loadModule: async (id: string) => {
      throw new Error(`unexpected module import: ${id}`);
    },
  });
  return build(candidates);
}

describe('Tailwind compile output', () => {
  it('generates the semantic easing utilities', async () => {
    const output = await compileCandidates(['ease-standard', 'ease-emphasized']);
    expect(output).toContain('.ease-standard');
    expect(output).toContain('transition-timing-function: var(--ease-standard)');
    expect(output).toContain('.ease-emphasized');
    expect(output).toContain('transition-timing-function: var(--ease-emphasized)');
  }, 30000);

  it('generates touch-target and its pointer-coarse gated form', async () => {
    const output = await compileCandidates(['touch-target', 'pointer-coarse:touch-target']);
    expect(output).toContain('.touch-target');
    expect(output).toContain('min-height: var(--size-control-touch)');
    expect(output).toContain('@media (pointer: coarse)');
  }, 30000);
});
