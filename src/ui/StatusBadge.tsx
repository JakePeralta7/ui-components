import type { ReactNode } from 'react';
import { Badge, type BadgeVariant } from './Badge';

/**
 * Canonical status tone mapping shared by all apps. Domain-specific overrides
 * can be supplied through `toneMap` without changing the default look.
 */
export const DEFAULT_STATUS_TONES: Record<string, BadgeVariant> = {
  connected: 'success',
  ok: 'success',
  healthy: 'success',
  success: 'success',
  done: 'success',
  delivered: 'success',
  active: 'success',
  registered: 'success',
  enabled: 'success',
  error: 'danger',
  failed: 'danger',
  failure: 'danger',
  disconnected: 'danger',
  down: 'danger',
  connecting: 'warning',
  retrying: 'warning',
  retry: 'warning',
  degraded: 'warning',
  starting: 'warning',
  pending: 'warning',
  disabled: 'neutral',
  unknown: 'neutral',
};

export interface StatusBadgeProps {
  status: string | null | undefined;
  label?: ReactNode;
  toneMap?: Record<string, BadgeVariant>;
  /** Optional 6px tone dot before the label. Additive; defaults to false. */
  dot?: boolean;
  className?: string;
}

export function statusTone(
  status: string | null | undefined,
  toneMap: Record<string, BadgeVariant> = {},
): BadgeVariant {
  const normalized = (status ?? 'unknown').toLowerCase();
  return toneMap[normalized] ?? DEFAULT_STATUS_TONES[normalized] ?? 'neutral';
}

export function StatusBadge({ status, label, toneMap, dot = false, className }: StatusBadgeProps) {
  const normalized = (status ?? 'unknown').toLowerCase();
  return (
    <Badge
      variant={statusTone(normalized, toneMap)}
      dot={dot}
      {...(className !== undefined ? { className } : {})}
    >
      {label ?? normalized}
    </Badge>
  );
}

export interface RevisionBadgeProps {
  revision: number | null | undefined;
  label?: string;
  pending?: boolean;
}

/** Compact indicator for optimistic-concurrency revisions. */
export function RevisionBadge({
  revision,
  label = 'Revision',
  pending = false,
}: RevisionBadgeProps) {
  return (
    <Badge variant={pending ? 'warning' : 'neutral'}>
      {label} {revision == null || revision === 0 ? '—' : revision}
      {pending ? ' · pending' : ''}
    </Badge>
  );
}
