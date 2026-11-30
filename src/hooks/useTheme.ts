import { useMemo, useSyncExternalStore } from 'react';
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

interface ThemeSnapshot {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
}

interface ThemeStore {
  storageKey: string;
  defaultTheme: ThemePreference;
  snapshot: ThemeSnapshot;
  listeners: Set<() => void>;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => ThemeSnapshot;
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: () => void;
}

const stores = new Map<string, ThemeStore>();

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

function resolve(theme: ThemePreference, systemDark: boolean): ThemeSnapshot {
  const resolvedTheme: ResolvedTheme =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
  return { theme, resolvedTheme, isDark: resolvedTheme === 'dark' };
}

function applyDocumentTheme(isDark: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', isDark);
}

/**
 * Theme state is shared per storage key so every consumer (header, icons,
 * editors, docs shell) observes the same preference and never fights over the
 * `.dark` class. Mirrors the pre-paint script in `theme-init.ts`.
 */
function createStore(storageKey: string, defaultTheme: ThemePreference): ThemeStore {
  let systemDark = systemPrefersDark();
  let snapshot = resolve(readStoredTheme(storageKey, defaultTheme), systemDark);
  const listeners = new Set<() => void>();

  const publish = () => {
    applyDocumentTheme(snapshot.isDark);
    for (const listener of listeners) listener();
  };

  const store: ThemeStore = {
    storageKey,
    defaultTheme,
    snapshot,
    listeners,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      return snapshot;
    },
    setTheme(next) {
      if (next === snapshot.theme) return;
      snapshot = resolve(next, systemDark);
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // storage disabled; in-memory theme still works
      }
      publish();
    },
    toggleTheme() {
      store.setTheme(snapshot.isDark ? 'light' : 'dark');
    },
  };

  if (typeof window !== 'undefined') {
    if (typeof window.matchMedia === 'function') {
      const query = window.matchMedia('(prefers-color-scheme: dark)');
      const updateSystemTheme = () => {
        systemDark = query.matches;
        if (snapshot.theme !== 'system') return;
        snapshot = resolve(snapshot.theme, systemDark);
        publish();
      };
      query.addEventListener?.('change', updateSystemTheme);
    }

    window.addEventListener('storage', (event) => {
      if (event.key !== storageKey) return;
      const next = parseTheme(event.newValue, defaultTheme);
      if (next === snapshot.theme) return;
      snapshot = resolve(next, systemDark);
      publish();
    });
  }

  applyDocumentTheme(snapshot.isDark);
  return store;
}

function getStore(storageKey: string, defaultTheme: ThemePreference): ThemeStore {
  let store = stores.get(storageKey);
  if (!store) {
    store = createStore(storageKey, defaultTheme);
    stores.set(storageKey, store);
  }
  return store;
}

/**
 * Theme state with a configurable storage key. All consumers using the same
 * key share one store, keeping `.dark`, labels and icons in sync.
 */
export function useTheme(options: ThemeInitOptions = {}): UseThemeResult {
  const { storageKey = DEFAULT_THEME_STORAGE_KEY, defaultTheme = 'system' } = options;
  const store = getStore(storageKey, defaultTheme);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  return useMemo(
    () => ({
      theme: snapshot.theme,
      resolvedTheme: snapshot.resolvedTheme,
      isDark: snapshot.isDark,
      setTheme: store.setTheme,
      toggleTheme: store.toggleTheme,
    }),
    [snapshot, store],
  );
}

/** Convenience hook for theme-aware wrappers such as the themed Toaster. */
export function useIsDark(options?: ThemeInitOptions): boolean {
  return useTheme(options).isDark;
}
