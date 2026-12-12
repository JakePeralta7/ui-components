import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME_STORAGE_KEY, THEME_INIT_SCRIPT, themeInitScript } from './theme-init';

// jsdom has no window.matchMedia; install one per case. The script resolves
// stored values exactly like useTheme: a valid stored light/dark/system wins,
// anything else falls back to the default ('system'), and 'system' resolves
// via matchMedia('(prefers-color-scheme: dark)').
const originalMatchMedia = window.matchMedia;

function mockPrefersDark(prefersDark: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: prefersDark && query === '(prefers-color-scheme: dark)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    })),
  });
}

function runThemeInitScript(script: string) {
  document.documentElement.classList.remove('dark');
  new Function(script)();
}

afterEach(() => {
  window.localStorage.removeItem(DEFAULT_THEME_STORAGE_KEY);
  document.documentElement.classList.remove('dark');
  if (typeof originalMatchMedia === 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  } else {
    Reflect.deleteProperty(window, 'matchMedia');
  }
});

describe('theme-init script', () => {
  it('applies the dark class when dark is stored, even when the system is light', () => {
    mockPrefersDark(false);
    window.localStorage.setItem(DEFAULT_THEME_STORAGE_KEY, 'dark');
    runThemeInitScript(themeInitScript());
    expect(document.documentElement).toHaveClass('dark');
  });

  it('applies the dark class for a stored system preference when matchMedia is dark', () => {
    mockPrefersDark(true);
    window.localStorage.setItem(DEFAULT_THEME_STORAGE_KEY, 'system');
    runThemeInitScript(themeInitScript());
    expect(document.documentElement).toHaveClass('dark');
  });

  it('falls back to the system preference when nothing is stored (matchMedia dark)', () => {
    mockPrefersDark(true);
    runThemeInitScript(THEME_INIT_SCRIPT);
    expect(document.documentElement).toHaveClass('dark');
  });

  it('falls back to the system preference when nothing is stored (matchMedia light)', () => {
    mockPrefersDark(false);
    runThemeInitScript(THEME_INIT_SCRIPT);
    expect(document.documentElement).not.toHaveClass('dark');
  });
});
