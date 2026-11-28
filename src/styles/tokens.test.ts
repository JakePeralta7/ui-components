import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const stylesDir = path.dirname(fileURLToPath(import.meta.url));
const tokensCss = readFileSync(path.join(stylesDir, 'tokens.css'), 'utf8');
const themeCss = readFileSync(path.join(stylesDir, 'theme.css'), 'utf8');

function declares(css: string, name: string): boolean {
  return css.includes(`${name}:`);
}

describe('shared token mapping', () => {
  it('declares the typography scale in both themes', () => {
    for (const name of [
      '--font-size-page-title',
      '--font-size-section-title',
      '--font-size-body',
      '--font-size-small',
      '--font-size-caption',
      '--line-height-page-title',
      '--line-height-body',
    ]) {
      expect(declares(tokensCss, name), `${name} missing`).toBe(true);
    }
    expect(tokensCss).toContain('24px');
    expect(tokensCss).toContain('18px');
    expect(themeCss).toContain('font-size: 16px');
  });

  it('maps every semantic utility through @theme inline or @utility', () => {
    expect(themeCss).toContain('@theme inline');
    for (const name of [
      '--text-page-title',
      '--text-section-title',
      '--text-body',
      '--text-small',
      '--text-caption',
      '--spacing-card',
      '--color-overlay-scrim',
      '--color-graph-brand-port',
    ]) {
      expect(declares(themeCss, name), `${name} not mapped`).toBe(true);
    }
    for (const utility of [
      'focus-ring',
      'scrollbar-thin',
      'skip-link',
      'z-modal',
      'duration-fast',
    ]) {
      expect(themeCss).toContain(`@utility ${utility}`);
    }
  });

  it('declares accent-only override points and dark equivalents', () => {
    for (const name of [
      '--accent-50',
      '--accent-100',
      '--accent-500',
      '--accent-600',
      '--accent-700',
      '--accent-fg',
      '--graph-brand-port',
      '--overlay-scrim',
    ]) {
      expect(declares(tokensCss, name), `${name} missing`).toBe(true);
    }
    expect(tokensCss.match(/^\.dark \{/gm)).toHaveLength(1);
  });

  it('keeps reduced-motion coverage for spinners and transitions', () => {
    expect(themeCss).toContain('@media (prefers-reduced-motion: reduce)');
    for (const selector of ['.animate-spin', '.animate-pulse', '.animate-in', '.animate-out']) {
      expect(themeCss).toContain(selector);
    }
  });
});
