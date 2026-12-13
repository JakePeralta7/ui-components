import type { ReactNode } from 'react';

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
      className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-6 py-12 text-center ${className}`}
    >
      {mediaSlot ? <div className="text-fg-subtle">{mediaSlot}</div> : null}
      <h3 className="text-sm font-semibold text-fg">{title}</h3>
      {description ? <p className="max-w-sm text-sm text-fg-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
