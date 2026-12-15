/**
 * Storybook host accent scales, GENERATED from the five consumer apps' real
 * accent.css files by scripts/storybook-themes.mjs — do not edit by hand.
 *
 * Sources are the committed snapshots in scripts/fixtures/host-accents/
 * (verbatim copies of each app's web/src/accent.css). Refresh a snapshot from
 * the live consumer file, then run `pnpm generate:storybook-themes`; the
 * `pnpm check:storybook-themes` freshness gate fails CI when this file drifts.
 * anchorLight/anchorDark are the brand hexes each shipped accent-500 scale was
 * derived from (documentation/traceability; they are not rendered).
 *
 * preview.ts applies these scales as inline custom properties on <html>, the
 * same CSS-custom-property mechanism the apps use — no forked component code.
 */

export type HostAccentVarName =
  | '--accent-50'
  | '--accent-100'
  | '--accent-500'
  | '--accent-600'
  | '--accent-700'
  | '--accent-fg';

export type HostAccentScale = Record<HostAccentVarName, string>;

export interface HostAccentTheme {
  id: string;
  label: string;
  /** Brand hex the light accent-500 HSL triple was derived from. */
  anchorLight: string;
  /** Brand hex the dark accent-500 HSL triple was derived from. */
  anchorDark: string;
  light: HostAccentScale;
  dark: HostAccentScale;
}

export const HOST_ACCENT_VAR_NAMES: HostAccentVarName[] = [
  '--accent-50',
  '--accent-100',
  '--accent-500',
  '--accent-600',
  '--accent-700',
  '--accent-fg',
];

export const HOST_ACCENT_THEMES: HostAccentTheme[] = [
  {
    id: 'plogger',
    label: 'Plogger',
    anchorLight: '#0F766E',
    anchorDark: '#2DD4BF',
    light: {
      '--accent-50': '175 60% 96%',
      '--accent-100': '175 65% 90%',
      '--accent-500': '175 77% 26%',
      '--accent-600': '175 77% 20%',
      '--accent-700': '175 77% 15%',
      '--accent-fg': '0 0% 100%',
    },
    dark: {
      '--accent-50': '172 50% 14%',
      '--accent-100': '172 55% 20%',
      '--accent-500': '172 66% 50%',
      '--accent-600': '172 66% 56%',
      '--accent-700': '172 66% 63%',
      '--accent-fg': '172 78% 7%',
    },
  },
  {
    id: 'dossier',
    label: 'Dossier',
    anchorLight: '#8A5A12',
    anchorDark: '#E3B341',
    light: {
      '--accent-50': '36 60% 96%',
      '--accent-100': '36 65% 90%',
      '--accent-500': '36 77% 31%',
      '--accent-600': '36 77% 25%',
      '--accent-700': '36 77% 19%',
      '--accent-fg': '0 0% 100%',
    },
    dark: {
      '--accent-50': '42 55% 14%',
      '--accent-100': '42 60% 20%',
      '--accent-500': '42 74% 57%',
      '--accent-600': '42 74% 63%',
      '--accent-700': '42 74% 70%',
      '--accent-fg': '36 91% 9%',
    },
  },
  {
    id: 'ampy3',
    label: 'Ampy3',
    anchorLight: '#86198F',
    anchorDark: '#E879F9',
    light: {
      '--accent-50': '295 55% 96%',
      '--accent-100': '295 60% 90%',
      '--accent-500': '295 70% 33%',
      '--accent-600': '295 70% 27%',
      '--accent-700': '295 70% 21%',
      '--accent-fg': '0 0% 100%',
    },
    dark: {
      '--accent-50': '292 60% 14%',
      '--accent-100': '292 65% 20%',
      '--accent-500': '292 91% 73%',
      '--accent-600': '292 91% 79%',
      '--accent-700': '292 91% 85%',
      '--accent-fg': '296 77% 10%',
    },
  },
  {
    id: 'mcp-gateway',
    label: 'mcp-gateway',
    anchorLight: '#3730A3',
    anchorDark: '#A5B4FC',
    light: {
      '--accent-50': '244 45% 96%',
      '--accent-100': '244 50% 90%',
      '--accent-500': '244 55% 41%',
      '--accent-600': '244 55% 35%',
      '--accent-700': '244 55% 29%',
      '--accent-fg': '0 0% 100%',
    },
    dark: {
      '--accent-50': '230 60% 14%',
      '--accent-100': '230 65% 20%',
      '--accent-500': '230 94% 82%',
      '--accent-600': '230 94% 87%',
      '--accent-700': '230 94% 91%',
      '--accent-fg': '244 60% 18%',
    },
  },
  {
    id: 'dispatch',
    label: 'Dispatch',
    anchorLight: '#B45309',
    anchorDark: '#FBBF24',
    light: {
      '--accent-50': '26 70% 96%',
      '--accent-100': '26 75% 90%',
      '--accent-500': '26 90% 37%',
      '--accent-600': '26 90% 31%',
      '--accent-700': '26 90% 24%',
      '--accent-fg': '0 0% 100%',
    },
    dark: {
      '--accent-50': '43 60% 14%',
      '--accent-100': '43 65% 20%',
      '--accent-500': '43 96% 56%',
      '--accent-600': '43 96% 62%',
      '--accent-700': '43 96% 69%',
      '--accent-fg': '33 100% 8%',
    },
  },
];

export function hostAccentTheme(id: string): HostAccentTheme | undefined {
  return HOST_ACCENT_THEMES.find((theme) => theme.id === id);
}
