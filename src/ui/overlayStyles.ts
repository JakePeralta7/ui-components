/** Shared visual language for every dialog, modal and slideover. */

/**
 * Enter/exit timing for overlay surfaces. The durations reference the shared
 * --motion-enter/--motion-exit tokens through an arbitrary property because
 * tw-animate-css reads --tw-animation-duration (not transition-duration),
 * while the global prefers-reduced-motion block in theme.css neutralizes both
 * `.animate-in`/`.animate-out` and every animation duration.
 */
const OVERLAY_ENTER_CLASS =
  'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:[animation-duration:var(--motion-enter)] data-[state=open]:ease-enter';
const OVERLAY_EXIT_CLASS =
  'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:[animation-duration:var(--motion-exit)] data-[state=closed]:ease-exit';

/**
 * Dialog Content: only the fade lives on the positioned element. Radix
 * Presence reads animations from the Content, so it must animate for the
 * exit to be shown; keeping transform motion off it leaves the -translate
 * centering untouched.
 */
export const OVERLAY_CONTENT_ANIMATION_CLASS = `${OVERLAY_ENTER_CLASS} ${OVERLAY_EXIT_CLASS}`;

/**
 * Inner dialog Card: zoom from 95% with a 4px rise, driven by the Content's
 * group data-state so enter and exit stay in sync with Presence.
 */
export const OVERLAY_CARD_ANIMATION_CLASS =
  'group-data-[state=open]:animate-in group-data-[state=open]:zoom-in-95 group-data-[state=open]:slide-in-from-bottom-1 group-data-[state=open]:[animation-duration:var(--motion-enter)] group-data-[state=open]:ease-enter group-data-[state=closed]:animate-out group-data-[state=closed]:zoom-out-95 group-data-[state=closed]:[animation-duration:var(--motion-exit)] group-data-[state=closed]:ease-exit';

/** Centered panels fade, settle from 95% and rise 4px on enter; exit reverses faster. */
export const OVERLAY_CENTER_PANEL_ANIMATION_CLASS =
  'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-bottom-1 data-[state=open]:[animation-duration:var(--motion-enter)] data-[state=open]:ease-enter data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:[animation-duration:var(--motion-exit)] data-[state=closed]:ease-exit';

/** Scrim: 40% in light, 60% in dark, blurred so the page reads as layered. */
export const OVERLAY_BACKDROP_CLASS = `fixed inset-0 z-overlay bg-overlay-scrim/40 text-overlay-fg backdrop-blur-sm dark:bg-overlay-scrim/60 ${OVERLAY_ENTER_CLASS} ${OVERLAY_EXIT_CLASS}`;

/**
 * @deprecated The backdrop fade now lives in OVERLAY_BACKDROP_CLASS for every
 * overlay. Kept so existing imports keep compiling.
 */
export const OVERLAY_SLIDE_BACKDROP_CLASS = '';

/** Slideover keeps its directional slide, emphasized on enter, plain on exit. */
export const OVERLAY_SLIDE_PANEL_CLASS =
  'data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=open]:[animation-duration:var(--motion-enter)] data-[state=open]:ease-emphasized data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=closed]:[animation-duration:var(--motion-exit)] data-[state=closed]:ease-exit';

export const OVERLAY_HEADER_CLASS =
  'flex shrink-0 items-start justify-between gap-4 border-b border-border/60 px-6 py-5';
export const OVERLAY_TITLE_CLASS = 'text-base font-semibold tracking-display text-fg';
export const OVERLAY_DESCRIPTION_CLASS = 'mt-0.5 text-small text-fg-muted';
export const OVERLAY_BODY_CLASS = 'scrollbar-thin min-h-0 flex-1 overflow-y-auto px-6 py-4';
export const OVERLAY_FOOTER_CLASS =
  'flex shrink-0 items-center justify-end gap-2 border-t border-border/60 bg-bg-muted/30 px-6 py-3';

/**
 * Compact dialog close affordance (32px) with a muted resting tone. Rendered as
 * a plain button so the 44px icon Button size cannot win the cascade.
 */
export const OVERLAY_CLOSE_CLASS =
  'focus-ring inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors duration-hover hover:bg-bg-muted hover:text-fg';

export const OVERLAY_PANEL_CLASS =
  'flex w-11/12 max-w-lg flex-col overflow-hidden rounded-overlay border border-border/70 bg-bg-surface shadow-overlay';

/** Centered overlays share one viewport cap so Dialog/Modal cannot drift. */
// ui-token-allow: arbitrary-layout
export const OVERLAY_MAX_HEIGHT_CLASS = 'max-h-[calc(100dvh-2rem)]';

const sizeStyles = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-6xl',
} as const;

const slideSizeStyles = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-4xl',
  xl: 'max-w-5xl',
} as const;

export type OverlaySize = keyof typeof sizeStyles;

export function overlayPanelClass(placement: 'center' | 'right', size: OverlaySize): string {
  const position =
    placement === 'right'
      ? `fixed inset-y-0 right-0 z-modal h-full w-full ${slideSizeStyles[size]} sm:rounded-s-overlay border-s border-border/70 dark:inset-ring-1 dark:inset-ring-overlay-fg/10 ${OVERLAY_SLIDE_PANEL_CLASS}`
      : `fixed left-1/2 top-1/2 z-modal ${OVERLAY_MAX_HEIGHT_CLASS} w-11/12 -translate-x-1/2 -translate-y-1/2 ${OVERLAY_CENTER_PANEL_ANIMATION_CLASS}`;
  const sizeClass = placement === 'right' ? '' : sizeStyles[size];
  return `${position} ${sizeClass} bg-bg-surface shadow-overlay flex flex-col overflow-hidden`;
}
