import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  /** Optional icon/illustration slot used by gateway pages. */
  icon?: ReactNode;
  /** Preferred media slot (icon or illustration); takes precedence over `icon`. */
  media?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  media,
  action,
  className = '',
}: EmptyStateProps) {
  const mediaSlot = media ?? icon;
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border/70 px-6 py-10 text-center',
        className,
      )}
    >
      {mediaSlot ? (
        <div className="flex size-10 items-center justify-center rounded-card bg-bg-muted text-fg-muted">
          {mediaSlot}
        </div>
      ) : null}
      <h3 className="text-small font-semibold text-fg">{title}</h3>
      {description ? <p className="max-w-sm text-small text-fg-muted">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
