import { CircleCheck, CircleX, Info, TriangleExclamationPoint, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Toaster as SonnerToaster, type ToastClassnames } from 'sonner';
import { useIsDark } from '../hooks/useTheme';
import type { ThemeInitOptions } from '../theme-init';

/**
 * Default toast lifetime for the shared Toaster: 4000ms. Sonner pauses the
 * countdown while a toast is hovered or interacted with, and announces new
 * toasts through a polite live region, so the 4s default stays readable
 * without stealing attention.
 */
export const TOASTER_DEFAULT_DURATION_MS = 4000;

export interface ToasterProps extends ThemeInitOptions {
  /** Omit to follow the `.dark` class managed by useTheme/theme-init. */
  theme?: 'light' | 'dark' | 'system';
  position?:
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right';
  richColors?: boolean;
  closeButton?: boolean;
  /** Auto-dismiss delay in ms. Default: `TOASTER_DEFAULT_DURATION_MS` (4000). */
  duration?: number;
}

/**
 * Shared toast chrome: the card surface, type scale and control styling on top
 * of sonner's layout. Tones are carried by the icon and a 3px start rail (see
 * the toast-rail-* utilities in theme.css), not by tinting the whole surface.
 */
const TOASTER_CLASSNAMES = {
  toast: 'rounded-card border border-border/70 bg-bg-surface text-fg shadow-overlay',
  title: 'text-small font-medium',
  description: 'text-caption text-fg-muted',
  actionButton: 'rounded-md h-7 px-2 text-caption',
  cancelButton: 'rounded-md h-7 px-2 text-caption',
  closeButton: 'group text-fg-subtle',
  success: 'toast-rail-success',
  info: 'toast-rail-info',
  warning: 'toast-rail-warning',
  error: 'toast-rail-danger',
} satisfies ToastClassnames;

/**
 * Sonner's own stylesheet paints the toast through private custom properties.
 * Point them at the shared tokens (and override the radius/shadow) so the card
 * surface, hairline border and overlay elevation actually win the cascade.
 * Keys are quoted so they read as sonner's private variables, not shared
 * token overrides.
 */
const TOASTER_SURFACE_STYLE = {
  '--normal-bg': 'hsl(var(--bg-surface))',
  '--normal-border': 'hsl(var(--border-default) / 0.7)',
  '--normal-text': 'hsl(var(--fg-default))',
  '--border-radius': 'var(--token-radius-card)',
  boxShadow: 'var(--token-shadow-overlay)',
} as CSSProperties;

const TOASTER_ICONS = {
  success: <CircleCheck className="h-4 w-4 text-success-600" aria-hidden="true" />,
  info: <Info className="h-4 w-4 text-accent-600" aria-hidden="true" />,
  warning: <TriangleExclamationPoint className="h-4 w-4 text-warning-600" aria-hidden="true" />,
  error: <CircleX className="h-4 w-4 text-danger-600" aria-hidden="true" />,
  close: (
    <X
      className="h-3 w-3 text-fg-subtle transition-colors group-hover:text-fg"
      aria-hidden="true"
    />
  ),
};

/**
 * Optional sonner adapter. Import from `@ui/adapters/sonner` only in apps that
 * already depend on sonner; the main barrel stays dependency-free.
 */
export function Toaster({
  theme,
  position = 'bottom-right',
  richColors = false,
  closeButton = true,
  duration = TOASTER_DEFAULT_DURATION_MS,
  storageKey,
  defaultTheme,
}: ToasterProps) {
  const isDark = useIsDark({
    ...(storageKey !== undefined ? { storageKey } : {}),
    ...(defaultTheme !== undefined ? { defaultTheme } : {}),
  });
  return (
    <SonnerToaster
      theme={theme ?? (isDark ? 'dark' : 'light')}
      position={position}
      richColors={richColors}
      closeButton={closeButton}
      duration={duration}
      icons={TOASTER_ICONS}
      offset={16}
      gap={8}
      visibleToasts={3}
      toastOptions={{
        classNames: TOASTER_CLASSNAMES,
        style: TOASTER_SURFACE_STYLE,
      }}
    />
  );
}
