import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from '../ui/Button';

export interface SettingsSaveBarProps {
  /** Whether the settings draft differs from its baseline. */
  dirty: boolean;
  /** A save is in flight: every action is disabled and Save shows its spinner. */
  saving?: boolean;
  /** Save button label. Defaults to "Save changes". */
  saveLabel?: string;
  /** Discard button label. Defaults to "Discard". */
  discardLabel?: string;
  /** Label for the optional third action; only used when `onDiscardAll` is supplied. */
  discardAllLabel?: string;
  /** Save handler. When omitted, Save is `type="submit"` for the surrounding form. */
  onSave?: () => void;
  onDiscard?: () => void;
  /** Renders the Discard all action only when this handler is supplied. */
  onDiscardAll?: () => void;
  /** Left-hand state text, for example "3 unsaved changes". */
  summary?: ReactNode;
  /** Extra content beside the summary (counts, restart notice...). */
  children?: ReactNode;
  /** Pin the bar to the bottom of the viewport. Defaults to true. */
  sticky?: boolean;
  /** Extra reason to disable every action (read-only mode, blocked save...). */
  disabled?: boolean;
  className?: string;
}

/**
 * Sticky settings action bar: summary on the left, Discard/Discard all/Save on
 * the right at `sm` and up, stacked full-width buttons below it. Save falls
 * back to `type="submit"` when no `onSave` handler is given, so the bar can sit
 * inside a plain `<form>` or drive an app-managed draft. Clean and saving
 * states disable every action; Discard all only exists with its handler.
 */
export function SettingsSaveBar({
  dirty,
  saving = false,
  saveLabel = 'Save changes',
  discardLabel = 'Discard',
  discardAllLabel = 'Discard all',
  onSave,
  onDiscard,
  onDiscardAll,
  summary,
  children,
  sticky = true,
  disabled = false,
  className,
}: SettingsSaveBarProps) {
  const inactive = disabled || saving || !dirty;
  const saveButtonClass = 'w-full sm:w-auto';
  return (
    // biome-ignore lint/a11y/useSemanticElements: an action bar groups buttons across a page region; a fieldset would add form/legend semantics and its own layout defaults
    <div
      role="group"
      aria-label="Settings actions"
      className={cn(
        'flex flex-col gap-3 border-t border-border bg-bg-surface/95 px-4 pt-3 pb-safe backdrop-blur-sm',
        sticky && 'sticky bottom-0 z-sticky',
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {summary !== undefined || children !== undefined ? (
          <div className="min-w-0 text-small text-fg-muted">
            {summary}
            {children}
          </div>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:ms-auto sm:flex-row sm:items-center sm:justify-end">
          {onDiscardAll ? (
            <Button
              type="button"
              variant="ghost"
              className={saveButtonClass}
              onClick={onDiscardAll}
              disabled={inactive}
            >
              {discardAllLabel}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            className={saveButtonClass}
            onClick={onDiscard}
            disabled={inactive || onDiscard === undefined}
          >
            {discardLabel}
          </Button>
          {onSave ? (
            <Button
              type="button"
              className={saveButtonClass}
              onClick={onSave}
              disabled={inactive}
              loading={saving}
            >
              {saveLabel}
            </Button>
          ) : (
            <Button type="submit" className={saveButtonClass} disabled={inactive} loading={saving}>
              {saveLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
