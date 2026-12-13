/**
 * Preview-grade host accent scales for the Storybook theme matrix.
 *
 * `accent-500` is anchored on each host's eventual brand accent (the hosts
 * land their exact full scales in their own accent.css files); the other
 * steps follow the library default's pattern around that anchor (50/100 as
 * pale tints, 600/700 one step darker in light and lighter in dark, fg white
 * in light and the dark ink in dark). These values exist only so accent
 * collisions between hosts are visible in Storybook — they are NOT the
 * hosts' shipped scales and are not contrast-gated.
 *
 * This is the single place the matrix values live: preview.ts applies them
 * as inline custom properties from here.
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
  /** Anchor hex for the light `accent-500` (documentation/traceability). */
  anchorLight: string;
  /** Anchor hex for the dark `accent-500` (documentation/traceability). */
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

const LIGHT_FG = '0 0% 100%';
const DARK_FG = '222 25% 8%';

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
      '--accent-fg': LIGHT_FG,
    },
    dark: {
      '--accent-50': '172 50% 14%',
      '--accent-100': '172 55% 20%',
      '--accent-500': '172 66% 50%',
      '--accent-600': '172 66% 56%',
      '--accent-700': '172 66% 63%',
      '--accent-fg': DARK_FG,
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
      '--accent-fg': LIGHT_FG,
    },
    dark: {
      '--accent-50': '42 55% 14%',
      '--accent-100': '42 60% 20%',
      '--accent-500': '42 74% 57%',
      '--accent-600': '42 74% 63%',
      '--accent-700': '42 74% 70%',
      '--accent-fg': DARK_FG,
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
      '--accent-fg': LIGHT_FG,
    },
    dark: {
      '--accent-50': '292 60% 14%',
      '--accent-100': '292 65% 20%',
      '--accent-500': '292 91% 73%',
      '--accent-600': '292 91% 79%',
      '--accent-700': '292 91% 85%',
      '--accent-fg': DARK_FG,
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
      '--accent-fg': LIGHT_FG,
    },
    dark: {
      '--accent-50': '230 60% 14%',
      '--accent-100': '230 65% 20%',
      '--accent-500': '230 94% 82%',
      '--accent-600': '230 94% 87%',
      '--accent-700': '230 94% 91%',
      '--accent-fg': DARK_FG,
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
      '--accent-fg': LIGHT_FG,
    },
    dark: {
      '--accent-50': '43 60% 14%',
      '--accent-100': '43 65% 20%',
      '--accent-500': '43 96% 56%',
      '--accent-600': '43 96% 62%',
      '--accent-700': '43 96% 69%',
      '--accent-fg': DARK_FG,
    },
  },
];

export function hostAccentTheme(id: string): HostAccentTheme | undefined {
  return HOST_ACCENT_THEMES.find((theme) => theme.id === id);
}
