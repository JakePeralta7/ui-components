import type { ReactNode } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Modal } from './Modal';

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  /** Legacy shared-API body copy. */
  message?: ReactNode;
  /** Gateway API body copy; falls back to `message`. */
  description?: ReactNode;
  error?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  /** Legacy close callback. */
  onCancel?: () => void;
  /** Gateway-style controlled open callback; enables the Radix Dialog path. */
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

  // Gateway call sites pass onOpenChange; keep the original Modal for legacy call sites.
  if (onOpenChange) {
    return (
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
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
        <p className="text-sm text-fg-muted">This action cannot be undone.</p>
      </Dialog>
    );
  }

  return (
    <Modal
      isOpen={open}
      onClose={close}
      title={typeof title === 'string' ? title : String(title)}
      size="sm"
    >
      <p className="text-sm text-fg-muted">{description ?? message}</p>
      {error ? <div className="mt-3">{error}</div> : null}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={close} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
