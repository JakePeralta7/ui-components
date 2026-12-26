/**
 * KonamiBombOverlay — lazily loaded visual timeline for `KonamiBomb`.
 *
 * This module owns the CSS import (so hosts code-split it into an async
 * JS+CSS chunk), the SVG/particle markup, and the WAAPI screen vibration on
 * `<html>`. It is internal to `KonamiBomb` and is not re-exported from the
 * package barrel.
 *
 * Timeline: 0-300ms anticipation/peek, 300-1450ms gravity fall, 1450ms impact
 * (WAAPI screen shake 1450-2350ms, flash/shockwaves/fireball from 1450ms),
 * debris/embers/smoke trails through 4650ms cleanup, DOM unmount at 4800ms
 * (`KONAMI_BOMB_DURATION_MS` in `KonamiBomb.tsx`).
 */
import { useEffect, useId } from 'react';
import './KonamiBomb.css';

/** Milliseconds after trigger when the bomb reaches the impact point. */
export const KONAMI_IMPACT_DELAY_MS = 1450;
/** Milliseconds after trigger when the overlay releases active resources. */
export const KONAMI_CLEANUP_AT_MS = 4650;
/** Duration of the WAAPI screen vibration on `<html>` in milliseconds. */
export const SCREEN_SHAKE_DURATION_MS = 900;
/** Screen-shake sample rate in Hz (~55 keyframes for 900ms). */
const SCREEN_SHAKE_SAMPLE_HZ = 60;

const TAU = Math.PI * 2;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function defaultViewportWidth(): number {
  if (
    typeof window === 'undefined' ||
    !Number.isFinite(window.innerWidth) ||
    window.innerWidth <= 0
  ) {
    return 1280;
  }
  return window.innerWidth;
}

/** Weighted sum of a base sine and its 1.3x/1.6x harmonics (weights sum to 1). */
function shakeWave(timeSeconds: number, baseHz: number, basePhase: number): number {
  return (
    0.68 * Math.sin(TAU * baseHz * timeSeconds + basePhase) +
    0.2 * Math.sin(TAU * baseHz * 1.3 * timeSeconds + basePhase * 0.7 + 1.1) +
    0.12 * Math.sin(TAU * baseHz * 1.6 * timeSeconds + basePhase * 1.3 + 2.3)
  );
}

function roundTo3(value: number): number {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Deterministic decaying screen-shake keyframes for WAAPI. Trauma falls
 * linearly from 1 to 0 over 900ms and amplitude follows trauma². The first
 * frame is a nonzero jolt, the last frame is exactly zero, and the transform
 * only translates/rotates (never scales or zooms) so fixed host elements stay
 * crisp. Translation scales with viewport width within safe bounds.
 */
export function buildShakeFrames(viewportWidth = defaultViewportWidth()): Keyframe[] {
  const viewport = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1280;
  const maxX = Math.min(9, Math.max(3.5, viewport * 0.006));
  const maxY = maxX * 1.2;
  const maxRotationDeg = viewport <= 640 ? 0.12 : 0.28;
  const durationSeconds = SCREEN_SHAKE_DURATION_MS / 1000;
  const intervals = Math.round(durationSeconds * SCREEN_SHAKE_SAMPLE_HZ);
  const frames: Keyframe[] = [];

  for (let index = 0; index <= intervals; index += 1) {
    const offset = index / intervals;
    if (index === intervals) {
      frames.push({ offset: 1, transform: 'translate3d(0px, 0px, 0) rotate(0deg)' });
      continue;
    }
    const timeSeconds = offset * durationSeconds;
    const trauma = 1 - offset;
    const shake = trauma * trauma;
    const x = shakeWave(timeSeconds, 11.5, Math.PI / 2) * maxX * shake;
    const y = shakeWave(timeSeconds, 13, Math.PI / 2) * maxY * shake;
    const rotation = shakeWave(timeSeconds, 8.5, Math.PI / 2) * maxRotationDeg * shake;
    frames.push({
      offset,
      transform: `translate3d(${roundTo3(x)}px, ${roundTo3(y)}px, 0) rotate(${roundTo3(rotation)}deg)`,
    });
  }
  return frames;
}

function hasExistingTransform(root: HTMLElement): boolean {
  const inline = root.style.transform.trim();
  if (inline && inline !== 'none') return true;
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return false;
  const computed = window.getComputedStyle(root).transform.trim();
  return computed !== '' && computed !== 'none';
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

export default function KonamiBombOverlay() {
  const gradientId = `ui-konami-body-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    const root = document.documentElement;
    let shakeAnimation: Animation | null = null;
    let cleanupTimer: number | null = null;
    let media: MediaQueryList | null = null;
    let handleMotionChange: ((event: MediaQueryListEvent) => void) | null = null;

    const detachMotionListener = () => {
      if (media !== null && handleMotionChange !== null) {
        media.removeEventListener?.('change', handleMotionChange);
      }
      media = null;
      handleMotionChange = null;
    };

    const cancelShake = () => {
      if (shakeAnimation === null) return;
      const animation = shakeAnimation;
      shakeAnimation = null;
      animation.cancel();
    };

    const release = () => {
      detachMotionListener();
      cancelShake();
      if (cleanupTimer !== null) {
        window.clearTimeout(cleanupTimer);
        cleanupTimer = null;
      }
    };

    if (!prefersReducedMotion() && !hasExistingTransform(root)) {
      if (typeof root.animate === 'function') {
        // ui-token-allow: element-animate
        shakeAnimation = root.animate(buildShakeFrames(), {
          duration: SCREEN_SHAKE_DURATION_MS,
          delay: KONAMI_IMPACT_DELAY_MS,
          easing: 'linear',
          fill: 'none',
        });
      }
    }

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      media = window.matchMedia('(prefers-reduced-motion: reduce)');
      handleMotionChange = (event: MediaQueryListEvent) => {
        if (event.matches || media?.matches) cancelShake();
      };
      media.addEventListener?.('change', handleMotionChange);
    }

    cleanupTimer = window.setTimeout(() => {
      cleanupTimer = null;
      detachMotionListener();
      cancelShake();
    }, KONAMI_CLEANUP_AT_MS);

    return () => {
      release();
    };
    // KonamiBomb remounts this component with a fresh key on each trigger, so
    // the timeline and WAAPI shake are cleaned up on unmount/retrigger/disable.
  }, []);

  return (
    <div className="ui-konami-overlay" aria-hidden="true">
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
            className={`ui-konami-debris-gravity ui-konami-debris-gravity--${distance} ui-konami-debris-gravity--delay-${delay}`}
          >
            <span className="ui-konami-debris-arm" style={{ transform: `rotate(${angle}deg)` }}>
              <span
                className={`ui-konami-debris-flight ui-konami-debris-flight--${distance} ui-konami-debris-flight--delay-${delay}`}
              >
                <span
                  className={`ui-konami-debris ui-konami-debris--${kind} ui-konami-debris--${distance} ui-konami-debris--delay-${delay}`}
                />
              </span>
            </span>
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

        <div className="ui-konami-bomb-fall">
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
              <rect
                x="50"
                y="34"
                width="20"
                height="10"
                rx="3"
                className="ui-konami-bomb-cap-top"
              />
              <rect x="52" y="44" width="16" height="4" rx="2" className="ui-konami-bomb-band" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
