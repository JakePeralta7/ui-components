import type { ReactNode } from 'react';
import { normalizeTone, toneSurfaceStyles, type SemanticTone } from './toneStyles';

export type AlertVariant = SemanticTone | 'error' | 'warn';

export interface AlertProps {
  variant?: AlertVariant;
  children: ReactNode;
  className?: string;
  role?: 'alert' | 'status';
}

/** Shared tone surface; `error` remains as the historical danger alias. */
export function Alert({ variant = 'error', children, className = '', role }: AlertProps) {
  const resolved = normalizeTone(variant);
  return (
    <div
      role={role}
      data-tone={resolved}
      className={`rounded-md border p-3 text-small ${toneSurfaceStyles[resolved]} ${className}`}
    >
      {children}
    </div>
  );
}
