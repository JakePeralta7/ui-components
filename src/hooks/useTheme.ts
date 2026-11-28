import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_THEME_STORAGE_KEY,
  type ThemeInitOptions,
  type ThemePreference,
} from '../theme-init';

export type ResolvedTheme = 'light' | 'dark';

export interface UseThemeResult {
  /** The stored preference (may be `system`). */
  theme: ThemePreference;
  /** The concrete theme currently applied. */
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: () => void;
}

function parseTheme(value: string | null, fallback: ThemePreference): ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system' ? value : fallback;
}

function readStoredTheme(storageKey: string, fallback: ThemePreference): ThemePreference {
  if (typeof window === 'undefined') return fallback;
  try {
    return parseTheme(window.localStorage.getItem(storageKey), fallback);
  } catch {
    return fallback;
  }
}

function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Theme state with a configurable storage key. Mirrors the pre-paint script,
 * keeps `.dark` on <html> in sync and follows system changes while `system` is
 * selected. Multiple consumers on the same key stay in agreement.
 */
export function useTheme(options: ThemeInitOptions = {}): UseThemeResult {
  const { storageKey = DEFAULT_THEME_STORAGE_KEY, defaultTheme = 'system' } = options;
  const [theme, setThemeState] = useState<ThemePreference>(() =>
    readStoredTheme(storageKey, defaultTheme),
  );
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  const resolvedTheme: ResolvedTheme =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey) setThemeState(parseTheme(event.newValue, defaultTheme));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [defaultTheme, storageKey]);

  const setTheme = useCallback(
    (next: ThemePreference) => {
      setThemeState(next);
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // storage disabled; in-memory theme still works
      }
    },
    [storageKey],
  );

  const toggleTheme = useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  return { theme, resolvedTheme, isDark, setTheme, toggleTheme };
}

/** Convenience hook for theme-aware wrappers such as the themed Toaster. */
export function useIsDark(options?: ThemeInitOptions): boolean {
  return useTheme(options).isDark;
}
