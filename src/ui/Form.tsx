import { Trash } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

export interface FormSectionProps {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

export function FormSection({ title, icon, action, children }: FormSectionProps) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-medium text-fg">
          {icon}
          {title}
        </h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export interface RemoveButtonProps {
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}

export function RemoveButton({ onClick, disabled, title = 'Remove' }: RemoveButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
    >
      <Trash className="h-4 w-4 text-danger-500" />
    </Button>
  );
}

export interface FormFooterProps {
  formId: string;
  onCancel: () => void;
  saving?: boolean;
  submitLabel: string;
}

/** Dialog footer contents; pair with `form={formId}` on the submit button. */
export function FormFooter({ formId, onCancel, saving, submitLabel }: FormFooterProps) {
  return (
    <>
      <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>
        Cancel
      </Button>
      <Button type="submit" form={formId} {...(saving !== undefined ? { loading: saving } : {})}>
        {submitLabel}
      </Button>
    </>
  );
}
