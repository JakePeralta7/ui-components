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

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function customProperties(css: string): string[] {
  return [...stripComments(css).matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((match) => match[1] ?? '');
}

function varReferences(css: string): string[] {
  return [...stripComments(css).matchAll(/var\(\s*(--[a-z0-9-]+)/gi)].map(
    (match) => match[1] ?? '',
  );
}

const definedTokens = new Set(customProperties(tokensCss));
const themeReferences = new Set(varReferences(themeCss));

// Tokens declared in tokens.css that theme.css intentionally does not map.
// "Internal-only" here means they are not part of the Tailwind theme surface:
// each is either an internal compatibility alias or a raw scale value that a
// consumer reads with CSS var() in plain CSS. Mapping them would duplicate a
// Tailwind default or invent a utility namespace, so they are allowlisted
// explicitly instead. The allowlist is asserted to be exact below.
const INTERNAL_ONLY_TOKENS = new Set([
  // Legacy alias for raw CSS foregrounds; check-tokens flags the --fg alias
  // and points consumers to --fg-default / text-fg.
  '--fg',
  // Tailwind's default numeric spacing scale resolves these to the same px
  // values (--spacing: 0.25rem), so a mapping would only shadow the defaults.
  '--space-0',
  '--space-1',
  '--space-5',
  '--space-12',
  '--space-16',
  // Raw component sizes with no matching Tailwind namespace (the semantic
  // ones that do have one are mapped: --size-content-max/-wide-max).
  '--size-icon-sm',
  '--size-icon-md',
  '--size-control',
  '--size-header',
  '--size-sidebar',
  '--size-sidebar-collapsed',
]);

type Rgb = [number, number, number];

const lightTokens = tokensCss.split('.dark {')[0] ?? '';
const darkTokens = tokensCss.split('.dark {')[1] ?? '';

function hslChannels(css: string, name: string): Rgb {
  const match = new RegExp(`${name}:\\s*([\\d.]+)\\s+([\\d.]+)%\\s+([\\d.]+)%`).exec(css);
  if (!match) throw new Error(`${name} not found`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function hslToRgb([h, s, l]: Rgb): Rgb {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function luminance(rgb: Rgb): number {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: Rgb, background: Rgb): number {
  const fg = luminance(foreground);
  const bg = luminance(background);
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
}

function blend(foreground: Rgb, background: Rgb, alpha: number): Rgb {
  return foreground.map(
    (channel, index) => channel * alpha + (background[index] ?? 0) * (1 - alpha),
  ) as Rgb;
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

  it('maps every token declared in tokens.css into theme.css', () => {
    const unmapped = [...definedTokens]
      .filter((name) => !themeReferences.has(name) && !INTERNAL_ONLY_TOKENS.has(name))
      .sort();
    expect(unmapped, 'map the token in theme.css or allowlist it as internal-only').toEqual([]);
  });

  it('references only tokens declared in tokens.css from theme.css', () => {
    const undefinedReferences = [...themeReferences]
      .filter((name) => !definedTokens.has(name))
      .sort();
    expect(undefinedReferences, 'theme.css references a token missing from tokens.css').toEqual([]);
  });

  it('keeps the internal-only token allowlist exact', () => {
    for (const name of INTERNAL_ONLY_TOKENS) {
      expect(definedTokens.has(name), `${name} is allowlisted but not declared in tokens.css`).toBe(
        true,
      );
      expect(themeReferences.has(name), `${name} is allowlisted but now mapped in theme.css`).toBe(
        false,
      );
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
    const reducedMotionStart = themeCss.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(reducedMotionStart).toBeGreaterThanOrEqual(0);
    // The reduced-motion block is the last block in theme.css; slice from its
    // start so these assertions only pass for rules inside that block.
    const reducedMotionBlock = themeCss.slice(reducedMotionStart);
    for (const selector of ['.animate-spin', '.animate-pulse', '.animate-in', '.animate-out']) {
      expect(reducedMotionBlock).toContain(selector);
    }
    expect(reducedMotionBlock).toContain('transition-duration: var(--motion-reduced)');
    expect(reducedMotionBlock).toContain('animation-duration: var(--motion-reduced)');
    expect(reducedMotionBlock).toContain('animation: none');
  });

  it('keeps informational small text and status badges at AA contrast', () => {
    const white = hslToRgb(hslChannels(lightTokens, '--accent-fg')); // --fg-on-accent aliases --accent-fg
    const lightSurface = hslToRgb(hslChannels(lightTokens, '--bg-surface'));
    const lightApp = hslToRgb(hslChannels(lightTokens, '--bg-app'));
    const lightMuted = hslToRgb(hslChannels(lightTokens, '--bg-muted'));
    const faint = hslToRgb(hslChannels(lightTokens, '--fg-faint'));

    for (const background of [white, lightSurface, lightApp, lightMuted]) {
      expect(contrast(faint, background)).toBeGreaterThanOrEqual(4.5);
    }

    const successTint = blend(
      hslToRgb(hslChannels(lightTokens, '--success-500')),
      lightSurface,
      0.1,
    );
    const dangerTint = blend(hslToRgb(hslChannels(lightTokens, '--danger-500')), lightSurface, 0.1);
    expect(
      contrast(hslToRgb(hslChannels(lightTokens, '--success-700')), successTint),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(hslToRgb(hslChannels(lightTokens, '--danger-700')), dangerTint),
    ).toBeGreaterThanOrEqual(4.5);

    const darkSurface = hslToRgb(hslChannels(darkTokens, '--bg-surface'));
    const darkFaint = hslToRgb(hslChannels(darkTokens, '--fg-faint'));
    expect(contrast(darkFaint, darkSurface)).toBeGreaterThanOrEqual(4.5);

    const darkSuccessTint = blend(
      hslToRgb(hslChannels(darkTokens, '--success-500')),
      darkSurface,
      0.1,
    );
    const darkDangerTint = blend(
      hslToRgb(hslChannels(darkTokens, '--danger-500')),
      darkSurface,
      0.1,
    );
    expect(
      contrast(hslToRgb(hslChannels(darkTokens, '--success-700')), darkSuccessTint),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(hslToRgb(hslChannels(darkTokens, '--danger-700')), darkDangerTint),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps accent surfaces and focus borders at AA / non-text contrast', () => {
    const lightAccentFg = hslToRgb(hslChannels(lightTokens, '--accent-fg'));
    const darkAccentFg = hslToRgb(hslChannels(darkTokens, '--accent-fg'));
    for (const step of ['--accent-500', '--accent-600']) {
      expect(
        contrast(lightAccentFg, hslToRgb(hslChannels(lightTokens, step))),
        step,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(darkAccentFg, hslToRgb(hslChannels(darkTokens, step))),
        step,
      ).toBeGreaterThanOrEqual(4.5);
    }

    const lightSurface = hslToRgb(hslChannels(lightTokens, '--bg-surface'));
    const darkSurface = hslToRgb(hslChannels(darkTokens, '--bg-surface'));
    expect(
      contrast(hslToRgb(hslChannels(lightTokens, '--border-focus')), lightSurface),
    ).toBeGreaterThanOrEqual(3);
    expect(
      contrast(hslToRgb(hslChannels(darkTokens, '--border-focus')), darkSurface),
    ).toBeGreaterThanOrEqual(3);
  });

  it('keeps rendered active-link, secondary-text and warning-tone pairs at AA contrast', () => {
    // Nav active link and the info tone both render bg-accent-50 text-accent-700.
    expect(
      contrast(
        hslToRgb(hslChannels(lightTokens, '--accent-700')),
        hslToRgb(hslChannels(lightTokens, '--accent-50')),
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(
        hslToRgb(hslChannels(darkTokens, '--accent-700')),
        hslToRgb(hslChannels(darkTokens, '--accent-50')),
      ),
    ).toBeGreaterThanOrEqual(4.5);

    // Secondary text (text-fg-muted) sits on the standard surface/app backgrounds.
    const lightFgMuted = hslToRgb(hslChannels(lightTokens, '--fg-muted'));
    const lightSurface = hslToRgb(hslChannels(lightTokens, '--bg-surface'));
    const lightApp = hslToRgb(hslChannels(lightTokens, '--bg-app'));
    for (const background of [lightSurface, lightApp]) {
      expect(contrast(lightFgMuted, background)).toBeGreaterThanOrEqual(4.5);
    }
    const darkFgMuted = hslToRgb(hslChannels(darkTokens, '--fg-muted'));
    const darkSurface = hslToRgb(hslChannels(darkTokens, '--bg-surface'));
    const darkApp = hslToRgb(hslChannels(darkTokens, '--bg-app'));
    for (const background of [darkSurface, darkApp]) {
      expect(contrast(darkFgMuted, background)).toBeGreaterThanOrEqual(4.5);
    }

    // Warning tone renders bg-warning-50/10 text-warning-700 (ui/toneStyles.ts),
    // unlike success/danger which tint with their -500 token.
    const lightWarningTint = blend(
      hslToRgb(hslChannels(lightTokens, '--warning-50')),
      lightSurface,
      0.1,
    );
    expect(
      contrast(hslToRgb(hslChannels(lightTokens, '--warning-700')), lightWarningTint),
    ).toBeGreaterThanOrEqual(4.5);

    const darkWarningTint = blend(
      hslToRgb(hslChannels(darkTokens, '--warning-50')),
      darkSurface,
      0.1,
    );
    expect(
      contrast(hslToRgb(hslChannels(darkTokens, '--warning-700')), darkWarningTint),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
