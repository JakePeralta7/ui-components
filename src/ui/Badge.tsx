import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { normalizeTone, type SemanticTone, toneSurfaceStyles } from './toneStyles';

export type BadgeVariant = SemanticTone | 'error';

/** Deprecated gateway-compatible alias; prefer `variant`. */
export type BadgeTone = 'neutral' | 'info' | 'success' | 'danger' | 'warn';

export interface BadgeProps {
  /** Primary variant. Defaults to `neutral` when omitted. */
  variant?: BadgeVariant;
  /** @deprecated Use `variant`; `warn` maps to `warning`, `error` to `danger`. */
  tone?: BadgeTone;
  /** Optional 6px tone dot before the label. Additive; defaults to false. */
  dot?: boolean;
  children: ReactNode;
  className?: string;
  title?: string;
}

export function Badge({ variant, tone, dot = false, children, className, title }: BadgeProps) {
  const resolved = normalizeTone(variant ?? tone);
  return (
    <span
      title={title}
      data-tone={resolved}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-caption font-medium',
        toneSurfaceStyles[resolved],
        className,
      )}
    >
      {dot ? (
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
      ) : null}
      {children}
    </span>
  );
}
