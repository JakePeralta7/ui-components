import type { ReactNode } from 'react';

export type BadgeVariant = 'success' | 'danger' | 'warning' | 'neutral';

interface BadgeProps {
  variant: BadgeVariant;
  children: ReactNode;
  className?: string;
  title?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-success-500/10 text-success-500 border border-success-500/20',
  danger: 'bg-danger-500/10 text-danger-500 border border-danger-500/20',
  warning: 'bg-warning-50/10 text-warning-700 border border-warning-300/20',
  neutral: 'bg-bg-muted text-fg-muted border border-border',
};

export function Badge({ variant, children, className = '', title }: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-block px-2 py-1 rounded-sm text-xs font-medium ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
