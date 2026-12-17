/** Shared visual language for every dialog, modal and slideover. */
export const OVERLAY_BACKDROP_CLASS =
  'fixed inset-0 z-overlay bg-overlay-scrim/60 text-overlay-fg backdrop-blur-sm';
export const OVERLAY_SLIDE_BACKDROP_CLASS =
  'data-[state=open]:animate-in data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:fade-out';
export const OVERLAY_SLIDE_PANEL_CLASS =
  'data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right';
export const OVERLAY_HEADER_CLASS =
  'flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4';
export const OVERLAY_TITLE_CLASS = 'text-base font-semibold text-fg';
export const OVERLAY_DESCRIPTION_CLASS = 'mt-0.5 text-small text-fg-muted';
export const OVERLAY_BODY_CLASS = 'scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-4';
export const OVERLAY_FOOTER_CLASS =
  'flex shrink-0 items-center justify-end gap-2 border-t border-border px-5 py-3';

export const OVERLAY_PANEL_CLASS =
  'flex w-11/12 max-w-lg flex-col overflow-hidden rounded-lg bg-bg-surface shadow-lg';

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
      ? `fixed inset-y-0 right-0 h-full w-full ${slideSizeStyles[size]} sm:rounded-s-xl border-s border-border ${OVERLAY_SLIDE_PANEL_CLASS}`
      : `fixed left-1/2 top-1/2 ${OVERLAY_MAX_HEIGHT_CLASS} w-11/12 -translate-x-1/2 -translate-y-1/2`;
  const sizeClass = placement === 'right' ? '' : sizeStyles[size];
  return `${position} ${sizeClass} bg-bg-surface shadow-lg flex flex-col overflow-hidden`;
}
