/**
 * Shared Radix-backed overlay shell used by Modal, Slideover and legacy callers.
 * Provides focus trap, Escape handling and scroll lock from Radix; opener
 * focus restore is captured manually (Radix only restores to a Trigger, and
 * controlled overlays have none) — mirroring Dialog.
 */
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { Button } from './Button';
import {
  OVERLAY_BACKDROP_CLASS,
  OVERLAY_BODY_CLASS,
  OVERLAY_DESCRIPTION_CLASS,
  OVERLAY_FOOTER_CLASS,
  OVERLAY_HEADER_CLASS,
  OVERLAY_SLIDE_BACKDROP_CLASS,
  OVERLAY_TITLE_CLASS,
  type OverlaySize,
  overlayPanelClass,
} from './overlayStyles';

export interface OverlayProps {
  isOpen: boolean;
  onClose: () => void;
  /** Accepts nodes now; plain strings remain supported. */
  title: ReactNode;
  subtitle?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Override positioning/sizing when a caller needs a bespoke panel. */
  panelClassName?: string;
  placement?: 'center' | 'right';
  size?: OverlaySize;
  hideClose?: boolean;
  zIndex?: number;
}

export function Overlay({
  isOpen,
  onClose,
  title,
  subtitle,
  description,
  children,
  footer,
  panelClassName,
  placement = 'center',
  size = 'md',
  hideClose = false,
  zIndex = 50,
}: OverlayProps) {
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const backdropClassName =
    placement === 'right'
      ? `${OVERLAY_BACKDROP_CLASS} ${OVERLAY_SLIDE_BACKDROP_CLASS}`
      : OVERLAY_BACKDROP_CLASS;

  return (
    <DialogPrimitive.Root
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={backdropClassName} style={{ zIndex }} />
        <DialogPrimitive.Content
          onOpenAutoFocus={() => {
            restoreFocusRef.current = document.activeElement as HTMLElement | null;
          }}
          onCloseAutoFocus={(event) => {
            const opener = restoreFocusRef.current;
            restoreFocusRef.current = null;
            // Radix has no Trigger here, so restore the opener ourselves.
            if (opener?.isConnected) {
              event.preventDefault();
              opener.focus();
            }
          }}
          className={panelClassName ?? overlayPanelClass(placement, size)}
          style={{ zIndex: zIndex + 1 }}
        >
          <div className={OVERLAY_HEADER_CLASS}>
            <div className="min-w-0">
              <DialogPrimitive.Title className={OVERLAY_TITLE_CLASS}>{title}</DialogPrimitive.Title>
              {(description ?? subtitle) ? (
                <DialogPrimitive.Description className={OVERLAY_DESCRIPTION_CLASS}>
                  {description ?? subtitle}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            {hideClose ? null : (
              <DialogPrimitive.Close asChild>
                <Button variant="ghost" size="icon" aria-label="Close">
                  <X className="h-4 w-4" />
                </Button>
              </DialogPrimitive.Close>
            )}
          </div>
          <div className={OVERLAY_BODY_CLASS}>{children}</div>
          {footer ? <div className={OVERLAY_FOOTER_CLASS}>{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
