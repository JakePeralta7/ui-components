/**
 * KonamiBomb — shared easter egg that drops a cartoon bomb from the top of the
 * viewport and detonates it when the classic Konami code is entered:
 * Up, Up, Down, Down, Left, Right, Left, Right, B, A.
 *
 * `AppLayout` mounts one instance so every host app gets the sequence
 * automatically. The listener ignores editable controls and modified keys,
 * resets on mismatch, inactivity, pointer/focus interaction or a
 * default-prevented key, and cleans up its document listeners and timers on
 * unmount. Under `prefers-reduced-motion: reduce` the sequence still completes
 * (`onTrigger` fires) but the animated overlay is skipped entirely, leaving no
 * overlay, timers or screen vibration behind.
 *
 * The visual timeline (CSS, SVG, particle markup and the WAAPI screen shake)
 * lives in `KonamiBombOverlay.tsx` and is loaded lazily through a dynamic
 * import so the main bundle only pays for this tiny listener. The overlay
 * module is prefetched once the sequence is clearly in progress (the `↑↑↓↓`
 * prefix) so it renders immediately when the last key completes.
 */
import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'react';

/** Ordered normalized key tokens for the classic Konami code. */
export const KONAMI_SEQUENCE = [
  'up',
  'up',
  'down',
  'down',
  'left',
  'right',
  'left',
  'right',
  'b',
  'a',
] as const;

/** Total lifetime of the overlay in milliseconds; CSS animations end by 4650ms. */
export const KONAMI_BOMB_DURATION_MS = 4800;

/** Idle window after a matched key before stale partial progress is discarded. */
const PROGRESS_IDLE_TIMEOUT_MS = 3000;
/**
 * Matched-key index (the full ↑↑↓↓ prefix) at which arrows are clearly part of
 * an intentional sequence and may suppress page scroll. Earlier steps never
 * prevent default, so repeated Up/Down presses keep scrolling normally.
 */
const SCROLL_LOCK_PROGRESS = 4;

type KonamiToken = (typeof KONAMI_SEQUENCE)[number];

export interface KonamiBombProps {
  /** Listen for the sequence and render the overlay. Defaults to `true`. */
  enabled?: boolean;
  /**
   * Called when the full sequence completes. Fires even when reduced motion
   * skips the visual sequence.
   */
  onTrigger?: () => void;
}

type OverlayModule = typeof import('./KonamiBombOverlay');

let overlayModulePromise: Promise<OverlayModule> | null = null;

/**
 * Single cached dynamic import for the lazy overlay chunk. A failed load resets
 * the cache so a later trigger can retry instead of staying rejected forever.
 */
function loadOverlayModule(): Promise<OverlayModule> {
  if (!overlayModulePromise) {
    overlayModulePromise = import('./KonamiBombOverlay').catch((error: unknown) => {
      overlayModulePromise = null;
      throw error;
    });
  }
  return overlayModulePromise;
}

function prefetchOverlay(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return;
  // Prefetch is best-effort; a failure is retried by the lazy render below.
  void loadOverlayModule().catch(() => {});
}

function EmptyOverlay(): ReactNode {
  return null;
}

/**
 * React.lazy caches its resolved component for the lifetime of the lazy
 * object, so a caught load failure must also replace the lazy object. That way
 * the next trigger gets a fresh lazy component and retries the dynamic import
 * instead of being pinned to `EmptyOverlay` forever.
 */
function createLazyOverlay(): LazyExoticComponent<ComponentType> {
  return lazy<ComponentType>(() =>
    loadOverlayModule().catch(() => {
      LazyKonamiBombOverlay = createLazyOverlay();
      return { default: EmptyOverlay };
    }),
  );
}

let LazyKonamiBombOverlay = createLazyOverlay();

function normalizeKonamiKey(key: string): KonamiToken | null {
  switch (key.toLowerCase()) {
    case 'arrowup':
      return 'up';
    case 'arrowdown':
      return 'down';
    case 'arrowleft':
      return 'left';
    case 'arrowright':
      return 'right';
    case 'b':
      return 'b';
    case 'a':
      return 'a';
    default:
      return null;
  }
}

function isArrowToken(token: KonamiToken): boolean {
  return token === 'up' || token === 'down' || token === 'left' || token === 'right';
}

function isFormControl(element: Element): boolean {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  );
}

function contentEditableAttributeValue(element: Element): boolean | null {
  if (!element.hasAttribute('contenteditable')) return null;
  const value = element.getAttribute('contenteditable');
  if (value === null) return true;
  switch (value.trim().toLowerCase()) {
    case 'false':
      return false;
    case '':
    case 'true':
    case 'plaintext-only':
      return true;
    default:
      // Invalid values inherit from the nearest ancestor, as in the HTML spec.
      return null;
  }
}

