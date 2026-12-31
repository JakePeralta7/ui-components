import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

type Padding = 'none' | 'sm' | 'md' | 'lg';
type Variant = 'default' | 'bordered';

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onClick'> {
  variant?: Variant;
  padding?: Padding;
  children?: ReactNode;
}

// Tighter than the p-card spacing scale: 16/20/24px instead of 16/24/32px.
const paddingStyles: Record<Padding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

// Elevation ladder: light reads through a hairline border plus the xs ambient
// shadow; dark swaps in the sm shadow, whose inset top highlight is what makes
// the surface read as raised on a near-black background.
const variantStyles: Record<Variant, string> = {
  default: 'bg-bg-surface rounded-card border border-border/60 shadow-xs dark:shadow-sm',
  bordered: 'bg-bg-surface rounded-card border border-border',
};

export function Card({
  variant = 'default',
  padding = 'md',
  children,
  className = '',
  ...props
}: CardProps) {
  return (
    <div {...props} className={cn(variantStyles[variant], paddingStyles[padding], className)}>
      {children}
    </div>
  );
}

export interface CardSectionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Convenience heading slot used by app pages; children remain supported. */
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

export function CardHeader({
  className = '',
  title,
  description,
  actions,
  children,
  ...props
}: CardSectionProps) {
  return (
    <div
      {...props}
      className={cn(
        'flex flex-wrap items-start justify-between gap-4 border-b border-border/60 px-5 py-4',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {title ? (
          <h2 className="text-base font-semibold tracking-display text-fg">{title}</h2>
        ) : null}
        {description ? <p className="mt-0.5 text-small text-fg-muted">{description}</p> : null}
        {children}
      </div>
      {actions ? (
        <div className="flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export function CardBody({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props} className={cn('px-5 pb-5 pt-0', className)}>
      {children}
    </div>
  );
}

export function CardFooter({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props} className={cn('flex items-center px-5 pb-5 pt-0', className)}>
      {children}
    </div>
  );
}
