import type { ReactNode } from 'react';
import { DialogShell } from './DialogShell';
import {
  OVERLAY_CARD_ANIMATION_CLASS,
  OVERLAY_CONTENT_ANIMATION_CLASS,
  OVERLAY_MAX_HEIGHT_CLASS,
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
  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={footer}
      onOpenAutoFocus={onOpenAutoFocus}
      contentClassName={`group fixed left-1/2 top-1/2 z-modal flex ${OVERLAY_MAX_HEIGHT_CLASS} w-11/12 flex-col overflow-hidden ${maxWidth} -translate-x-1/2 -translate-y-1/2 ${OVERLAY_CONTENT_ANIMATION_CLASS}`}
      cardClassName={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-overlay border border-border/70 bg-bg-surface shadow-overlay ${OVERLAY_CARD_ANIMATION_CLASS} ${className}`}
    >
      {children}
    </DialogShell>
  );
}
