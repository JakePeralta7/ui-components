import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  fetchJson,
  NON_FIELD_ERROR_FIELD,
  parseApiErrorBody,
  type RetryContext,
  TimeoutError,
} from './http';

interface FakeResponseInit {
  status?: number;
  statusText?: string;
  url?: string;
  headers?: Record<string, string>;
}

function fakeResponse(body: string | null, init: FakeResponseInit = {}): Response {
  const status = init.status ?? 200;
  const headers = init.headers ?? {};
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: init.statusText ?? '',
    url: init.url ?? '',
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    text: async () => body ?? '',
  } as unknown as Response;
}

function jsonResponse(value: unknown, init: FakeResponseInit = {}): Response {
  return fakeResponse(JSON.stringify(value), init);
}

function fetchMockReturning(response: Response) {
  return vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => Promise.resolve(response));
}

/** A fetch that never resolves until its composed signal aborts. */
function hangingFetch() {
  return vi.fn(
    (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(init.signal?.reason ?? new Error('aborted')),
        );
      }),
  );
}

describe('fetchJson', () => {
  it('parses a JSON success body and preserves the caller request init', async () => {
    const fetchMock = fetchMockReturning(jsonResponse({ hello: 'world' }));
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer token' };
    const init: RequestInit = {
      method: 'POST',
      headers,
      body: '{"x":1}',
      credentials: 'include',
    };

    const value = await fetchJson<{ hello: string }>('/api/items', init, { fetch: fetchMock });

    expect(value).toEqual({ hello: 'world' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const passed = fetchMock.mock.calls[0]?.[1];
    expect(passed?.method).toBe('POST');
    expect(passed?.body).toBe('{"x":1}');
    expect(passed?.credentials).toBe('include');
    expect(passed?.headers).toEqual(headers);
    expect(passed?.signal).toBeDefined();
  });

  it('resolves 204 and 205 responses to undefined', async () => {
    for (const status of [204, 205]) {
      const fetchMock = fetchMockReturning(fakeResponse(null, { status }));
      await expect(fetchJson('/api/items/1', undefined, { fetch: fetchMock })).resolves.toBe(
        undefined,
      );
    }
  });

  it('resolves an empty 200 body to undefined', async () => {
    const fetchMock = fetchMockReturning(fakeResponse('   '));
    await expect(fetchJson('/api/empty', undefined, { fetch: fetchMock })).resolves.toBe(undefined);
  });

  it('returns a non-JSON success body as raw text', async () => {
    const fetchMock = fetchMockReturning(fakeResponse('plain text', { status: 200 }));
    await expect(fetchJson<string>('/api/text', undefined, { fetch: fetchMock })).resolves.toBe(
      'plain text',
    );
  });

  it('throws ApiError for a non-JSON error body', async () => {
    const fetchMock = fetchMockReturning(
      fakeResponse('upstream exploded', { status: 502, statusText: 'Bad Gateway' }),
    );

    const error = await fetchJson('/api/broken', undefined, { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(502);
    expect(apiError.code).toBe('http_502');
    expect(apiError.message).toBe('upstream exploded');
    expect(apiError.body).toBe('upstream exploded');
  });

  it('maps a canonical problem+json envelope onto ApiError', async () => {
    const envelope = {
      type: 'https://errors.example.com/validation',
      title: 'Validation failed',
      status: 422,
      detail: '2 fields are invalid',
      instance: '/api/items',
      code: 'validation_error',
      request_id: 'req-123',
      errors: [
        { field: 'name', code: 'required', detail: 'Name is required' },
        { field: 'tags.0', code: 'invalid', detail: 'Must be a string' },
      ],
    };
    const fetchMock = fetchMockReturning(
      jsonResponse(envelope, { status: 422, url: 'https://api.example.com/api/items' }),
    );

    const error = (await fetchJson('/api/items', undefined, { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.code).toBe('validation_error');
    expect(error.message).toBe('2 fields are invalid');
    expect(error.title).toBe('Validation failed');
    expect(error.detail).toBe('2 fields are invalid');
    expect(error.requestId).toBe('req-123');
    expect(error.errors).toEqual(envelope.errors);
    expect(error.fields).toEqual({
      name: ['Name is required'],
      'tags.0': ['Must be a string'],
    });
    expect(error.body).toEqual(envelope);
    expect(error.url).toBe('https://api.example.com/api/items');
  });

  it('reads the request id from the response header when the body has none', async () => {
    const fetchMock = fetchMockReturning(
      fakeResponse('', { status: 500, headers: { 'x-request-id': 'req-header' } }),
    );

    const error = (await fetchJson('/api/fail', undefined, { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(error.requestId).toBe('req-header');
  });

  it('accepts the legacy message shape', async () => {
    const fetchMock = fetchMockReturning(jsonResponse({ message: 'Boom' }, { status: 400 }));

    const error = (await fetchJson('/api/fail', undefined, { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(error.status).toBe(400);
    expect(error.code).toBe('http_400');
    expect(error.message).toBe('Boom');
  });

  it('accepts the legacy fields map with string and array values', async () => {
    const fetchMock = fetchMockReturning(
      jsonResponse(
        {
          message: 'Validation failed',
          fields: { email: ['Already taken', 'Invalid'], name: 'Required' },
        },
        { status: 422 },
      ),
    );

    const error = (await fetchJson('/api/fail', undefined, { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(error.message).toBe('Validation failed');
    expect(error.errors).toEqual([
      { field: 'email', code: 'invalid', detail: 'Already taken' },
      { field: 'email', code: 'invalid', detail: 'Invalid' },
      { field: 'name', code: 'invalid', detail: 'Required' },
    ]);
    expect(error.fields).toEqual({ email: ['Already taken', 'Invalid'], name: ['Required'] });
  });

  it('accepts a bare detail body', async () => {
    const fetchMock = fetchMockReturning(jsonResponse({ detail: 'Boom' }, { status: 400 }));

    const error = (await fetchJson('/api/fail', undefined, { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(error.message).toBe('Boom');
    expect(error.detail).toBe('Boom');
  });

  it('does not leak request headers into the error', async () => {
    const secret = 'Bearer super-secret-token';
    const fetchMock = fetchMockReturning(jsonResponse({ detail: 'Not allowed' }, { status: 401 }));

    const error = (await fetchJson(
      '/api/private',
      { headers: { Authorization: secret } },
      { fetch: fetchMock },
    ).catch((caught: unknown) => caught)) as ApiError;

    expect(error.message).not.toContain(secret);
    expect(JSON.stringify(error)).not.toContain(secret);
    expect('headers' in error).toBe(false);
  });

  it('wraps network failures in ApiError', async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.reject(new TypeError('Failed to fetch')),
    );

    const error = (await fetchJson('/api/offline', undefined, { fetch: fetchMock }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.code).toBe('network_error');
    expect(error.message).toBe('Failed to fetch');
    expect(error.url).toBe('/api/offline');
  });

  it('aborts on timeout with TimeoutError and aborts the request signal', async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = hangingFetch();
      const promise = fetchJson('/api/slow', undefined, { fetch: fetchMock, timeoutMs: 50 });
      const assertion = expect(promise).rejects.toBeInstanceOf(TimeoutError);
      await vi.advanceTimersByTimeAsync(50);
      await assertion;
      expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('propagates a caller abort instead of reporting a timeout', async () => {
    const controller = new AbortController();
    const reason = new Error('caller cancelled');
    const fetchMock = hangingFetch();
    const promise = fetchJson(
      '/api/slow',
      { signal: controller.signal },
      { fetch: fetchMock, timeoutMs: 60_000 },
    );
    const assertion = expect(promise).rejects.toBe(reason);
    controller.abort(reason);
    await assertion;
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it('rejects an already-aborted caller signal without calling fetch', async () => {
    const controller = new AbortController();
    const reason = new Error('early abort');
    controller.abort(reason);
    const fetchMock = fetchMockReturning(jsonResponse({ ok: true }));

    await expect(
      fetchJson('/api/never', { signal: controller.signal }, { fetch: fetchMock }),
    ).rejects.toBe(reason);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears the timeout timer after a successful request', async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = fetchMockReturning(jsonResponse({ ok: true }));
      await expect(
        fetchJson('/api/fast', undefined, { fetch: fetchMock, timeoutMs: 1_000 }),
      ).resolves.toEqual({ ok: true });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('retries once when the hook returns true', async () => {
    const fetchMock = fetchMockReturning(jsonResponse({ ok: true }));
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse({ code: 'csrf_failed', detail: 'expired' }, { status: 403 }),
    );
    const retry = vi.fn((_context: RetryContext) => true);

    const value = await fetchJson('/api/items', { method: 'POST' }, { fetch: fetchMock, retry });

    expect(value).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(retry).toHaveBeenCalledTimes(1);
    expect(retry.mock.calls[0]?.[0].error).toBeInstanceOf(ApiError);
    expect(retry.mock.calls[0]?.[0].error.status).toBe(403);
  });

  it('retries with the RequestInit returned by the hook', async () => {
    const fetchMock = fetchMockReturning(jsonResponse({ ok: true }));
    fetchMock.mockImplementationOnce(async () => jsonResponse({ detail: 'csrf' }, { status: 403 }));
    const retry = vi.fn((context: RetryContext) => ({
      ...context.init,
      headers: { 'X-CSRF': 'fresh' },
    }));

    await fetchJson(
      '/api/items',
      { method: 'POST', headers: { 'X-CSRF': 'stale' } },
      {
        fetch: fetchMock,
        retry,
      },
    );

    expect(fetchMock.mock.calls[1]?.[1]?.headers).toEqual({ 'X-CSRF': 'fresh' });
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('POST');
  });

  it('does not retry when the hook declines', async () => {
    const fetchMock = fetchMockReturning(jsonResponse({ detail: 'nope' }, { status: 500 }));
    const retry = vi.fn((_context: RetryContext) => false);

    await expect(
      fetchJson('/api/items', undefined, { fetch: fetchMock, retry }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries only once', async () => {
    const fetchMock = fetchMockReturning(
      jsonResponse({ detail: 'still failing' }, { status: 500 }),
    );
    const retry = vi.fn((_context: RetryContext) => true);

    await expect(
      fetchJson('/api/items', undefined, { fetch: fetchMock, retry }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the original ApiError when the retry hook throws', async () => {
    const fetchMock = fetchMockReturning(jsonResponse({ detail: 'original' }, { status: 403 }));
    const retry = vi.fn((_context: RetryContext) => {
      throw new Error('refresh failed');
    });

    const error = (await fetchJson('/api/items', undefined, { fetch: fetchMock, retry }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(403);
    expect(error.message).toBe('original');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('uses a custom error parser when supplied', async () => {
    const fetchMock = fetchMockReturning(fakeResponse('teapot', { status: 418 }));
    const parseError = vi.fn(
      (response: Response, body: unknown) =>
        new ApiError({
          status: response.status,
          code: 'custom',
          message: typeof body === 'string' ? body : 'custom error',
        }),
    );

    const error = (await fetchJson('/api/tea', undefined, { fetch: fetchMock, parseError }).catch(
      (caught: unknown) => caught,
    )) as ApiError;

    expect(parseError).toHaveBeenCalledTimes(1);
    expect(error.code).toBe('custom');
    expect(error.status).toBe(418);
    expect(error.message).toBe('teapot');
  });
});

describe('ApiError', () => {
  it('is a proper Error subclass with a stable name', () => {
    const error = new ApiError({ status: 401, message: 'Nope' });
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(Object.getPrototypeOf(error)).toBe(ApiError.prototype);
    expect(error.message).toBe('Nope');
    expect(error.code).toBe('http_401');
  });

  it('falls back to a readable message and derives fields from errors', () => {
    const error = new ApiError({
      status: 422,
      errors: [
        { field: 'email', code: 'taken', detail: 'Already taken' },
        { field: 'email', code: 'invalid', detail: 'Invalid email' },
        { field: 'name', code: 'required', detail: 'Required' },
      ],
    });

    expect(error.message).toBe('Request failed with status 422');
    expect(error.fields).toEqual({
      email: ['Already taken', 'Invalid email'],
      name: ['Required'],
    });
  });

  it('keeps status 0 for failures without a response', () => {
    const error = new ApiError({ status: 0, code: 'network_error' });
    expect(error.status).toBe(0);
    expect(error.code).toBe('network_error');
    expect(error.message).toBe('Request failed');
  });
});

describe('parseApiErrorBody', () => {
  it('falls back to the envelope status and a status-derived code', () => {
    const error = parseApiErrorBody({ status: 404, title: 'Not found' });
    expect(error.status).toBe(404);
    expect(error.code).toBe('http_404');
    expect(error.message).toBe('Not found');
  });

  it('prefers the response status over the envelope status', () => {
    const error = parseApiErrorBody({ status: 500, detail: 'Boom' }, { status: 502 });
    expect(error.status).toBe(502);
    expect(error.code).toBe('http_502');
  });

  it('normalizes an errors map and string entries', () => {
    const error = parseApiErrorBody(
      {
        errors: {
          email: { code: 'taken', message: 'Already taken' },
          name: ['Required'],
        },
      },
      { status: 422 },
    );

    expect(error.errors).toEqual([
      { field: 'email', code: 'taken', detail: 'Already taken' },
      { field: 'name', code: 'invalid', detail: 'Required' },
    ]);
  });

  it('normalizes error entries with a path array and a missing field', () => {
    const error = parseApiErrorBody(
      {
        errors: [{ path: ['items', 0, 'name'], detail: 'Required' }, 'Something went wrong'],
      },
      { status: 400 },
    );

    expect(error.errors).toEqual([
      { field: 'items.0.name', code: 'invalid', detail: 'Required' },
      { field: NON_FIELD_ERROR_FIELD, code: 'invalid', detail: 'Something went wrong' },
    ]);
  });

  it('handles an unknown body without crashing', () => {
    const error = parseApiErrorBody(undefined, { status: 500, statusText: 'Server Error' });
    expect(error.status).toBe(500);
    expect(error.message).toBe('Server Error');
    expect(error.errors).toEqual([]);
    expect(error.fields).toEqual({});
  });
});
