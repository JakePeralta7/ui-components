import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  handleVitePreloadError,
  installVitePreloadErrorHandler,
  PRELOAD_RELOAD_GUARD_WINDOW_MS,
} from './preloadError';

const STORAGE_KEY = 'test-app:vite-preload-error-reload-at';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe('handleVitePreloadError', () => {
  it('reloads once and prevents the default action', () => {
    const reload = vi.fn();
    const event = new Event('vite:preloadError', { cancelable: true });
    handleVitePreloadError(event, { storageKey: STORAGE_KEY, storage: memoryStorage(), reload });

    expect(reload).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('keeps the guard closed inside the window and reopens after it', () => {
    const reload = vi.fn();
    const storage = memoryStorage();
    let now = 1_000_000;
    const options = { storageKey: STORAGE_KEY, storage, reload, now: () => now };

    handleVitePreloadError(undefined, options);
    handleVitePreloadError(undefined, options);
    expect(reload).toHaveBeenCalledTimes(1);

    now += PRELOAD_RELOAD_GUARD_WINDOW_MS + 1;
    handleVitePreloadError(undefined, options);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('does not preventDefault a suppressed event', () => {
    const storage = memoryStorage();
    const options = { storageKey: STORAGE_KEY, storage, reload: vi.fn() };
    handleVitePreloadError(undefined, options);

    const event = new Event('vite:preloadError', { cancelable: true });
    handleVitePreloadError(event, options);

    expect(event.defaultPrevented).toBe(false);
  });

  it('isolates the guard per storage key', () => {
    const reload = vi.fn();
    const storage = memoryStorage();
    handleVitePreloadError(undefined, { storageKey: 'app-a:key', storage, reload });
    handleVitePreloadError(undefined, { storageKey: 'app-b:key', storage, reload });
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('still reloads when accessing sessionStorage throws', () => {
    const reload = vi.fn();
    const descriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() {
        throw new Error('denied');
      },
    });
    try {
      handleVitePreloadError(undefined, { storageKey: `${STORAGE_KEY}:throwing`, reload });
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      if (descriptor) Object.defineProperty(window, 'sessionStorage', descriptor);
      else Reflect.deleteProperty(window, 'sessionStorage');
    }
  });

  it('still reloads when storage is unavailable', () => {
    const reload = vi.fn();
    const storage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    handleVitePreloadError(undefined, { storageKey: STORAGE_KEY, storage, reload });
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('installVitePreloadErrorHandler', () => {
  const uninstalls: Array<() => void> = [];

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    while (uninstalls.length > 0) uninstalls.pop()?.();
  });

  it('registers once per key and stops after uninstall', () => {
    const reload = vi.fn();
    const options = { storageKey: STORAGE_KEY, reload };
    uninstalls.push(installVitePreloadErrorHandler(options));
    // A second install for the same key is a no-op.
    uninstalls.push(installVitePreloadErrorHandler(options));

    window.dispatchEvent(new Event('vite:preloadError'));
    expect(reload).toHaveBeenCalledTimes(1);

    uninstalls.pop(); // no-op uninstall from the duplicate call
    uninstalls.pop()?.(); // real uninstall
    window.dispatchEvent(new Event('vite:preloadError'));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
