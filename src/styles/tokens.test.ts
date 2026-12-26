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
  // ones that do have one are mapped: --size-content-max/-wide-max in
  // @theme, --size-header via the #main-content scroll-padding rule,
  // --size-control via --spacing-control-md, and --size-control-touch via
  // the touch-target utility).
  '--size-icon-sm',
  '--size-icon-md',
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

// OKLCH chroma of an sRGB color: the perceptual "tint" measure used to keep
// dark neutrals near-achromatic instead of blue.
function oklchChroma(rgb: Rgb): number {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const x = 0.4123907992659595 * r + 0.357584339383878 * g + 0.1804807884018343 * b;
  const y = 0.2126390058715104 * r + 0.715168678767756 * g + 0.0721923153607337 * b;
  const z = 0.0193308187155918 * r + 0.1191947797946259 * g + 0.9505321522496607 * b;
  const l = Math.cbrt(0.8189330101 * x + 0.3618667424 * y - 0.1288597137 * z);
  const m = Math.cbrt(0.0329845436 * x + 0.9293118715 * y + 0.0361456387 * z);
  const s = Math.cbrt(0.0482003018 * x + 0.2643662691 * y + 0.633851707 * z);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return Math.hypot(a, bb);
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

function lengthTokenRem(css: string, name: string): number {
  const match = new RegExp(`${name}:\\s*([\\d.]+)rem`).exec(css);
  if (!match) throw new Error(`${name} rem value not found`);
  return Number(match[1]);
}

// Length tokens are rem; at the default root size (html font-size: 100% of
// the 16px browser default) their computed value is rem * 16px.
function lengthTokenPxAtDefault(css: string, name: string): number {
  return lengthTokenRem(css, name) * 16;
}

function resolvedVarName(css: string, name: string): string {
  const match = new RegExp(`${name}:\\s*var\\(\\s*(--[a-z0-9-]+)\\s*\\)`).exec(css);
  if (!match?.[1]) throw new Error(`${name} var() reference not found`);
  return match[1];
}

// First declaration of a custom property, whitespace-normalized (shadows wrap
// across lines in the generated CSS).
function tokenValue(css: string, name: string): string {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(css);
  if (!match?.[1]) throw new Error(`${name} not found`);
  return match[1].trim().replace(/\s+/g, ' ');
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
    // rem values at the 16px default: page title 24px, section title 18px.
    expect(lengthTokenPxAtDefault(tokensCss, '--font-size-page-title')).toBeCloseTo(24, 5);
    expect(lengthTokenPxAtDefault(tokensCss, '--font-size-section-title')).toBeCloseTo(18, 5);
    // The user's browser font-size preference is preserved (WCAG 1.4.4).
    expect(themeCss).toContain('font-size: 100%');
    expect(themeCss).not.toContain('font-size: 16px');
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
      'touch-target',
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
    for (const selector of [
      '.animate-spin',
      '.animate-pulse',
      '.shimmer',
      '.animate-in',
      '.animate-out',
    ]) {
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

  it('keeps every length token at its previous computed value at the default root size', () => {
    const cases: Array<[string, number]> = [
      ['--font-size-page-title', 24],
      ['--line-height-page-title', 32],
      ['--font-size-section-title', 18],
      ['--line-height-section-title', 28],
      ['--font-size-body', 16],
      ['--line-height-body', 24],
      ['--font-size-small', 14],
      ['--line-height-small', 20],
      ['--font-size-caption', 12],
      ['--line-height-caption', 16],
      ['--space-0', 0],
      ['--space-1', 4],
      ['--space-2', 8],
      ['--space-3', 12],
      ['--space-4', 16],
      ['--space-5', 20],
      ['--space-6', 24],
      ['--space-8', 32],
      ['--space-10', 40],
      ['--space-12', 48],
      ['--space-16', 64],
      ['--size-icon-sm', 16],
      ['--size-icon-md', 20],
      ['--size-control-sm', 32],
      ['--size-control', 36],
      ['--size-control-lg', 40],
      ['--size-control-touch', 44],
      ['--size-row', 40],
      ['--size-row-compact', 32],
      ['--size-header', 64],
      ['--size-sidebar', 240],
      ['--size-sidebar-collapsed', 64],
      ['--focus-ring-width', 2],
      ['--focus-ring-offset', 2],
      ['--scrollbar-width', 10],
      ['--font-size-label', 13],
      ['--line-height-label', 18],
      ['--token-radius-sm', 4],
      ['--token-radius-md', 6],
      ['--token-radius-lg', 10],
      ['--token-radius-control', 8],
      ['--token-radius-card', 12],
      ['--token-radius-overlay', 14],
    ];
    for (const [name, px] of cases) {
      expect(lengthTokenPxAtDefault(tokensCss, name), name).toBeCloseTo(px, 5);
    }
    expect(tokensCss).toContain('0 0.0625rem 0.1875rem');
    expect(tokensCss).toContain('0 0.25rem 0.75rem -0.125rem');
    expect(tokensCss).toContain('0 1rem 2.5rem -0.5rem');
    // No px lengths remain in token declarations (comments stripped).
    expect(stripComments(tokensCss)).not.toMatch(/\dpx\b/);
  });

  it('leads the sans stack with platform system fonts ahead of the generic fallbacks', () => {
    const stack = /--font-sans-stack:\s*([^;]+);/.exec(tokensCss)?.[1] ?? '';
    const families = stack
      .split(',')
      .map((family) => family.trim())
      .filter(Boolean);
    expect(families).toEqual([
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'ui-sans-serif',
      'system-ui',
      'sans-serif',
      '"Apple Color Emoji"',
      '"Segoe UI Emoji"',
      '"Segoe UI Symbol"',
      '"Noto Sans"',
    ]);
  });

  it('provides a 44px coarse-pointer touch target without changing the dense control size', () => {
    expect(themeCss).toContain('@utility touch-target');
    expect(themeCss).toContain('min-height: var(--size-control-touch)');
    expect(themeCss).toContain('min-width: var(--size-control-touch)');
    expect(lengthTokenPxAtDefault(tokensCss, '--size-control-touch')).toBeCloseTo(44, 5);
    expect(lengthTokenPxAtDefault(tokensCss, '--size-control')).toBeCloseTo(36, 5);
  });

  it('pads the app scroll container by the header size so focused targets stay visible', () => {
    expect(themeCss).toContain('#main-content');
    expect(themeCss).toContain('scroll-padding-block-start: var(--size-header)');
  });

  it('maps semantic easing tokens into the Tailwind ease namespace', () => {
    expect(tokensCss).toContain('--ease-standard: cubic-bezier(0.4, 0, 0.2, 1)');
    expect(tokensCss).toContain('--ease-enter: cubic-bezier(0.2, 0, 0, 1)');
    expect(tokensCss).toContain('--ease-exit: cubic-bezier(0.4, 0, 1, 1)');
    expect(tokensCss).toContain('--ease-emphasized: cubic-bezier(0.16, 1, 0.3, 1)');
    expect(themeCss).toContain('--ease-standard: var(--ease-standard)');
    expect(themeCss).toContain('--ease-emphasized: var(--ease-emphasized)');
  });

  it('keeps light success-600 distinct from success-700 while passing AA on the surface', () => {
    const success600 = hslChannels(lightTokens, '--success-600');
    const success700 = hslChannels(lightTokens, '--success-700');
    expect(success600[2]).toBeGreaterThan(success700[2] ?? 0);
    // Gap magnitude is at least 3 lightness points (31% vs 28%).
    expect((success600[2] ?? 0) - (success700[2] ?? 0)).toBeGreaterThanOrEqual(3);
    expect(
      contrast(hslToRgb(success600), hslToRgb(hslChannels(lightTokens, '--bg-surface'))),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('restores dark danger hover order with white text at AA on both solid steps', () => {
    const danger500 = hslChannels(darkTokens, '--danger-500');
    const danger600 = hslChannels(darkTokens, '--danger-600');
    // 500 is lighter than 600, so hovering to the 600 step darkens the fill.
    expect(danger500[2]).toBeGreaterThan(danger600[2] ?? 0);
    // Gap magnitude is at least 6 lightness points (50% vs 44%).
    expect((danger500[2] ?? 0) - (danger600[2] ?? 0)).toBeGreaterThanOrEqual(6);
    const dangerFg = hslToRgb(hslChannels(darkTokens, '--danger-fg'));
    expect(contrast(dangerFg, hslToRgb(danger500))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dangerFg, hslToRgb(danger600))).toBeGreaterThanOrEqual(4.5);
  });

  it('points the scrollbar thumb hover away from the track lightness in both modes', () => {
    const hoverToken = resolvedVarName(lightTokens, '--scrollbar-thumb-hover');
    const thumbToken = resolvedVarName(lightTokens, '--scrollbar-thumb');
    const lightThumb = hslChannels(lightTokens, thumbToken)[2] ?? 0;
    const lightHover = hslChannels(lightTokens, hoverToken)[2] ?? 0;
    const darkThumb = hslChannels(darkTokens, thumbToken)[2] ?? 0;
    const darkHover = hslChannels(darkTokens, hoverToken)[2] ?? 0;
    // Hover is darker than the thumb in light and lighter in dark, i.e.
    // always more prominent against its track.
    expect(lightHover).toBeLessThan(lightThumb);
    expect(darkHover).toBeGreaterThan(darkThumb);
  });

  it('keeps the legacy radius utilities at their current values', () => {
    // Hosts consume rounded-sm/md/lg today; the semantic radii are additive.
    expect(lengthTokenPxAtDefault(tokensCss, '--token-radius-sm')).toBe(4);
    expect(lengthTokenPxAtDefault(tokensCss, '--token-radius-md')).toBe(6);
    expect(lengthTokenPxAtDefault(tokensCss, '--token-radius-lg')).toBe(10);
    expect(themeCss).toContain('--radius-sm: var(--token-radius-sm)');
    expect(themeCss).toContain('--radius-md: var(--token-radius-md)');
    expect(themeCss).toContain('--radius-lg: var(--token-radius-lg)');
  });

  it('declares the semantic radius, control and row scale additively', () => {
    expect(lengthTokenPxAtDefault(tokensCss, '--token-radius-control')).toBe(8);
    expect(lengthTokenPxAtDefault(tokensCss, '--token-radius-card')).toBe(12);
    expect(lengthTokenPxAtDefault(tokensCss, '--token-radius-overlay')).toBe(14);
    expect(lengthTokenPxAtDefault(tokensCss, '--size-control-sm')).toBe(32);
    expect(lengthTokenPxAtDefault(tokensCss, '--size-control')).toBe(36);
    expect(lengthTokenPxAtDefault(tokensCss, '--size-control-lg')).toBe(40);
    expect(lengthTokenPxAtDefault(tokensCss, '--size-row')).toBe(40);
    expect(lengthTokenPxAtDefault(tokensCss, '--size-row-compact')).toBe(32);
  });

  it('declares the 13px label step and display/caps tracking', () => {
    expect(lengthTokenPxAtDefault(tokensCss, '--font-size-label')).toBe(13);
    expect(lengthTokenPxAtDefault(tokensCss, '--line-height-label')).toBe(18);
    expect(tokensCss).toContain('--tracking-display: -0.011em');
    expect(tokensCss).toContain('--tracking-caps: 0.06em');
  });

  it('stores the control border as HSL channel triples in both modes', () => {
    expect(hslChannels(lightTokens, '--border-control')).toEqual([220, 12, 58]);
    expect(hslChannels(darkTokens, '--border-control')).toEqual([228, 9, 46]);
    expect(themeCss).toContain('--color-border-control: hsl(var(--border-control))');
  });

  it('keeps neutral surfaces low-chroma and readable in both modes', () => {
    // Cool-neutral HSL triples: the dark set drops from ~0.017-0.022 OKLCH
    // chroma to the 0.008-0.012 band so it stops reading blue next to warm
    // host accents, while staying above pure gray.
    expect(hslChannels(lightTokens, '--bg-app')).toEqual([220, 16, 97.5]);
    expect(hslChannels(lightTokens, '--bg-surface')).toEqual([0, 0, 100]);
    expect(hslChannels(lightTokens, '--bg-muted')).toEqual([220, 14, 95]);
    expect(hslChannels(lightTokens, '--bg-inset')).toEqual([220, 13, 92.5]);
    expect(hslChannels(lightTokens, '--border-default')).toEqual([220, 13, 88]);

    expect(hslChannels(darkTokens, '--bg-app')).toEqual([228, 14, 6.5]);
    expect(hslChannels(darkTokens, '--bg-surface')).toEqual([228, 12, 9]);
    expect(hslChannels(darkTokens, '--bg-muted')).toEqual([228, 11, 12.5]);
    expect(hslChannels(darkTokens, '--bg-inset')).toEqual([228, 10, 16]);
    expect(hslChannels(darkTokens, '--border-default')).toEqual([228, 10, 20]);

    for (const name of ['--bg-app', '--bg-surface', '--bg-muted', '--bg-inset']) {
      const chroma = oklchChroma(hslToRgb(hslChannels(darkTokens, name)));
      // The design contract is stated to 3 decimals (0.008-0.012); assert both
      // the exact value with a small conversion tolerance and the rounded band.
      expect(chroma, name).toBeGreaterThanOrEqual(0.0075);
      expect(chroma, name).toBeLessThanOrEqual(0.0125);
      expect(Math.round(chroma * 1000) / 1000, name).toBeGreaterThanOrEqual(0.008);
      expect(Math.round(chroma * 1000) / 1000, name).toBeLessThanOrEqual(0.012);
    }

    // Closest gated pair: fg-faint on the darkest light surface stays AA.
    expect(
      contrast(
        hslToRgb(hslChannels(lightTokens, '--fg-faint')),
        hslToRgb(hslChannels(lightTokens, '--bg-inset')),
      ),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('adds the full shadow ladder with dark inset-highlight overrides', () => {
    const names = [
      '--token-shadow-xs',
      '--token-shadow-sm',
      '--token-shadow-md',
      '--token-shadow-lg',
      '--token-shadow-overlay',
    ];
    for (const name of names) {
      expect(declares(lightTokens, name), `${name} missing from light`).toBe(true);
      expect(declares(darkTokens, name), `${name} missing from dark`).toBe(true);
      expect(themeCss).toContain(`${name.replace('--token-', '--')}: var(${name})`);
    }
    // Dark elevation reads as a lighter surface plus a 1px top highlight.
    for (const name of [
      '--token-shadow-sm',
      '--token-shadow-md',
      '--token-shadow-lg',
      '--token-shadow-overlay',
    ]) {
      expect(tokenValue(darkTokens, name), name).toContain('inset 0 0.0625rem 0');
      expect(tokenValue(darkTokens, name), name).not.toBe(tokenValue(lightTokens, name));
    }
    expect(tokenValue(darkTokens, '--token-shadow-xs')).toBe(
      '0 0 0 0.0625rem rgb(255 255 255 / 0.04)',
    );
  });

  it('declares the motion vocabulary and neutralizes it under reduced motion', () => {
    const motionSteps: Array<[string, string]> = [
      ['--motion-press', '80ms'],
      ['--motion-hover', '120ms'],
      ['--motion-enter', '160ms'],
      ['--motion-exit', '100ms'],
      ['--motion-emphasized', '240ms'],
    ];
    for (const [name, value] of motionSteps) {
      expect(tokenValue(tokensCss, name), name).toBe(value);
    }
    expect(tokenValue(tokensCss, '--motion-fast')).toBe('120ms');
    expect(tokenValue(tokensCss, '--motion-base')).toBe('180ms');
    expect(tokenValue(tokensCss, '--motion-slow')).toBe('240ms');
    expect(tokenValue(tokensCss, '--ease-enter')).toBe('cubic-bezier(0.2, 0, 0, 1)');
    expect(tokenValue(tokensCss, '--ease-exit')).toBe('cubic-bezier(0.4, 0, 1, 1)');
    expect(tokenValue(tokensCss, '--ease-emphasized')).toBe('cubic-bezier(0.16, 1, 0.3, 1)');
    const reducedMotion = tokensCss.slice(
      tokensCss.indexOf('@media (prefers-reduced-motion: reduce)'),
    );
    for (const name of [
      '--motion-press',
      '--motion-hover',
      '--motion-enter',
      '--motion-exit',
      '--motion-emphasized',
    ]) {
      expect(reducedMotion).toContain(`${name}: var(--motion-reduced)`);
    }
  });

  it('leaves the host-overridable accent contract untouched', () => {
    const accents: Array<[string, Rgb, Rgb]> = [
      ['--accent-50', [220, 50, 97], [224, 55, 14]],
      ['--accent-100', [220, 55, 92], [224, 60, 20]],
      ['--accent-500', [224, 67, 51], [220, 90, 60]],
      ['--accent-600', [226, 70, 45], [220, 90, 65]],
      ['--accent-700', [228, 70, 38], [220, 90, 72]],
      ['--accent-fg', [0, 0, 100], [222, 25, 8]],
    ];
    for (const [name, light, dark] of accents) {
      expect(hslChannels(lightTokens, name), name).toEqual(light);
      expect(hslChannels(darkTokens, name), name).toEqual(dark);
    }
    expect(resolvedVarName(lightTokens, '--graph-brand-port')).toBe('--accent-500');
  });

  it('maps the semantic scale and registers the new utilities', () => {
    for (const mapping of [
      '--radius-control: var(--token-radius-control)',
      '--radius-card: var(--token-radius-card)',
      '--radius-overlay: var(--token-radius-overlay)',
      '--shadow-xs: var(--token-shadow-xs)',
      '--shadow-overlay: var(--token-shadow-overlay)',
      '--text-label: var(--font-size-label)',
      '--tracking-display: var(--tracking-display)',
      '--tracking-caps: var(--tracking-caps)',
      '--spacing-control-sm: var(--size-control-sm)',
      '--spacing-control-md: var(--size-control)',
      '--spacing-control-lg: var(--size-control-lg)',
      '--spacing-row: var(--size-row)',
      '--spacing-row-compact: var(--size-row-compact)',
      '--ease-enter: var(--ease-enter)',
      '--ease-exit: var(--ease-exit)',
    ]) {
      expect(themeCss).toContain(mapping);
    }
    for (const utility of [
      'duration-press',
      'duration-hover',
      'duration-enter',
      'duration-exit',
      'duration-emphasized',
      'focus-ring-inset',
    ]) {
      expect(themeCss).toContain(`@utility ${utility}`);
    }
    expect(themeCss).toContain('outline-offset: calc(-1 * var(--focus-ring-offset))');
  });
});
