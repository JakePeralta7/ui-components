/**
 * KonamiBomb — shared easter egg that drops a cartoon bomb from the top of the
 * viewport and detonates it when the classic Konami code is entered:
 * Up, Up, Down, Down, Left, Right, Left, Right, B, A.
 *
 * `AppLayout` mounts one instance so every host app gets the sequence
 * automatically. The listener ignores editable controls and modified keys,
 * resets on any mismatch, and cleans up its document listener, timers and
 * screen-shake class on unmount. Under `prefers-reduced-motion: reduce` the
 * sequence still completes (`onTrigger` fires) but the animated overlay is
 * skipped entirely, leaving no overlay or timers behind.
 */
import { useEffect, useId, useRef, useState } from 'react';
import './KonamiBomb.css';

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

/** Total lifetime of the overlay in milliseconds; CSS animations end before this. */
export const KONAMI_BOMB_DURATION_MS = 2700;

/** Milliseconds after trigger when the bomb reaches the impact point (matches CSS delays). */
const IMPACT_DELAY_MS = 900;
/** Duration of the brief screen-shake class on `<html>` (matches CSS keyframes). */
const SCREEN_SHAKE_DURATION_MS = 360;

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

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return true;
  }
  const editable = target.closest('[contenteditable]');
  if (!editable) return false;
  const value = editable.getAttribute('contenteditable');
  return value === null || value === '' || value === 'true' || value === 'plaintext-only';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Deterministic particle fields: wrappers rotate around the impact point so
// each child's local +X axis points radially outward without per-item CSS vars.
const DEBRIS = [
  { angle: 8, kind: 'rock', distance: 'near', delay: 'a' },
  { angle: 36, kind: 'spark', distance: 'far', delay: 'b' },
  { angle: 68, kind: 'shard', distance: 'near', delay: 'b' },
  { angle: 104, kind: 'rock', distance: 'far', delay: 'a' },
  { angle: 138, kind: 'spark', distance: 'near', delay: 'b' },
  { angle: 172, kind: 'shard', distance: 'far', delay: 'a' },
  { angle: 204, kind: 'rock', distance: 'near', delay: 'b' },
  { angle: 238, kind: 'spark', distance: 'far', delay: 'a' },
  { angle: 274, kind: 'shard', distance: 'near', delay: 'b' },
  { angle: 312, kind: 'rock', distance: 'far', delay: 'b' },
  { angle: 344, kind: 'spark', distance: 'near', delay: 'a' },
] as const;

const EMBERS = [
  { angle: 20, delay: 'a' },
  { angle: 64, delay: 'b' },
  { angle: 118, delay: 'a' },
  { angle: 160, delay: 'b' },
  { angle: 214, delay: 'a' },
  { angle: 256, delay: 'b' },
  { angle: 298, delay: 'a' },
  { angle: 338, delay: 'b' },
] as const;

const SMOKE = [
  { angle: -165, size: 'sm' },
  { angle: -135, size: 'md' },
  { angle: -100, size: 'lg' },
  { angle: -68, size: 'md' },
  { angle: -35, size: 'sm' },
  { angle: -10, size: 'lg' },
] as const;

