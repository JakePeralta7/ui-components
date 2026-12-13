import { Toaster as SonnerToaster } from 'sonner';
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
 * Optional sonner adapter. Import from `@ui/adapters/sonner` only in apps that
 * already depend on sonner; the main barrel stays dependency-free.
 */
export function Toaster({
  theme,
  position = 'bottom-right',
  richColors = true,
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
    />
  );
}
