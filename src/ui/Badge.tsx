import type { ReactNode } from 'react';
import { normalizeTone, type SemanticTone, toneSurfaceStyles } from './toneStyles';

export type BadgeVariant = SemanticTone | 'error';

/** Deprecated gateway-compatible alias; prefer `variant`. */
export type BadgeTone = 'neutral' | 'info' | 'success' | 'danger' | 'warn';

export interface BadgeProps {
  /** Primary variant. Defaults to `neutral` when omitted. */
  variant?: BadgeVariant;
  /** @deprecated Use `variant`; `warn` maps to `warning`, `error` to `danger`. */
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  title?: string;
}

export function Badge({ variant, tone, children, className = '', title }: BadgeProps) {
  const resolved = normalizeTone(variant ?? tone);
  return (
    <span
      title={title}
      data-tone={resolved}
      className={`inline-block whitespace-nowrap rounded-sm border px-2 py-1 text-caption font-medium ${toneSurfaceStyles[resolved]} ${className}`}
    >
      {children}
    </span>
  );
}
