import type { ReactNode } from 'react';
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
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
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
  loading = false,
  onConfirm,
  onCancel,
  onOpenChange,
}: ConfirmDialogProps) {
  const close = () => {
    onCancel?.();
    onOpenChange?.(false);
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
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} loading={loading} onClick={onConfirm}>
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
