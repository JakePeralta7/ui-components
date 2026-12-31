import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { normalizeTone, type SemanticTone, toneSurfaceStyles } from './toneStyles';

export type AlertVariant = SemanticTone | 'error' | 'warn';

export interface AlertProps {
  variant?: AlertVariant;
  children: ReactNode;
  className?: string;
  role?: 'alert' | 'status';
  /** Full-width band: no rounding or side/top borders, bottom hairline only. */
  flush?: boolean;
}

/** Shared tone surface; `error` remains as the historical danger alias. */
export function Alert({
  variant = 'error',
  children,
  className = '',
  role,
  flush = false,
}: AlertProps) {
  const resolved = normalizeTone(variant);
  return (
    <div
      role={role}
      data-tone={resolved}
      className={cn(
        flush ? 'w-full border-b px-page-x py-3' : 'rounded-md border p-3',
        'text-small',
        toneSurfaceStyles[resolved],
        className,
      )}
    >
      {children}
    </div>
  );
}
