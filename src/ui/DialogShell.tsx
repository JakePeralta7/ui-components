/**
 * Internal Radix dialog shell shared by Dialog, Overlay (Modal/Slideover) and
 * CommandPalette. Owns the portal, backdrop, content element, opener-focus
 * capture/restore and optional header/body/footer slots so wrappers only
 * supply their layout and content.
 */
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { type CSSProperties, type ReactNode, useRef } from 'react';
import {
  OVERLAY_BACKDROP_CLASS,
  OVERLAY_BODY_CLASS,
  OVERLAY_CLOSE_CLASS,
  OVERLAY_DESCRIPTION_CLASS,
  OVERLAY_FOOTER_CLASS,
  OVERLAY_HEADER_CLASS,
  OVERLAY_TITLE_CLASS,
} from './overlayStyles';

export interface DialogShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode | undefined;
  children: ReactNode;
  footer?: ReactNode | undefined;
  /** Content element class and style (placement/animation live here). */
  contentClassName?: string | undefined;
  contentStyle?: CSSProperties | undefined;
  /** When set, wraps the header/body/footer slots in an inner card element. */
  cardClassName?: string | undefined;
  backdropClassName?: string | undefined;
  backdropStyle?: CSSProperties | undefined;
  /** Default: true. When false only the dialog Title is rendered (e.g. sr-only). */
  showHeader?: boolean | undefined;
  hideClose?: boolean | undefined;
  headerClassName?: string | undefined;
  titleClassName?: string | undefined;
  descriptionClassName?: string | undefined;
  bodyClassName?: string | undefined;
  footerClassName?: string | undefined;
  ariaModal?: boolean | undefined;
  /** `null` opts out of Radix's aria-describedby binding entirely. */
  describedBy?: string | null | undefined;
  onOpenAutoFocus?: ((event: Event) => void) | undefined;
}

export function DialogShell({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  contentClassName,
  contentStyle,
  cardClassName,
  backdropClassName,
  backdropStyle,
  showHeader = true,
  hideClose = false,
  headerClassName,
  titleClassName,
  descriptionClassName,
  bodyClassName,
  footerClassName,
  ariaModal = false,
  describedBy,
  onOpenAutoFocus,
}: DialogShellProps) {
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const ariaProps = {
    ...(ariaModal ? { 'aria-modal': true } : {}),
    ...(describedBy === null
      ? { 'aria-describedby': undefined }
      : describedBy !== undefined
        ? { 'aria-describedby': describedBy }
        : {}),
  };

  const header = showHeader ? (
    <div className={headerClassName ?? OVERLAY_HEADER_CLASS}>
      <div className="min-w-0">
        <DialogPrimitive.Title className={titleClassName ?? OVERLAY_TITLE_CLASS}>
          {title}
        </DialogPrimitive.Title>
        {description ? (
          <DialogPrimitive.Description
            className={descriptionClassName ?? OVERLAY_DESCRIPTION_CLASS}
          >
            {description}
          </DialogPrimitive.Description>
        ) : null}
      </div>
      {hideClose ? null : (
        <DialogPrimitive.Close asChild>
          <button type="button" aria-label="Close" className={OVERLAY_CLOSE_CLASS}>
            <X className="size-4" />
          </button>
        </DialogPrimitive.Close>
      )}
    </div>
  ) : (
    <DialogPrimitive.Title className={titleClassName ?? OVERLAY_TITLE_CLASS}>
      {title}
    </DialogPrimitive.Title>
  );

  const slots = (
    <>
      {header}
      <div className={bodyClassName ?? OVERLAY_BODY_CLASS}>{children}</div>
      {footer ? <div className={footerClassName ?? OVERLAY_FOOTER_CLASS}>{footer}</div> : null}
    </>
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={backdropClassName ?? OVERLAY_BACKDROP_CLASS}
          style={backdropStyle}
        />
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
          {...ariaProps}
          className={contentClassName}
          style={contentStyle}
        >
          {cardClassName ? <div className={cardClassName}>{slots}</div> : slots}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
