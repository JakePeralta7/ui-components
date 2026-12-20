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

  it('generates the semantic radius, size, shadow, type and border utilities', async () => {
    const output = await compileCandidates([
      'rounded-control',
      'rounded-card',
      'rounded-overlay',
      'h-control-sm',
      'h-control-md',
      'h-control-lg',
      'h-row',
      'h-row-compact',
      'shadow-xs',
      'shadow-overlay',
      'text-label',
      'tracking-display',
      'tracking-caps',
      'border-control',
      'border-border-control',
    ]);
    for (const cls of [
      '.rounded-control',
      '.rounded-card',
      '.rounded-overlay',
      '.h-control-sm',
      '.h-control-md',
      '.h-control-lg',
      '.h-row',
      '.h-row-compact',
      '.shadow-xs',
      '.shadow-overlay',
      '.text-label',
      '.tracking-display',
      '.tracking-caps',
      '.border-control',
      '.border-border-control',
    ]) {
      expect(output, cls).toContain(cls);
    }
    expect(output).toContain('border-radius: var(--token-radius-control)');
    expect(output).toContain('border-radius: var(--token-radius-card)');
    expect(output).toContain('border-radius: var(--token-radius-overlay)');
    expect(output).toContain('height: var(--size-control-sm)');
    expect(output).toContain('height: var(--size-control)');
    expect(output).toContain('height: var(--size-control-lg)');
    expect(output).toContain('height: var(--size-row)');
    expect(output).toContain('height: var(--size-row-compact)');
    expect(output).toContain('--tw-shadow: var(--token-shadow-xs)');
    expect(output).toContain('--tw-shadow: var(--token-shadow-overlay)');
    expect(output).toContain('font-size: var(--font-size-label)');
    expect(output).toContain('var(--line-height-label)');
    expect(output).toContain('var(--tracking-display)');
    expect(output).toContain('var(--tracking-caps)');
    expect(output).toContain('border-color: hsl(var(--border-control))');
  }, 30000);

  it('generates the motion duration and easing utilities', async () => {
    const output = await compileCandidates([
      'duration-press',
      'duration-hover',
      'duration-enter',
      'duration-exit',
      'duration-emphasized',
      'ease-enter',
      'ease-exit',
      'ease-emphasized',
    ]);
    for (const [cls, declaration] of [
      ['.duration-press', 'transition-duration: var(--motion-press)'],
      ['.duration-hover', 'transition-duration: var(--motion-hover)'],
      ['.duration-enter', 'transition-duration: var(--motion-enter)'],
      ['.duration-exit', 'transition-duration: var(--motion-exit)'],
      ['.duration-emphasized', 'transition-duration: var(--motion-emphasized)'],
      ['.ease-enter', 'transition-timing-function: var(--ease-enter)'],
      ['.ease-exit', 'transition-timing-function: var(--ease-exit)'],
      ['.ease-emphasized', 'transition-timing-function: var(--ease-emphasized)'],
    ]) {
      expect(output, cls).toContain(cls);
      expect(output, declaration).toContain(declaration);
    }
  }, 30000);

  it('generates the shimmer utility and ships the unlayered toast tone rails', async () => {
    const output = await compileCandidates(['shimmer']);
    expect(output).toContain('.shimmer');
    expect(output).toContain('animation: shimmer 1.6s ease-in-out infinite');
    expect(output).toContain('background-size: 200% 100%');

    // Plain CSS (not @utility) so it can outrank sonner's unlayered stylesheet.
    expect(output).toContain('.toast-rail-success');
    expect(output).toContain('border-inline-start: 3px solid hsl(var(--success-500))');
    expect(output).toContain('border-inline-start: 3px solid hsl(var(--accent-500))');
    expect(output).toContain('border-inline-start: 3px solid hsl(var(--warning-500))');
    expect(output).toContain('border-inline-start: 3px solid hsl(var(--danger-500))');
  }, 30000);

  it('generates focus-ring-inset with a negative outline offset', async () => {
    const output = await compileCandidates(['focus-ring-inset']);
    expect(output).toContain('.focus-ring-inset');
    expect(output).toContain('outline-offset: calc(-1 * var(--focus-ring-offset))');
  }, 30000);
});
