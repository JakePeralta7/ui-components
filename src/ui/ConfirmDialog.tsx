import { type ReactNode, useRef } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  /** Legacy shared-API body copy. */
  message?: ReactNode;
  /** Preferred body copy; falls back to `message`. */
  description?: ReactNode;
  error?: ReactNode;
  /**
   * Outcome-labelled confirm text (GOV.UK pattern): name the consequence,
   * e.g. "Delete workspace" — not a bare "Delete", "Confirm" or "Yes".
   * Defaults to "Delete" for backward compatibility with existing hosts.
   */
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  /**
   * Where focus lands when the dialog opens. Defaults to `"cancel"`, the
   * least destructive action, so an accidental Enter/Space cannot confirm.
   */
  initialFocus?: 'cancel' | 'confirm';
  loading?: boolean;
  onConfirm: () => void;
  /** Legacy close callback. */
  onCancel?: () => void;
  /** Controlled open callback; both callbacks fire on close. */
  onOpenChange?: (open: boolean) => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  description,
  error,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  initialFocus = 'cancel',
  loading = false,
  onConfirm,
  onCancel,
  onOpenChange,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    onCancel?.();
    onOpenChange?.(false);
  };

  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    const preferred = initialFocus === 'cancel' ? cancelRef.current : confirmRef.current;
    const fallback = initialFocus === 'cancel' ? confirmRef.current : cancelRef.current;
    const target = preferred && !preferred.disabled ? preferred : fallback;
    target?.focus();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          onOpenChange?.(true);
        } else {
          close();
        }
      }}
      title={title}
      description={description ?? message}
      onOpenAutoFocus={handleOpenAutoFocus}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" onClick={close} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button ref={confirmRef} variant={variant} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {error ? <div className="mb-3">{error}</div> : null}
      {variant === 'danger' ? (
        <p className="text-sm text-fg-muted">This action cannot be undone.</p>
      ) : null}
    </Dialog>
  );
}
