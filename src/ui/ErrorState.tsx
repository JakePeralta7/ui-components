import { RefreshCw, TriangleExclamationPoint } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert } from './Alert';
import { Button } from './Button';

export interface FormattedApiError {
  message: string;
  detail?: string;
}

const TECHNICAL_DETAIL =
  /network_error|http_\d{3}|traceback|valueerror|validationerror|pydantic|^\s*raise\s|mcpk_|eyJ/i;

const SAFE_ERROR_MESSAGE = "Couldn't complete that request. Try again.";

function errorDetail(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error']) {
      if (typeof record[key] === 'string' && record[key]) return record[key];
    }
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
  return error == null ? 'Unknown error' : String(error);
}

/** Small local equivalent of the gateway's API error formatter. */
export function formatApiError(error: unknown): FormattedApiError {
  const raw = errorDetail(error);
  if (typeof error === 'string') return { message: SAFE_ERROR_MESSAGE };
  if (error instanceof Error && !(error as Error & { status?: number }).status) {
    return { message: SAFE_ERROR_MESSAGE };
  }

  const record = error as Record<string, unknown> | null;
  const status =
    record && typeof record.status === 'number' && Number.isFinite(record.status)
      ? record.status
      : 0;
  const message =
    status === 401
      ? 'Your session has expired. Sign in again.'
      : status === 403
        ? "You don't have permission to do that."
        : status === 404
          ? 'That item no longer exists. Refresh the page.'
          : status === 409
            ? 'Someone else changed this while you were editing. The latest server values were loaded.'
            : status === 429
              ? 'Too many attempts. Wait a moment and try again.'
              : status >= 500
                ? 'The server could not complete the request. Try again shortly.'
                : status > 0
                  ? 'The request could not be completed. Check your input and try again.'
                  : SAFE_ERROR_MESSAGE;
  const detail = TECHNICAL_DETAIL.test(raw) || raw === message ? undefined : raw.slice(0, 400);
  return detail === undefined ? { message } : { message, detail };
}

export type ErrorFormatter = (error: unknown) => string | FormattedApiError;

export interface ErrorStateProps {
  error: unknown | string;
  title?: string;
  onRetry?: () => void;
  className?: string;
  /** App-specific formatter; may return a message or a { message, detail } pair. */
  formatError?: ErrorFormatter;
}

function applyFormatter(error: unknown, formatter: ErrorFormatter | undefined): FormattedApiError {
  if (!formatter) return formatApiError(error);
  const result = formatter(error);
  if (typeof result === 'string') return { message: result };
  if (result && typeof result.message === 'string') return result;
  return formatApiError(error);
}

export function ErrorState({
  error,
  title,
  onRetry,
  className = '',
  formatError,
}: ErrorStateProps) {
  const { message, detail } = applyFormatter(error, formatError);
  return (
    <Alert variant="error" role="alert" className={className}>
      <div className="flex flex-col items-start gap-2">
        <div className="flex items-center gap-2 text-small font-medium">
          <TriangleExclamationPoint
            className="h-4 w-4 shrink-0 text-danger-600"
            aria-hidden="true"
          />
          {title ?? message}
        </div>
        {title ? <p className="text-small text-fg-muted">{message}</p> : null}
        {detail ? (
          <details className="max-w-full text-label text-fg-faint">
            <summary className="cursor-pointer">Technical details</summary>
            <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words">
              {detail}
            </pre>
          </details>
        ) : null}
        {onRetry ? (
          <Button type="button" size="sm" variant="secondary" className="mt-1" onClick={onRetry}>
            <RefreshCw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
        ) : null}
      </div>
    </Alert>
  );
}

/** Gateway-compatible alias for load-failure surfaces. */
export const ApiErrorView = ErrorState;

/** Warning notice shown after a conflict/reseed replaced a draft with server values. */
export function ConflictPanel({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg border border-border bg-warning-50/10 p-3">
      <p className="text-sm text-fg">{children}</p>
    </div>
  );
}
