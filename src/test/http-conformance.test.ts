import { describe, expect, it, vi } from 'vitest';
import packageJson from '../../package.json';
import { CSRF_HEADER_NAME, createUnauthorizedSignal, csrfRetry, fetchJson } from '../lib/http';
import { describeHttpClientContract, type HttpConformanceFetchMock } from './http-conformance';

function errorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('status' in error)) return undefined;
  const status = (error as { status: unknown }).status;
  return typeof status === 'number' ? status : undefined;
}

const fetchMock = vi.fn() as unknown as HttpConformanceFetchMock;
const unauthorized = createUnauthorizedSignal();
let csrfToken: string | null = null;

/**
 * Reference host client: the package's own `fetchJson` + `csrfRetry` +
 * `createUnauthorizedSignal`, with the host's header-on-mutating-methods
 * policy in front. This proves the conformance suite itself against a client
 * that satisfies it, without a real host or network.
 */
async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (csrfToken && method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    headers.set(CSRF_HEADER_NAME, csrfToken);
  }
  try {
    return await fetchJson(
      path,
      { ...init, headers },
      {
        fetch: fetchMock,
        timeoutMs: 1_000,
        retry: csrfRetry({ getToken: () => csrfToken }),
      },
    );
  } catch (error) {
    if (errorStatus(error) === 401) unauthorized.notify();
    throw error;
  }
}

describeHttpClientContract({
  request,
  setCsrfToken: (token) => {
    csrfToken = token;
  },
  fetchMock,
  timeoutMs: 1_000,
  csrf: { headerName: CSRF_HEADER_NAME },
  unauthorized: {
    subscribe(listener) {
      unauthorized.setHandler(listener);
      return () => unauthorized.setHandler(null);
    },
    reset() {
      unauthorized.reset();
    },
  },
});

describe('http-conformance minimal client', () => {
  const minimalFetchMock = vi.fn() as unknown as HttpConformanceFetchMock;

  async function minimalRequest(requestPath: string, init: RequestInit = {}): Promise<unknown> {
    return fetchJson(requestPath, init, { fetch: minimalFetchMock });
  }

  describeHttpClientContract({
    request: minimalRequest,
    setCsrfToken: () => {},
    fetchMock: minimalFetchMock,
  });
});

describe('package shape', () => {
  it('keeps the http kit and conformance suite on existing subpaths', () => {
    expect(packageJson.exports['./lib/*']).toBe('./src/lib/*');
    expect(packageJson.exports['./test/*']).toBe('./src/test/*');
    expect(packageJson.files).toContain('src');
    expect(packageJson.version).toBe('2.1.0');
  });
});
