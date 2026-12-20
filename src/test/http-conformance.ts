import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type FetchImplementation = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/**
 * The fetch stub the suite drives. In a host this is usually a bare
 * `vi.fn()`; the suite installs its own implementation per case and resets
 * the mock between cases, so it must not carry a default implementation.
 */
export interface HttpConformanceFetchMock extends FetchImplementation {
  mock: { calls: ReadonlyArray<readonly [RequestInfo | URL, RequestInit | undefined]> };
  mockClear(): unknown;
  mockReset(): unknown;
  mockImplementation(implementation: FetchImplementation): unknown;
  mockImplementationOnce(implementation: FetchImplementation): unknown;
}

/** CSRF capabilities of the host client under test. */
export interface HttpCsrfContractOptions {
  /** Header carrying the token (default `X-CSRF-Token`). */
  headerName?: string | undefined;
  /** Methods that must carry the header (default POST/PUT/PATCH/DELETE). */
  mutatingMethods?: readonly string[] | undefined;
  /** Whether the client retries a CSRF rejection once (default `true`). */
  retries?: boolean | undefined;
}

/** Adapter over the host's 401 signal (e.g. `createUnauthorizedSignal`). */
export interface HttpUnauthorizedContractOptions {
  /** Register a listener; return an unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** Reset the host's single-flight latch between cases, when it has one. */
  reset?(): void;
}

/** Host-specific capabilities and seams for {@link describeHttpClientContract}. */
export interface HttpClientContractOptions {
  /** The host's typed request function (the P1 entry point). */
  request: (input: string, init?: RequestInit) => Promise<unknown>;
  /** Set or clear the CSRF token the host client reads (no network refresh). */
  setCsrfToken: (token: string | null) => void | Promise<void>;
  /** Fetch stub the host client uses; the suite fully controls it. */
  fetchMock: HttpConformanceFetchMock;
  /** The host's default timeout in ms; omit when the host has no timeout policy. */
  timeoutMs?: number | undefined;
  /** CSRF support; omit when the host has no CSRF policy. */
  csrf?: HttpCsrfContractOptions | undefined;
  /** 401 signal support; omit when the host has no unauthorized signal. */
  unauthorized?: HttpUnauthorizedContractOptions | undefined;
}

function jsonResponse(
  value: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    url: '',
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    text: async () => JSON.stringify(value),
  } as unknown as Response;
}

function emptyResponse(status = 204): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    url: '',
    headers: { get: () => null },
    text: async () => '',
  } as unknown as Response;
}

/** A fetch that never settles until its composed signal aborts. */
function hangingFetch(_input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () =>
      reject(init.signal?.reason ?? new Error('aborted')),
    );
  });
}

function headerValue(headers: HeadersInit | undefined, name: string): string | null {
  if (!headers) return null;
  const lower = name.toLowerCase();
  if (typeof Headers !== 'undefined' && headers instanceof Headers) return headers.get(name);
  if (Array.isArray(headers)) {
    for (const [key, value] of headers) {
      if (key.toLowerCase() === lower) return value;
    }
    return null;
  }
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower) return value;
  }
  return null;
}

function errorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('status' in error)) return undefined;
  const status = (error as { status: unknown }).status;
  return typeof status === 'number' ? status : undefined;
}

/** Await a promise expected to reject, returning its rejection reason. */
async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  let value: unknown;
  try {
    value = await promise;
  } catch (error) {
    return error;
  }
  throw new Error(`Expected the request to reject, but it resolved with ${JSON.stringify(value)}`);
}

/**
 * Register the shared HTTP client contract suite (the executable form of the
 * hub's published P1-P8 contract) against a host client.
 *
 * The suite is framework-light: it injects the host's `request`,
 * `setCsrfToken` and fetch stub, mocks fetch (never the network), and uses
 * fake timers only for the timeout case. Optional host policies are declared
 * through the options, so a host without a timeout, CSRF or 401 signal runs
 * the applicable subset instead of failing on capabilities it never had.
 */
