import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import {
  OVERLAY_BACKDROP_CLASS,
  OVERLAY_BODY_CLASS,
  OVERLAY_CARD_ANIMATION_CLASS,
  OVERLAY_CLOSE_CLASS,
  OVERLAY_CONTENT_ANIMATION_CLASS,
  OVERLAY_DESCRIPTION_CLASS,
  OVERLAY_FOOTER_CLASS,
  OVERLAY_HEADER_CLASS,
  OVERLAY_MAX_HEIGHT_CLASS,
  OVERLAY_TITLE_CLASS,
} from './overlayStyles';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  maxWidth?: string;
  /**
   * Called after the opener is captured for focus restore. `preventDefault()`
   * suppresses Radix's first-focusable default so the handler can place focus
   * itself (e.g. ConfirmDialog's least-destructive action).
   */
  onOpenAutoFocus?: (event: Event) => void;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className = '',
  maxWidth = 'max-w-lg',
  onOpenAutoFocus,
}: DialogProps) {
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={OVERLAY_BACKDROP_CLASS} />
        <DialogPrimitive.Content
          onOpenAutoFocus={(event) => {
            restoreFocusRef.current = document.activeElement as HTMLElement | null;
            onOpenAutoFocus?.(event);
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
          className={`group fixed left-1/2 top-1/2 z-modal flex ${OVERLAY_MAX_HEIGHT_CLASS} w-11/12 flex-col overflow-hidden ${maxWidth} -translate-x-1/2 -translate-y-1/2 ${OVERLAY_CONTENT_ANIMATION_CLASS}`}
        >
          <div
            className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-overlay border border-border/70 bg-bg-surface shadow-overlay ${OVERLAY_CARD_ANIMATION_CLASS} ${className}`}
          >
            <div className={OVERLAY_HEADER_CLASS}>
              <div className="min-w-0">
                <DialogPrimitive.Title className={OVERLAY_TITLE_CLASS}>
                  {title}
                </DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className={OVERLAY_DESCRIPTION_CLASS}>
                    {description}
                  </DialogPrimitive.Description>
                ) : null}
              </div>
              <DialogPrimitive.Close asChild>
                <button type="button" aria-label="Close" className={OVERLAY_CLOSE_CLASS}>
                  <X className="size-4" />
                </button>
              </DialogPrimitive.Close>
            </div>
            <div className={OVERLAY_BODY_CLASS}>{children}</div>
            {footer ? <div className={OVERLAY_FOOTER_CLASS}>{footer}</div> : null}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
