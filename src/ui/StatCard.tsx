import type { ReactNode } from 'react';
import { useUiRouter } from '../router';
import { Card } from './Card';
import { ErrorState } from './ErrorState';

export interface StatCardProps {
  label: string;
  /** New API value; `children` remains supported for existing call sites. */
  value?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  to?: string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  iconClassName?: string;
  valueClassName?: string;
  className?: string;
}

export function StatCard({
  icon,
  iconClassName = 'bg-bg-muted text-fg-muted',
  label,
  value,
  children,
  hint,
  to,
  loading = false,
  error,
  onRetry,
  valueClassName = 'text-2xl font-bold text-fg',
  className = '',
}: StatCardProps) {
  const { Link } = useUiRouter();

  let content: ReactNode;
  if (loading) {
    content = (
      <div className="flex items-center gap-3" aria-busy="true">
        <div className="h-10 w-10 animate-pulse rounded-lg bg-bg-muted" />
        <div className="space-y-2">
          <div className="h-3 w-20 animate-pulse rounded bg-bg-muted" />
          <div className="h-6 w-16 animate-pulse rounded bg-bg-muted" />
        </div>
      </div>
    );
  } else if (error != null && error !== false) {
    content = <ErrorState error={error} title={label} onRetry={onRetry} />;
  } else {
    content = (
      <div className="flex items-center gap-3">
        {icon ? <div className={`p-2 rounded-lg ${iconClassName}`}>{icon}</div> : null}
        <div>
          <p className="text-sm text-fg-muted">{label}</p>
          <p className={valueClassName}>{value ?? children}</p>
          {hint ? <p className="mt-1 text-xs text-fg-subtle">{hint}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <Card variant="bordered" padding="sm" className={className}>
      {to && !loading && error == null ? (
        <Link
          to={to}
          className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </Card>
  );
}