export function KonamiBomb({ enabled = true, onTrigger }: KonamiBombProps) {
  const [run, setRun] = useState(0);
  const progressRef = useRef(0);
  const onTriggerRef = useRef(onTrigger);
  const gradientId = `ui-konami-body-${useId().replace(/:/g, '')}`;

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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      // Modified chords belong to the host/browser (e.g. Ctrl/Cmd+K); never
      // advance or hijack them.
      if (event.ctrlKey || event.metaKey || event.altKey) {
        progressRef.current = 0;
        return;
      }
      // Held keys must not complete the sequence through auto-repeat.
      if (event.isComposing || event.repeat) return;
      if (isEditableTarget(event.target)) {
        progressRef.current = 0;
        return;
      }

      const token = normalizeKonamiKey(event.key);
      if (!token) {
        progressRef.current = 0;
        return;
      }

      if (token !== KONAMI_SEQUENCE[progressRef.current]) {
        // Allow the first key to restart a sequence after a mismatch.
        progressRef.current = token === KONAMI_SEQUENCE[0] ? 1 : 0;
        return;
      }

      const previousProgress = progressRef.current;
      progressRef.current = previousProgress + 1;
      // Only suppress page scrolling while a matched sequence is already in
      // progress; the initial arrow press stays a normal scroll key.
      if (previousProgress > 0 && isArrowToken(token)) event.preventDefault();

      if (progressRef.current === KONAMI_SEQUENCE.length) {
        progressRef.current = 0;
        onTriggerRef.current?.();
        if (!prefersReducedMotion()) setRun((current) => current + 1);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || run === 0) return;
    const timer = window.setTimeout(() => setRun(0), KONAMI_BOMB_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, run]);

  useEffect(() => {
    if (!enabled || run === 0) return;
    const root = document.documentElement;
    const startTimer = window.setTimeout(() => {
      if (!prefersReducedMotion()) root.classList.add('ui-konami-screen-shake');
    }, IMPACT_DELAY_MS);
    const stopTimer = window.setTimeout(() => {
      root.classList.remove('ui-konami-screen-shake');
    }, IMPACT_DELAY_MS + SCREEN_SHAKE_DURATION_MS);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(stopTimer);
      root.classList.remove('ui-konami-screen-shake');
    };
  }, [enabled, run]);

  if (!enabled || run === 0) return null;

  return (
    <div key={run} className="ui-konami-overlay" aria-hidden="true">
      <div className="ui-konami-screen-flash" />
      <div className="ui-konami-stage">
        <div className="ui-konami-flash" />
        <div className="ui-konami-shockwave ui-konami-shockwave--1" />
        <div className="ui-konami-shockwave ui-konami-shockwave--2" />

        <div className="ui-konami-fireball">
          <span className="ui-konami-fireball-core" />
        </div>

        {SMOKE.map(({ angle, size }) => (
          <span
            key={`smoke-${angle}`}
            className="ui-konami-smoke-arm"
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <span className={`ui-konami-smoke ui-konami-smoke--${size}`} />
          </span>
        ))}

        {DEBRIS.map(({ angle, kind, distance, delay }) => (
          <span
            key={`debris-${angle}`}
            className="ui-konami-debris-arm"
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <span
              className={`ui-konami-debris ui-konami-debris--${kind} ui-konami-debris--${distance} ui-konami-debris--delay-${delay}`}
            />
          </span>
        ))}

        {EMBERS.map(({ angle, delay }) => (
          <span
            key={`ember-${angle}`}
            className="ui-konami-ember-arm"
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <span className={`ui-konami-ember ui-konami-ember--delay-${delay}`} />
          </span>
        ))}

        <div className="ui-konami-bomb">
          <svg
            className="ui-konami-bomb-art"
            viewBox="0 0 120 150"
            aria-hidden="true"
            focusable="false"
          >
            <title>Konami bomb</title>
            <defs>
              <radialGradient id={gradientId} cx="36%" cy="32%" r="76%">
                <stop offset="0" className="ui-konami-bomb-shade-1" />
                <stop offset="0.55" className="ui-konami-bomb-shade-2" />
                <stop offset="1" className="ui-konami-bomb-shade-3" />
              </radialGradient>
            </defs>
            <circle cx="88" cy="11" r="15" className="ui-konami-bomb-fuse-glow" />
            <path d="M62 36 C 68 22, 84 26, 88 12" className="ui-konami-bomb-fuse" />
            <g className="ui-konami-fuse-spark">
              <path
                d="M88 1 L90.6 8.4 L98 11 L90.6 13.6 L88 21 L85.4 13.6 L78 11 L85.4 8.4 Z"
                className="ui-konami-fuse-spark-star"
              />
              <circle cx="95" cy="3.5" r="1.7" className="ui-konami-fuse-spark-dot" />
              <circle cx="81" cy="19.5" r="1.4" className="ui-konami-fuse-spark-dot" />
            </g>
            <circle
              cx="60"
              cy="94"
              r="40"
              fill={`url(#${gradientId})`}
              className="ui-konami-bomb-body"
            />
            <path
              d="M27 107 C 38 131, 82 131, 93 107"
              fill="none"
              className="ui-konami-bomb-underlight"
            />
            <ellipse
              cx="44"
              cy="78"
              rx="15"
              ry="9"
              transform="rotate(-32 44 78)"
              className="ui-konami-bomb-highlight"
            />
            <circle cx="39" cy="73" r="4.2" className="ui-konami-bomb-specular" />
            <rect x="46" y="42" width="28" height="18" rx="5" className="ui-konami-bomb-cap" />
            <rect x="50" y="34" width="20" height="10" rx="3" className="ui-konami-bomb-cap-top" />
            <rect x="52" y="44" width="16" height="4" rx="2" className="ui-konami-bomb-band" />
          </svg>
        </div>
      </div>
    </div>
  );
}
