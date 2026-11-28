import type { ReactNode } from 'react';

type Variant = 'error' | 'success' | 'warning';

interface AlertProps {
  variant?: Variant;
  children: ReactNode;
  className?: string;
  role?: 'alert' | 'status';
}

const variantStyles: Record<Variant, string> = {
  error: 'bg-danger-500/10 text-danger-500 border-danger-500/20',
  success: 'bg-success-500/10 text-success-500 border-success-500/20',
  warning: 'bg-warning-50/10 text-warning-700 border-warning-300/20',
};

export function Alert({ variant = 'error', children, className = '', role }: AlertProps) {
  return (
    <div role={role} className={`p-3 border rounded-md text-sm ${variantStyles[variant]} ${className}`}>
      {children}
    </div>
  );
}
