import type { HTMLAttributes, ReactNode } from 'react';

type Padding = 'none' | 'sm' | 'md' | 'lg';
type Variant = 'default' | 'bordered';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: Variant;
  padding?: Padding;
  children?: ReactNode;
}

const paddingStyles: Record<Padding, string> = {
  none: '',
  sm: 'p-card-sm',
  md: 'p-card',
  lg: 'p-card-lg',
};

const variantStyles: Record<Variant, string> = {
  default: 'bg-bg-surface rounded-lg shadow-sm',
  bordered: 'bg-bg-surface rounded-lg border border-border',
};

export function Card({
  variant = 'default',
  padding = 'md',
  children,
  className = '',
  onClick,
  ...props
}: CardProps) {
  return (
    <div
      {...props}
      onClick={onClick}
      className={`${variantStyles[variant]} ${paddingStyles[padding]} ${className} ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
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
    <div {...props} className={`flex items-start justify-between gap-4 border-b border-border p-card ${className}`}>
      <div className="min-w-0">
        {title ? <h2 className="text-section-title text-fg">{title}</h2> : null}
        {description ? <p className="mt-0.5 text-small text-fg-muted">{description}</p> : null}
        {children}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function CardBody({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props} className={`p-card pt-0 ${className}`}>
      {children}
    </div>
  );
}

export function CardFooter({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props} className={`flex items-center p-card pt-0 ${className}`}>
      {children}
    </div>
  );
}
