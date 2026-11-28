import type { ReactNode } from 'react';

type Padding = 'none' | 'sm' | 'md' | 'lg';
type Variant = 'default' | 'bordered';

interface CardProps {
  variant?: Variant;
  padding?: Padding;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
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
}: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`${variantStyles[variant]} ${paddingStyles[padding]} ${className} ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {children}
    </div>
  );
}
