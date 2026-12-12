import { Toaster as SonnerToaster } from 'sonner';
import { useIsDark } from '../hooks/useTheme';
import type { ThemeInitOptions } from '../theme-init';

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
  duration = 4000,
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
