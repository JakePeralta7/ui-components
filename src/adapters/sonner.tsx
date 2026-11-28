import { Toaster as SonnerToaster } from 'sonner';

export interface ToasterProps {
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
  theme = 'system',
  position = 'bottom-right',
  richColors = true,
  closeButton = true,
  duration = 4000,
}: ToasterProps) {
  return (
    <SonnerToaster
      theme={theme}
      position={position}
      richColors={richColors}
      closeButton={closeButton}
      duration={duration}
    />
  );
}
