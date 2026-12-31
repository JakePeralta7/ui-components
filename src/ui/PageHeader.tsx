import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface PageHeaderProps {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Heading level; defaults to h2 because this is a section header. */
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  id?: string;
}

/**
 * Section header for use inside PageLayout. The page title itself belongs to
 * PageLayout; `as="h1"` is available for standalone legacy screens.
 */
export function PageHeader({
  title,
  description,
  actions,
  as: Heading = 'h2',
  className = '',
  id,
}: PageHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <div className="min-w-0">
        {title ? (
          <Heading id={id} className="text-section-title text-fg">
            {title}
          </Heading>
        ) : null}
        {description ? <p className="text-small text-fg-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
