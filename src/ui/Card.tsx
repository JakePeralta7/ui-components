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
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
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

export type CardSectionProps = HTMLAttributes<HTMLDivElement>;

export function CardHeader({ className = '', children, ...props }: CardSectionProps) {
  return (
    <div {...props} className={`flex flex-col gap-1.5 p-6 ${className}`}>
      {children}
    </div>
  );
}

export function CardBody({ className = '', children, ...props }: CardSectionProps) {
  return (
    <div {...props} className={`p-6 pt-0 ${className}`}>
      {children}
    </div>
  );
}

export function CardFooter({ className = '', children, ...props }: CardSectionProps) {
  return (
    <div {...props} className={`flex items-center p-6 pt-0 ${className}`}>
      {children}
    </div>
  );
}
