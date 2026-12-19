/**
 * Stale-chunk recovery for `vite:preloadError`, shared by the host apps.
 *
 * Vite dispatches `vite:preloadError` when a dynamically imported chunk
 * fails to preload, classically because a deploy replaced the hashed assets
 * the already loaded page references. Reloading fetches the current
 * index.html and its chunk hashes, which resolves the stale reference.
 *
 * The storage key is parameterized so every app keeps its own guard:
 *
 * ```ts
 * import { installVitePreloadErrorHandler } from '@jakeperalta7/ui-components/lib/preloadError';
 *
 * installVitePreloadErrorHandler({ storageKey: 'dossier:vite-preload-error-reload-at' });
 * ```
 *
 * Anti-loop guard: the reload timestamp is kept in sessionStorage under
 * `storageKey`. A preload error within `guardWindowMs` of the
 * reload-triggering error does not reload again, so a persistently failing
 * chunk cannot reload-loop the tab; the failure then surfaces through the
 * normal error paths. After the window expires a new stale episode may
 * reload once more.
 */

/** Default anti-loop window, in milliseconds. */
export const PRELOAD_RELOAD_GUARD_WINDOW_MS = 10_000;

/** Options for {@link handleVitePreloadError} and {@link installVitePreloadErrorHandler}. */
export interface PreloadRecoveryOptions {
  /** sessionStorage key for the guard timestamp; one per app. */
  storageKey: string;
  /** Anti-loop window in milliseconds; defaults to {@link PRELOAD_RELOAD_GUARD_WINDOW_MS}. */
  guardWindowMs?: number;
  /** Test seam: clock; defaults to `Date.now`. */
  now?: () => number;
  /** Test seam: storage; defaults to `window.sessionStorage`. */
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
  /** Test seam: reload action; defaults to `window.location.reload()`. */
  reload?: () => void;
}

type GuardStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** In-memory guard when sessionStorage cannot even be accessed. */
let fallbackStorage: GuardStorage | undefined;

function memoryStorage(): GuardStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

/**
 * Resolve the guard storage. Both reading `window.sessionStorage` and its
 * methods can throw (sandboxed iframe, privacy mode), so the accessor is
 * guarded too: a failure falls back to module-level memory storage instead
 * of blocking the reload.
 */
function resolveStorage(storage: PreloadRecoveryOptions['storage']): GuardStorage {
  if (storage) return storage;
  try {
    return window.sessionStorage;
  } catch {
    fallbackStorage ??= memoryStorage();
    return fallbackStorage;
  }
}

function readLastReloadAt(storage: GuardStorage, storageKey: string): number {
  try {
    return Number(storage.getItem(storageKey)) || 0;
  } catch {
    return 0;
  }
}

function rememberReloadAt(storage: GuardStorage, storageKey: string, now: number): void {
  try {
    storage.setItem(storageKey, String(now));
  } catch {
    // Storage unavailable: the guard is best-effort, reload still applies.
  }
}

/**
 * Handle one `vite:preloadError` event: reload unless the guard window is
 * still open. Suppressed events are not `preventDefault`ed, so the error
 * keeps propagating to the app's normal error handling.
 */
export function handleVitePreloadError(
  event: Event | undefined,
  options: PreloadRecoveryOptions,
): void {
  const now = (options.now ?? Date.now)();
  const storage = resolveStorage(options.storage);
  const lastReloadAt = readLastReloadAt(storage, options.storageKey);
  const guardWindowMs = options.guardWindowMs ?? PRELOAD_RELOAD_GUARD_WINDOW_MS;
  if (lastReloadAt > 0 && now - lastReloadAt < guardWindowMs) {
    return;
  }
  rememberReloadAt(storage, options.storageKey, now);
  event?.preventDefault();
  if (options.reload) options.reload();
  else window.location.reload();
}

const installedKeys = new Set<string>();

/**
 * Register the handler once per storage key, at app entry.
 *
 * Returns an uninstall function (mainly for tests); calling it also frees the
 * key so a later install can register again.
 */
export function installVitePreloadErrorHandler(options: PreloadRecoveryOptions): () => void {
  if (installedKeys.has(options.storageKey)) {
    return () => {
      // Another caller owns this registration; nothing to uninstall here.
    };
  }
  installedKeys.add(options.storageKey);
  const handler = (event: Event) => handleVitePreloadError(event, options);
  window.addEventListener('vite:preloadError', handler);
  return () => {
    window.removeEventListener('vite:preloadError', handler);
    installedKeys.delete(options.storageKey);
  };
}