export function describeHttpClientContract(options: HttpClientContractOptions): void {
  const { request, setCsrfToken, fetchMock } = options;
  const headerName = options.csrf?.headerName ?? 'X-CSRF-Token';
  const mutatingMethods = options.csrf?.mutatingMethods ?? ['POST', 'PUT', 'PATCH', 'DELETE'];
  const retries = options.csrf !== undefined && options.csrf.retries !== false;
  const timeoutMs = options.timeoutMs;

  describe('HTTP client contract', () => {
    beforeEach(async () => {
      fetchMock.mockReset();
      await setCsrfToken(null);
      options.unauthorized?.reset?.();
    });

    afterEach(async () => {
      fetchMock.mockReset();
      await setCsrfToken(null);
      vi.useRealTimers();
    });

    it('resolves an empty 204 success to undefined', async () => {
      fetchMock.mockImplementation(async () => emptyResponse(204));
      await expect(request('/api/items/1', { method: 'DELETE' })).resolves.toBeUndefined();
    });

    it('rejects a canonical problem+json envelope with its status', async () => {
      fetchMock.mockImplementation(async () =>
        jsonResponse(
          {
            type: 'about:blank',
            title: 'Validation failed',
            status: 422,
            detail: '2 fields are invalid',
            code: 'validation_error',
          },
          422,
        ),
      );

      const error = await rejectionOf(request('/api/items', { method: 'POST' }));

      expect(error).toBeInstanceOf(Error);
      expect(errorStatus(error)).toBe(422);
      expect(String((error as Error).message)).not.toBe('');
    });

    it('rejects a message-only envelope with its status (legacy fallback)', async () => {
      fetchMock.mockImplementation(async () => jsonResponse({ message: 'Boom' }, 400));

      const error = await rejectionOf(request('/api/items'));

      expect(error).toBeInstanceOf(Error);
      expect(errorStatus(error)).toBe(400);
    });

    it('rejects a network failure instead of resolving', async () => {
      fetchMock.mockImplementation(async () => {
        throw new TypeError('Failed to fetch');
      });

      const error = await rejectionOf(request('/api/offline'));

      expect(error).toBeInstanceOf(Error);
      const status = errorStatus(error);
      expect(status === 0 || status === undefined).toBe(true);
    });

    it('propagates a caller abort', async () => {
      const controller = new AbortController();
      fetchMock.mockImplementation(hangingFetch);

      const pending = request('/api/slow', { signal: controller.signal });
      const assertion = expect(pending).rejects.toBeInstanceOf(Error);
      controller.abort(new Error('caller cancelled'));
      await assertion;

      expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    });

    if (timeoutMs !== undefined && timeoutMs > 0) {
      it('aborts a hanging request at the configured timeout', async () => {
        vi.useFakeTimers();
        try {
          fetchMock.mockImplementation(hangingFetch);

          const pending = request('/api/slow');
          const assertion = expect(pending).rejects.toBeInstanceOf(Error);
          await vi.advanceTimersByTimeAsync(timeoutMs);
          await assertion;

          expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
        } finally {
          vi.useRealTimers();
        }
      });
    }

    if (options.unauthorized) {
      it('notifies the unauthorized signal once per flight on 401', async () => {
        let notifications = 0;
        const unsubscribe = options.unauthorized?.subscribe(() => {
          notifications += 1;
        });
        try {
          fetchMock.mockImplementation(async () => jsonResponse({ detail: 'Unauthorized' }, 401));
          await rejectionOf(request('/api/private'));
          await rejectionOf(request('/api/private'));
          expect(notifications).toBe(1);
        } finally {
          unsubscribe?.();
        }
      });
    }

    if (options.csrf) {
      it('sends the CSRF header on mutating methods only', async () => {
        await setCsrfToken('token-1');
        fetchMock.mockImplementation(async () => jsonResponse({ ok: true }));

        for (const method of ['GET', 'HEAD', 'OPTIONS']) {
          fetchMock.mockClear();
          await request('/api/items', { method });
          expect(
            headerValue(fetchMock.mock.calls.at(-1)?.[1]?.headers, headerName),
            method,
          ).toBeNull();
        }

        for (const method of mutatingMethods) {
          fetchMock.mockClear();
          await request('/api/items', { method });
          expect(headerValue(fetchMock.mock.calls.at(-1)?.[1]?.headers, headerName), method).toBe(
            'token-1',
          );
        }
      });
    }

    if (retries) {
      it('retries a CSRF rejection exactly once', async () => {
        await setCsrfToken('fresh-token');
        fetchMock.mockImplementationOnce(async () =>
          jsonResponse({ code: 'csrf_invalid', detail: 'expired' }, 403),
        );
        fetchMock.mockImplementationOnce(async () => jsonResponse({ ok: true }));

        await expect(request('/api/items', { method: 'POST' })).resolves.toEqual({ ok: true });
        expect(fetchMock.mock.calls).toHaveLength(2);
        expect(headerValue(fetchMock.mock.calls[1]?.[1]?.headers, headerName)).toBe('fresh-token');
      });

      it('does not retry a second CSRF rejection', async () => {
        await setCsrfToken('token-2');
        fetchMock.mockImplementation(async () =>
          jsonResponse({ code: 'csrf_invalid', detail: 'expired' }, 403),
        );

        await rejectionOf(request('/api/items', { method: 'POST' }));

        expect(fetchMock.mock.calls).toHaveLength(2);
      });
    }

    it('does not retry a non-CSRF 403', async () => {
      await setCsrfToken('token-3');
      fetchMock.mockImplementation(async () => jsonResponse({ detail: 'Forbidden' }, 403));

      await rejectionOf(request('/api/items', { method: 'POST' }));

      expect(fetchMock.mock.calls).toHaveLength(1);
    });
  });
}
