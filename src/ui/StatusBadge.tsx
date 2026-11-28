import { Badge, type BadgeVariant } from './Badge';

const STATUS_TONES: Record<string, BadgeVariant> = {
  connected: 'success',
  ok: 'success',
  healthy: 'success',
  error: 'danger',
  failed: 'danger',
  disconnected: 'warning',
  connecting: 'warning',
  retrying: 'warning',
  degraded: 'warning',
  registered: 'warning',
  starting: 'warning',
  disabled: 'neutral',
  unknown: 'neutral',
};

export function StatusBadge({ status }: { status: string | null }) {
  const normalized = (status ?? 'unknown').toLowerCase();
  return <Badge variant={STATUS_TONES[normalized] ?? 'neutral'}>{normalized}</Badge>;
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
