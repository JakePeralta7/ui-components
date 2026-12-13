import { describe, expect, it } from 'vitest';
import { HOST_ACCENT_THEMES, HOST_ACCENT_VAR_NAMES, hostAccentTheme } from './host-themes';

function hexToHslChannels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = ((value >> 16) & 255) / 255;
  const g = ((value >> 8) & 255) / 255;
  const b = (value & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hue = 0;
  const delta = max - min;
  if (delta !== 0) {
    if (max === r) hue = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
    else if (max === g) hue = ((b - r) / delta + 2) * 60;
    else hue = ((r - g) / delta + 4) * 60;
  }
  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return [Math.round(hue), Math.round(saturation * 100), Math.round(lightness * 100)];
}

function parseChannels(triple: string): [number, number, number] {
  const parts = triple.split(/\s+/).map((part) => Number.parseFloat(part));
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

describe('Storybook host accent matrix', () => {
  it('covers the five host apps exactly once', () => {
    expect(HOST_ACCENT_THEMES.map((theme) => theme.id)).toEqual([
      'plogger',
      'dossier',
      'ampy3',
      'mcp-gateway',
      'dispatch',
    ]);
  });

  it('anchors every scale at the host accent-500 in both modes', () => {
    for (const theme of HOST_ACCENT_THEMES) {
      const [lightHue, lightSat, lightLightness] = parseChannels(theme.light['--accent-500']);
      const [expectedLightHue, expectedLightSat, expectedLightLightness] = hexToHslChannels(
        theme.anchorLight,
      );
      expect(Math.abs(lightHue - expectedLightHue), `${theme.id} light hue`).toBeLessThanOrEqual(1);
      expect(
        Math.abs(lightSat - expectedLightSat),
        `${theme.id} light saturation`,
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(lightLightness - expectedLightLightness),
        `${theme.id} light lightness`,
      ).toBeLessThanOrEqual(1);

      const [darkHue, darkSat, darkLightness] = parseChannels(theme.dark['--accent-500']);
      const [expectedDarkHue, expectedDarkSat, expectedDarkLightness] = hexToHslChannels(
        theme.anchorDark,
      );
      expect(Math.abs(darkHue - expectedDarkHue), `${theme.id} dark hue`).toBeLessThanOrEqual(1);
      expect(
        Math.abs(darkSat - expectedDarkSat),
        `${theme.id} dark saturation`,
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(darkLightness - expectedDarkLightness),
        `${theme.id} dark lightness`,
      ).toBeLessThanOrEqual(1);
    }
  });

  it('declares the full override contract in both modes', () => {
    for (const theme of HOST_ACCENT_THEMES) {
      expect(Object.keys(theme.light).sort()).toEqual([...HOST_ACCENT_VAR_NAMES].sort());
      expect(Object.keys(theme.dark).sort()).toEqual([...HOST_ACCENT_VAR_NAMES].sort());
      expect(theme.light['--accent-fg']).toBe('0 0% 100%');
      expect(theme.dark['--accent-fg']).toBe('222 25% 8%');
    }
    expect(hostAccentTheme('plogger')?.label).toBe('Plogger');
    expect(hostAccentTheme('library')).toBeUndefined();
  });
});
