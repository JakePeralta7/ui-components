import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTheme } from './useTheme';

const STORAGE_KEY = 'test:ui-theme';
const SHARED_STORAGE_KEY = 'test:ui-theme-shared';
// Each system/storage test uses its own key: useTheme caches one store per
// storage key for the module lifetime, so reusing a key would leak state.
const SYSTEM_DARK_KEY = 'test:ui-theme-system-dark';
const SYSTEM_LIGHT_KEY = 'test:ui-theme-system-light';
const SYSTEM_CHANGE_KEY = 'test:ui-theme-system-change';
const INVALID_STORED_KEY = 'test:ui-theme-invalid-stored';
const STORAGE_SYNC_KEY = 'test:ui-theme-storage-sync';

function ThemeProbe() {
  const { theme, isDark, toggleTheme } = useTheme({ storageKey: STORAGE_KEY });
  return (
    <>
      <span data-testid="theme">{`${theme}:${isDark}`}</span>
      <button type="button" onClick={toggleTheme}>
        toggle
      </button>
    </>
  );
}

function ResolvedThemeProbe({ storageKey }: { storageKey: string }) {
  const { theme, resolvedTheme, isDark } = useTheme({ storageKey });
  return <span data-testid="theme">{`${theme}:${resolvedTheme}:${isDark}`}</span>;
}

type MediaChangeListener = (event: { matches: boolean }) => void;

// jsdom has no window.matchMedia; install a controllable one before render so
// the store created for a fresh storage key reads/subscribes to this object.
const originalMatchMedia = window.matchMedia;

function mockPrefersDark(initialDark: boolean) {
  const listeners = new Set<MediaChangeListener>();
  const mediaQuery = {
    matches: initialDark,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: (type: string, listener: MediaChangeListener) => {
      if (type === 'change') listeners.add(listener);
    },
    removeEventListener: (type: string, listener: MediaChangeListener) => {
      if (type === 'change') listeners.delete(listener);
    },
    addListener: (listener: MediaChangeListener) => {
      listeners.add(listener);
    },
    removeListener: (listener: MediaChangeListener) => {
      listeners.delete(listener);
    },
    dispatchEvent: () => true,
  };
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mediaQuery),
  });
  return {
    setPrefersDark(next: boolean) {
      mediaQuery.matches = next;
      act(() => {
        for (const listener of [...listeners]) listener({ matches: next });
      });
    },
  };
}

afterEach(() => {
  for (const key of [
    STORAGE_KEY,
    SHARED_STORAGE_KEY,
    SYSTEM_DARK_KEY,
    SYSTEM_LIGHT_KEY,
    SYSTEM_CHANGE_KEY,
    INVALID_STORED_KEY,
    STORAGE_SYNC_KEY,
  ]) {
    window.localStorage.removeItem(key);
  }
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

describe('useTheme', () => {
  it('reads a configurable storage key and applies the dark class', () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark');
    render(<ThemeProbe />);
    expect(screen.getByTestId('theme')).toHaveTextContent('dark:true');
    expect(document.documentElement).toHaveClass('dark');
    fireEvent.click(screen.getByText('toggle'));
    expect(screen.getByTestId('theme')).toHaveTextContent('light:false');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('light');
  });

  it('shares one theme state across every consumer of the same storage key', () => {
    window.localStorage.setItem(SHARED_STORAGE_KEY, 'light');

    function SharedProbe({ id }: { id: string }) {
      const { theme, isDark, toggleTheme } = useTheme({ storageKey: SHARED_STORAGE_KEY });
      return (
        <>
          <span data-testid={`${id}-theme`}>{`${theme}:${isDark}`}</span>
          <button type="button" onClick={toggleTheme}>
            {`toggle-${id}`}
          </button>
        </>
      );
    }

    render(
      <>
        <SharedProbe id="a" />
        <SharedProbe id="b" />
      </>,
    );

    expect(screen.getByTestId('a-theme')).toHaveTextContent('light:false');
    expect(screen.getByTestId('b-theme')).toHaveTextContent('light:false');

    fireEvent.click(screen.getByText('toggle-a'));

    expect(screen.getByTestId('a-theme')).toHaveTextContent('dark:true');
    expect(screen.getByTestId('b-theme')).toHaveTextContent('dark:true');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('resolves the system preference via matchMedia in dark mode', () => {
    mockPrefersDark(true);
    render(<ResolvedThemeProbe storageKey={SYSTEM_DARK_KEY} />);
    expect(screen.getByTestId('theme')).toHaveTextContent('system:dark:true');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('resolves the system preference via matchMedia in light mode', () => {
    mockPrefersDark(false);
    window.localStorage.setItem(SYSTEM_LIGHT_KEY, 'system');
    render(<ResolvedThemeProbe storageKey={SYSTEM_LIGHT_KEY} />);
    expect(screen.getByTestId('theme')).toHaveTextContent('system:light:false');
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('reacts to matchMedia change events while following the system preference', () => {
    const system = mockPrefersDark(false);
    render(<ResolvedThemeProbe storageKey={SYSTEM_CHANGE_KEY} />);
    expect(screen.getByTestId('theme')).toHaveTextContent('system:light:false');

    system.setPrefersDark(true);
    expect(screen.getByTestId('theme')).toHaveTextContent('system:dark:true');
    expect(document.documentElement).toHaveClass('dark');

    system.setPrefersDark(false);
    expect(screen.getByTestId('theme')).toHaveTextContent('system:light:false');
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('falls back to the system preference for an invalid stored value', () => {
    mockPrefersDark(true);
    window.localStorage.setItem(INVALID_STORED_KEY, 'bogus');
    render(<ResolvedThemeProbe storageKey={INVALID_STORED_KEY} />);
    expect(screen.getByTestId('theme')).toHaveTextContent('system:dark:true');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('syncs with cross-tab storage events for the same key', () => {
    mockPrefersDark(false);
    window.localStorage.setItem(STORAGE_SYNC_KEY, 'light');
    render(<ResolvedThemeProbe storageKey={STORAGE_SYNC_KEY} />);
    expect(screen.getByTestId('theme')).toHaveTextContent('light:light:false');

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'test:ui-theme-other', newValue: 'dark' }),
      );
    });
    expect(screen.getByTestId('theme')).toHaveTextContent('light:light:false');

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: STORAGE_SYNC_KEY, newValue: 'dark' }),
      );
    });
    expect(screen.getByTestId('theme')).toHaveTextContent('dark:dark:true');
    expect(document.documentElement).toHaveClass('dark');
  });
});
