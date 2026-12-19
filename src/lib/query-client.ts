/**
 * Shared TanStack Query policy for the host apps.
 *
 * Import it from the `./lib/*` subpath; it is deliberately not in the main
 * barrel so an app that does not use TanStack Query never needs the peer:
 *
 * ```ts
 * import { createQueryClient, shouldRetryQuery } from '@jakeperalta7/ui-components/lib/query-client';
 * ```
 *
 * Fleet defaults (previously copy-pasted into every host):
 * - `staleTime: 30_000` - remounts within 30s reuse the cache; mutations
 *   invalidate, so an app's own writes never go stale.
 * - `refetchOnWindowFocus: false` - refresh arrives via mutation
 *   invalidation, explicit retry, polling, or the live stream, not focus.
 * - `retry: shouldRetryQuery` - 4xx client errors are deterministic and
 *   never retry; transient failures retry at most twice.
 * - mutations never retry - a write must not replay.
 *
 * Apps override only `gcTime` (the sanctioned global escape, e.g. for a
 * CSRF-priming query) or a genuinely special query at its call site.
 */
import { QueryClient } from '@tanstack/react-query';

/** Default freshness window for queries, in milliseconds. */
export const QUERY_STALE_TIME_MS = 30_000;

/** Maximum retries after the initial attempt for transient query failures. */
export const QUERY_RETRY_LIMIT = 2;

/**
 * The one retry predicate for every host.
 *
 * A 4xx response is terminal (validation, permission, not-found), so it is
 * never retried; 5xx, timeout and network failures retry at most
 * {@link QUERY_RETRY_LIMIT} times. The status is read structurally instead of
 * with `instanceof` because each app owns its ApiError class (the shared
 * `lib/http` ApiError and every host one expose a numeric `status`).
 */
export function shouldRetryQuery(failureCount: number, error: Error): boolean {
  const status = (error as { status?: unknown } | null | undefined)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) return false;
  return failureCount < QUERY_RETRY_LIMIT;
}

/** Options for {@link createQueryClient}; only the documented escape hatch. */
export interface CreateQueryClientOptions {
  /**
   * Global `gcTime` override in milliseconds (TanStack defaults to 5
   * minutes). Omit it unless an app really needs a different cache lifetime.
   */
  gcTime?: number;
}

/** Create a QueryClient with the fleet defaults above applied. */
export function createQueryClient(options: CreateQueryClientOptions = {}): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        ...(options.gcTime === undefined ? {} : { gcTime: options.gcTime }),
        staleTime: QUERY_STALE_TIME_MS,
        refetchOnWindowFocus: false,
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
