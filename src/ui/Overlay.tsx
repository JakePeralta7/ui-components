/**
 * Shared Radix-backed overlay shell used by Modal, Slideover and legacy callers.
 * Provides focus trap, Escape handling and scroll lock from Radix; opener
 * focus restore is captured manually (Radix only restores to a Trigger, and
 * controlled overlays have none) — mirroring Dialog.
 */
import type { ReactNode } from 'react';
import { DialogShell } from './DialogShell';
import { type OverlaySize, overlayPanelClass } from './overlayStyles';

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
  /**
   * Legacy escape hatch for hosts that must escape the semantic stacking
   * order. When omitted the backdrop uses z-overlay and the panel z-modal.
   */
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
  zIndex,
}: OverlayProps) {
  const backdropStyle = zIndex === undefined ? undefined : { zIndex };
  const panelStyle = zIndex === undefined ? undefined : { zIndex: zIndex + 1 };

  return (
    <DialogShell
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      description={description ?? subtitle}
      footer={footer}
      hideClose={hideClose}
      contentClassName={`${panelClassName ?? overlayPanelClass(placement, size)}${zIndex === undefined ? ' z-modal' : ''}`}
      contentStyle={panelStyle}
      backdropStyle={backdropStyle}
    >
      {children}
    </DialogShell>
  );
}