/**
 * Ordered elements crossed by the event from the original target outward.
 * `composedPath()` crosses shadow boundaries where available; the ancestor
 * fallback keeps open light-DOM behavior intact when it is unavailable.
 */
function composedElementPath(event: Event): Element[] {
  const elements: Element[] = [];
  const seen = new Set<Element>();
  const add = (node: unknown) => {
    if (!(node instanceof Element) || seen.has(node)) return;
    seen.add(node);
    elements.push(node);
  };
  const composed = typeof event.composedPath === 'function' ? event.composedPath() : [];
  for (const node of composed) add(node);
  if (elements.length === 0) {
    if (event.target instanceof Element) {
      for (let current: Element | null = event.target; current; current = current.parentElement) {
        add(current);
      }
    }
  } else if (event.target instanceof Element) {
    add(event.target);
  }
  return elements;
}

function isEditableTarget(event: Event): boolean {
  const path = composedElementPath(event);
  if (path.length === 0) return false;
  if (path.some(isFormControl)) return true;
  // The nearest explicit contenteditable value wins, so a nested
  // contenteditable="false" island inside a true editor stays non-editable.
  for (const element of path) {
    const attributeValue = contentEditableAttributeValue(element);
    if (attributeValue !== null) return attributeValue;
  }
  // No attribute in the composed path: honor the platform property
  // (for example `document.designMode` or custom editing hosts).
  return path.some(
    (element) => element instanceof HTMLElement && element.isContentEditable === true,
  );
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function KonamiBomb({ enabled = true, onTrigger }: KonamiBombProps) {
  const [run, setRun] = useState(0);
  const progressRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);
  const onTriggerRef = useRef(onTrigger);

  useEffect(() => {
    onTriggerRef.current = onTrigger;
  }, [onTrigger]);

  useEffect(() => {
    if (enabled) return;
    progressRef.current = 0;
    setRun(0);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const clearIdleTimer = () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
    const resetProgress = () => {
      progressRef.current = 0;
      clearIdleTimer();
    };
    const armIdleTimer = () => {
      clearIdleTimer();
      idleTimerRef.current = window.setTimeout(() => {
        progressRef.current = 0;
        idleTimerRef.current = null;
      }, PROGRESS_IDLE_TIMEOUT_MS);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) {
        resetProgress();
        return;
      }
      // Modified chords belong to the host/browser (e.g. Ctrl/Cmd+K); never
      // advance or hijack them.
      if (event.ctrlKey || event.metaKey || event.altKey) {
        resetProgress();
        return;
      }
      // Held keys must not complete the sequence through auto-repeat.
      if (event.isComposing || event.repeat) return;
      if (isEditableTarget(event)) {
        resetProgress();
        return;
      }

      const token = normalizeKonamiKey(event.key);
      if (!token) {
        resetProgress();
        return;
      }

      if (token !== KONAMI_SEQUENCE[progressRef.current]) {
        // Allow the first key to restart a sequence after a mismatch.
        if (token === KONAMI_SEQUENCE[0]) {
          progressRef.current = 1;
          armIdleTimer();
        } else {
          resetProgress();
        }
        return;
      }

      const previousProgress = progressRef.current;
      progressRef.current = previousProgress + 1;
      // Only the deliberate post-↑↑↓↓ portion of the sequence suppresses
      // scrolling; repeated Up/Down presses earlier remain normal scrolling.
      if (previousProgress >= SCROLL_LOCK_PROGRESS && isArrowToken(token)) {
        event.preventDefault();
      }
      if (progressRef.current >= SCROLL_LOCK_PROGRESS) prefetchOverlay();

      if (progressRef.current === KONAMI_SEQUENCE.length) {
        resetProgress();
        prefetchOverlay();
        onTriggerRef.current?.();
        if (!prefersReducedMotion()) setRun((current) => current + 1);
        return;
      }
      armIdleTimer();
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', resetProgress);
    document.addEventListener('focusin', resetProgress);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', resetProgress);
      document.removeEventListener('focusin', resetProgress);
      resetProgress();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || run === 0) return;
    const timer = window.setTimeout(() => setRun(0), KONAMI_BOMB_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, run]);

  useEffect(() => {
    if (run === 0) return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) {
      setRun(0);
      return;
    }
    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) setRun(0);
    };
    media.addEventListener?.('change', handleMotionChange);
    return () => media.removeEventListener?.('change', handleMotionChange);
  }, [run]);

  if (!enabled || run === 0) return null;

  return (
    <Suspense fallback={null}>
      <LazyKonamiBombOverlay key={run} />
    </Suspense>
  );
}
