import { describe, expect, it } from 'vitest';
import { ApiError } from './http';
import {
  createQueryClient,
  QUERY_RETRY_LIMIT,
  QUERY_STALE_TIME_MS,
  shouldRetryQuery,
} from './query-client';

describe('shouldRetryQuery', () => {
  it('never retries 4xx client errors', () => {
    expect(shouldRetryQuery(0, new ApiError({ status: 400 }))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError({ status: 403 }))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError({ status: 404 }))).toBe(false);
    expect(shouldRetryQuery(0, new ApiError({ status: 422 }))).toBe(false);
  });

  it('retries transient failures at most twice', () => {
    const serverError = new ApiError({ status: 503 });
    expect(shouldRetryQuery(0, serverError)).toBe(true);
    expect(shouldRetryQuery(1, serverError)).toBe(true);
    expect(shouldRetryQuery(QUERY_RETRY_LIMIT, serverError)).toBe(false);

    const networkError = new Error('network down');
    expect(shouldRetryQuery(0, networkError)).toBe(true);
    expect(shouldRetryQuery(QUERY_RETRY_LIMIT, networkError)).toBe(false);
  });

  it('tolerates a null or undefined error', () => {
    expect(shouldRetryQuery(0, null as unknown as Error)).toBe(true);
    expect(shouldRetryQuery(2, undefined as unknown as Error)).toBe(false);
  });

  it('reads a host ApiError status structurally', () => {
    // Hosts own their ApiError classes; a plain status-bearing error counts.
    const hostError = Object.assign(new Error('missing'), { name: 'ApiError', status: 401 });
    expect(shouldRetryQuery(0, hostError)).toBe(false);
    expect(shouldRetryQuery(0, Object.assign(new Error('boom'), { status: 500 }))).toBe(true);
  });
});

describe('createQueryClient', () => {
  it('applies the documented fleet defaults exactly once', () => {
    const client = createQueryClient();
    const defaults = client.getDefaultOptions();

    expect(defaults.queries).toMatchObject({
      staleTime: QUERY_STALE_TIME_MS,
      refetchOnWindowFocus: false,
      retry: shouldRetryQuery,
    });
    expect(defaults.queries?.gcTime).toBeUndefined();
    expect(defaults.mutations?.retry).toBe(false);
  });

  it('allows only the gcTime escape hatch', () => {
    const client = createQueryClient({ gcTime: 0 });
    expect(client.getDefaultOptions().queries?.gcTime).toBe(0);
    expect(client.getDefaultOptions().queries?.retry).toBe(shouldRetryQuery);
  });
});
