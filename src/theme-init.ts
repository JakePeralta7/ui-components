/** Shared pre-paint theme bootstrap. See README for the index.html snippet. */
export type ThemePreference = 'light' | 'dark' | 'system';

export interface ThemeInitOptions {
  /** localStorage key holding `light`, `dark` or `system`. */
  storageKey?: string;
  /** Used when storage is empty or unavailable. Defaults to `system`. */
  defaultTheme?: ThemePreference;
}

export const DEFAULT_THEME_STORAGE_KEY = 'ui-components:theme';

function inlineString(value: string): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/**
 * Returns a self-contained IIFE safe to inline in `<head>` before stylesheets.
 * It only toggles the `.dark` class, so there is no flash of the wrong theme.
 */
export function themeInitScript(options: ThemeInitOptions = {}): string {
  const storageKey = inlineString(options.storageKey ?? DEFAULT_THEME_STORAGE_KEY);
  const fallback =
    options.defaultTheme === 'dark'
      ? 'dark'
      : options.defaultTheme === 'light'
        ? 'light'
        : 'system';
  return `(function(){try{var k=${storageKey};var s=localStorage.getItem(k);var m=(s==='light'||s==='dark'||s==='system')?s:'${fallback}';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){document.documentElement.classList.toggle('dark',${fallback === 'dark'})}})();`;
}

/** Default pre-paint script for apps using the standard storage key. */
export const THEME_INIT_SCRIPT = themeInitScript();
