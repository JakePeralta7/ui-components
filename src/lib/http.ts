/**
 * Framework-agnostic web HTTP/error layer shared by the host apps.
 *
 * Import it from the `./lib/*` subpath:
 *
 * ```ts
 * import { ApiError, fetchJson, parseApiErrorBody } from '@jakeperalta7/ui-components/lib/http';
 * ```
 *
 * `fetchJson` is a thin wrapper around `fetch` that adds a composed
 * timeout, empty-body handling, and one error type (`ApiError`). It does
 * not impose a credentials policy, headers, or an error catalog: those
 * policies stay in each app. `parseApiErrorBody` understands the canonical
 * RFC 9457 `application/problem+json` envelope plus the legacy shapes apps
 * emit during migration (`message`, a `fields` map, a bare `detail`).
 */

/** The subset of `fetch` the wrapper needs; inject a fake in tests or a polyfill in apps. */
export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** Per-attempt timeout used by `fetchJson` when `timeoutMs` is not supplied. */
export const DEFAULT_TIMEOUT_MS = 30_000;

/** Fallback `field` for errors that are not tied to one form field. */
export const NON_FIELD_ERROR_FIELD = 'non_field';

/** A normalized field error: one field path, a stable code, and a readable detail. */
export interface ApiFieldError {
  field: string;
  code: string;
  detail: string;
}

/**
 * Canonical API error envelope (RFC 9457 `application/problem+json` plus the
 * two shared extension members `code` and `request_id`).
 *
 * Servers should send `Content-Type: application/problem+json`; clients also
 * accept `application/json`. Unknown extension members are preserved.
 */
export interface ProblemDetails {
  /** URI reference identifying the problem type; `about:blank` when omitted. */
  type?: string;
  /** Short human-readable summary. */
  title?: string;
  /** HTTP status code, matching the response status. */
  status?: number;
  /** Human-readable explanation for this occurrence. */
  detail?: string;
  /** Request path, when the server can provide it. */
  instance?: string;
  /** Stable machine-readable error code (e.g. `validation_error`, `not_found`). */
  code?: string;
  /** Request correlation id, when available. */
  request_id?: string;
  /** Field-level errors. */
  errors?: ApiFieldError[];
  [extension: string]: unknown;
}

/** Constructor input for {@link ApiError}. */
export interface ApiErrorInit {
  status: number;
  code?: string | undefined;
  message?: string | undefined;
  title?: string | undefined;
  detail?: string | undefined;
  errors?: readonly ApiFieldError[] | undefined;
  requestId?: string | undefined;
  body?: unknown;
  url?: string | undefined;
}

function groupFieldErrors(errors: readonly ApiFieldError[]): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const error of errors) {
    const existing = fields[error.field];
    if (existing) existing.push(error.detail);
    else fields[error.field] = [error.detail];
  }
  return fields;
}

/**
 * One error type for HTTP and network failures.
 *
 * `message` is always safe to show to a user: it comes from the response
 * envelope, never from request headers or credentials. `body` is the parsed
 * response body (JSON value or text) for callers that need more context.
 */
export class ApiError extends Error {
  /** HTTP status; `0` for network failures without a response. */
  readonly status: number;
  /** Stable machine-readable code; `http_<status>` when the body has none. */
  readonly code: string;
  /** Short summary from the envelope, when present. */
  readonly title: string | undefined;
  /** Occurrence-specific explanation from the envelope, when present. */
  readonly detail: string | undefined;
  /** Normalized field errors (canonical `errors` array first, then legacy `fields`). */
  readonly errors: readonly ApiFieldError[];
  /** Legacy-friendly view of {@link errors}: field name to details. */
  readonly fields: Readonly<Record<string, readonly string[]>>;
  /** Request correlation id from the body or the `x-request-id` response header. */
  readonly requestId: string | undefined;
  /** Parsed response body (JSON value, text, or `undefined`). */
  readonly body: unknown;
  /** URL of the request, when known. */
  readonly url: string | undefined;

  constructor(init: ApiErrorInit) {
    const code = init.code ?? (init.status > 0 ? `http_${init.status}` : 'unknown_error');
    const message =
      init.message ??
      init.detail ??
      init.title ??
      (init.status > 0 ? `Request failed with status ${init.status}` : 'Request failed');
    super(message);
    this.name = 'ApiError';
    Object.setPrototypeOf(this, new.target.prototype);
    this.status = init.status;
    this.code = code;
    this.title = init.title;
    this.detail = init.detail;
    this.errors = init.errors ?? [];
    this.fields = groupFieldErrors(this.errors);
    this.requestId = init.requestId;
    this.body = init.body;
    this.url = init.url;
  }
}

/** Thrown by `fetchJson` when the internal timeout (not the caller) aborted the request. */
export class TimeoutError extends Error {
  /** The timeout that elapsed, in milliseconds. */
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = 'TimeoutError';
    Object.setPrototypeOf(this, new.target.prototype);
    this.timeoutMs = timeoutMs;
  }
}

/** Options for {@link parseApiErrorBody}. */
export interface ParseApiErrorOptions {
  /** HTTP status; falls back to the envelope's `status`, then `0`. */
  status?: number | undefined;
  /** HTTP status text, used only as a last-resort readable message. */
  statusText?: string | undefined;
  /** Request URL to attach to the error. */
  url?: string | undefined;
  /** Correlation id (usually from `x-request-id`); wins over the body value. */
  requestId?: string | undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function fieldName(entry: Record<string, unknown>): string {
  const direct = stringValue(entry.field) ?? stringValue(entry.name);
  if (direct) return direct;
  const path = entry.path;
  if (Array.isArray(path)) {
    const parts = path.filter(
      (part): part is string | number => typeof part === 'string' || typeof part === 'number',
    );
    if (parts.length > 0) return parts.join('.');
  }
  return stringValue(path) ?? NON_FIELD_ERROR_FIELD;
}

type AddFieldError = (field: string, code: string, detail: string) => void;

function addFieldValue(field: string, value: unknown, add: AddFieldError): void {
  if (typeof value === 'string') {
    add(field, 'invalid', value);
    return;
  }
  if (isRecord(value)) {
    add(
      field,
      stringValue(value.code) ?? 'invalid',
      stringValue(value.detail) ?? stringValue(value.message) ?? 'Invalid value',
    );
  }
}

function addFieldMap(map: Record<string, unknown>, add: AddFieldError): void {
  for (const [field, value] of Object.entries(map)) {
    if (Array.isArray(value)) {
      for (const item of value) addFieldValue(field, item, add);
    } else {
      addFieldValue(field, value, add);
    }
  }
}

function normalizeFieldErrors(errors: unknown, fields: unknown): ApiFieldError[] {
  const normalized: ApiFieldError[] = [];
  const seen = new Set<string>();
  const add: AddFieldError = (field, code, detail) => {
    const key = `${field}\u0000${code}\u0000${detail}`;
    if (seen.has(key)) return;
    seen.add(key);
    normalized.push({ field, code, detail });
  };

  if (Array.isArray(errors)) {
    for (const entry of errors) {
      if (typeof entry === 'string') {
        add(NON_FIELD_ERROR_FIELD, 'invalid', entry);
      } else if (isRecord(entry)) {
        add(
          fieldName(entry),
          stringValue(entry.code) ?? 'invalid',
          stringValue(entry.detail) ??
            stringValue(entry.message) ??
            stringValue(entry.error) ??
            'Invalid value',
        );
      }
    }
  } else if (isRecord(errors)) {
    addFieldMap(errors, add);
  }

  if (isRecord(fields)) addFieldMap(fields, add);
  return normalized;
}

/**
 * Parse a canonical RFC 9457 error envelope or a legacy error shape into an
 * {@link ApiError}.
 *
 * Canonical members (`title`, `status`, `detail`, `code`, `request_id`,
 * `errors`) are authoritative. Legacy shapes are accepted during migration:
 * a `message` string, a `fields` map (values: string, string[], or an object
 * with `message`/`detail`/`code`), an `errors` map, and a bare string/detail.
 * When both are present, canonical errors come first and duplicates are
 * dropped.
 */
export function parseApiErrorBody(body: unknown, options: ParseApiErrorOptions = {}): ApiError {
  const record = isRecord(body) ? body : undefined;
  const bodyStatus =
    record && typeof record.status === 'number' && Number.isFinite(record.status)
      ? record.status
      : undefined;
  const status = options.status ?? bodyStatus ?? 0;
  const title = record ? stringValue(record.title) : undefined;
  const detail = record ? stringValue(record.detail) : undefined;
  const legacyMessage = record ? stringValue(record.message) : undefined;
  const legacyError = record ? stringValue(record.error) : undefined;
  const text = stringValue(body);
  const code =
    (record ? stringValue(record.code) : undefined) ??
    (status > 0 ? `http_${status}` : 'unknown_error');
  const requestId =
    options.requestId ??
    (record ? (stringValue(record.request_id) ?? stringValue(record.requestId)) : undefined);
  const errors = normalizeFieldErrors(record?.errors, record?.fields);
  const message =
    detail ??
    title ??
    legacyMessage ??
    legacyError ??
    text ??
    stringValue(options.statusText) ??
    (status > 0 ? `Request failed with status ${status}` : 'Request failed');

  return new ApiError({
    status,
    code,
    message,
    title,
    detail,
    errors,
    requestId,
    body,
    url: options.url,
  });
}

/** Context handed to a {@link FetchJsonOptions.retry} hook after a non-ok response. */
export interface RetryContext {
  /** The error that would be thrown if the hook declines to retry. */
  error: ApiError;
  /** Zero-based attempt that failed; retries are one-shot, so this is always `0`. */
  attempt: number;
  input: RequestInfo | URL;
  /** The request init used for the failed attempt (never `undefined`). */
  init: RequestInit;
}

/**
 * What a retry hook decides: `true` retries with the same init, a
 * `RequestInit` retries with that init (e.g. a refreshed CSRF header), and
 * `false`/`undefined`/`null` gives up.
 */
export type RetryDecision = boolean | RequestInit | null | undefined;

/** Options for {@link fetchJson}. */
export interface FetchJsonOptions {
  /**
   * Per-attempt timeout in milliseconds (default {@link DEFAULT_TIMEOUT_MS}).
   * `<= 0` or a non-finite value disables the timeout.
   */
  timeoutMs?: number | undefined;
  /** Fetch implementation; defaults to `globalThis.fetch` looked up per call. */
  fetch?: FetchLike | undefined;
  /**
   * Error parser for non-ok responses (default {@link parseApiErrorBody}).
   * Use it to plug an app-specific catalog or extra context in without
   * replacing the transport.
   */
  parseError?: ((response: Response, body: unknown) => ApiError) | undefined;
  /**
   * One-shot retry hook, called once after the first non-ok response. Typical
   * use: refresh a CSRF token and return `{ ...init, headers }`. A hook that
   * throws or declines leaves the original {@link ApiError} as the outcome.
   * Retrying a consumed `Request` body is not supported; pass a string URL and
   * an init when the request must be replayable.
   */
  retry?: ((context: RetryContext) => RetryDecision | Promise<RetryDecision>) | undefined;
}

type ParsedBody =
  | { kind: 'empty' }
  | { kind: 'json'; value: unknown }
  | { kind: 'text'; value: string };

interface AttemptResult {
  response: Response;
  body: ParsedBody;
}

async function readBody(response: Response): Promise<ParsedBody> {
  if (response.status === 204 || response.status === 205) return { kind: 'empty' };
  const text = await response.text();
  if (text.trim() === '') return { kind: 'empty' };
  try {
    return { kind: 'json', value: JSON.parse(text) };
  } catch {
    return { kind: 'text', value: text };
  }
}

function bodyValue(body: ParsedBody): unknown {
  return body.kind === 'empty' ? undefined : body.value;
}

function successValue<T>(body: ParsedBody): T | undefined {
  if (body.kind === 'empty') return undefined;
  if (body.kind === 'json') return body.value as T;
  // A non-JSON 2xx body is returned as raw text; callers that asked for T
  // should type it as string when they hit a text/plain endpoint.
  return body.value as unknown as T;
}

function requestUrl(input: RequestInfo | URL, response?: Response): string | undefined {
  if (response?.url) return response.url;
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url || undefined;
}

function callerSignal(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
): AbortSignal | undefined {
  if (init?.signal) return init.signal;
  return typeof Request !== 'undefined' && input instanceof Request ? input.signal : undefined;
}

async function performAttempt(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  options: FetchJsonOptions,
): Promise<AttemptResult> {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const controller = new AbortController();
  const caller = callerSignal(input, init);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  if (caller?.aborted) {
    throw caller.reason ?? new DOMException('The operation was aborted.', 'AbortError');
  }

  const abortFromCaller = () => controller.abort(caller?.reason);
  caller?.addEventListener('abort', abortFromCaller, { once: true });
  if (timeoutMs > 0 && Number.isFinite(timeoutMs)) {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new TimeoutError(timeoutMs));
    }, timeoutMs);
  }

  try {
    // Only the signal is replaced: method, headers, body, credentials and
    // every other caller option pass through untouched.
    const response = await fetchImpl(input, { ...init, signal: controller.signal });
    const body = await readBody(response);
    return { response, body };
  } catch (error) {
    if (timedOut) throw new TimeoutError(timeoutMs);
    if (caller?.aborted) throw caller.reason ?? error;
    if (error instanceof ApiError || error instanceof TimeoutError) throw error;
    throw new ApiError({
      status: 0,
      code: 'network_error',
      message: error instanceof Error && error.message ? error.message : 'Network request failed',
      url: requestUrl(input),
    });
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    caller?.removeEventListener('abort', abortFromCaller);
  }
}

function errorFromAttempt(
  attempt: AttemptResult,
  input: RequestInfo | URL,
  options: FetchJsonOptions,
): ApiError {
  const { response, body } = attempt;
  const parsed = bodyValue(body);
  if (options.parseError) return options.parseError(response, parsed);
  return parseApiErrorBody(parsed, {
    status: response.status,
    statusText: response.statusText,
    url: requestUrl(input, response),
    requestId: response.headers.get('x-request-id') ?? undefined,
  });
}

async function retryInitFor(
  retry: FetchJsonOptions['retry'],
  context: RetryContext,
): Promise<RequestInit | undefined> {
  if (!retry) return undefined;
  try {
    const decision = await retry(context);
    if (decision === true) return context.init;
    if (decision && typeof decision === 'object') return decision;
    return undefined;
  } catch {
    // A failing policy hook (e.g. the CSRF refresh itself) must not mask the
    // original API error; the caller sees the response that started the retry.
    return undefined;
  }
}

/**
 * Fetch JSON with a composed timeout signal and a single error type.
 *
 * - The caller's `init.signal` (or a `Request`'s signal) is composed with an
 *   internal timeout controller; aborting either one aborts the request.
 * - A caller abort rejects with the caller's abort reason (never a
 *   {@link TimeoutError}); an internal timeout rejects with {@link TimeoutError}.
 * - `204`, `205`, and empty bodies resolve to `undefined`.
 * - JSON bodies resolve as `T`; a non-JSON 2xx body resolves as raw text.
 * - Non-ok responses and network failures reject with {@link ApiError}.
 */
export async function fetchJson<T = unknown>(
  input: RequestInfo | URL,
  init?: RequestInit,
  options: FetchJsonOptions = {},
): Promise<T | undefined> {
  const first = await performAttempt(input, init, options);
  if (first.response.ok) return successValue<T>(first.body);

  const error = errorFromAttempt(first, input, options);
  const retryInit = await retryInitFor(options.retry, {
    error,
    attempt: 0,
    input,
    init: init ?? {},
  });
  if (retryInit === undefined) throw error;

  const second = await performAttempt(input, retryInit, options);
  if (second.response.ok) return successValue<T>(second.body);
  throw errorFromAttempt(second, input, options);
}

/** Default header carrying a CSRF token on mutating requests. */
export const CSRF_HEADER_NAME = 'X-CSRF-Token';

/** Default methods that may carry a CSRF header; safe methods must not. */
export const CSRF_MUTATING_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'] as const;

/** Default marker used to recognize a CSRF rejection in a code/detail/message. */
export const CSRF_MARKER = /csrf/i;

/**
 * Read one cookie by name from `document.cookie`.
 *
 * Exact name matching (`xsrf` never matches `xsrf_extra`), safe in SSR or a
 * missing document (`undefined`). When several cookies share the name (the
 * same cookie on different paths), the first in `document.cookie` order wins,
 * matching the browser's most-specific-path-first ordering. Values are
 * `decodeURIComponent`-decoded; a malformed escape sequence falls back to the
 * raw value instead of throwing. A present but empty cookie returns `''`.
 */
export function cookieValue(name: string): string | undefined {
  if (name === '' || typeof document === 'undefined' || typeof document.cookie !== 'string') {
    return undefined;
  }
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed === '') continue;
    const separator = trimmed.indexOf('=');
    const key = separator === -1 ? trimmed : trimmed.slice(0, separator);
    if (key !== name) continue;
    const raw = separator === -1 ? '' : trimmed.slice(separator + 1);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

/** Options for {@link isCsrfRejection}; both default to the fleet values. */
export interface CsrfRejectionOptions {
  /** HTTP status that marks a rejection (default `403`). */
  status?: number | undefined;
  /** Marker searched in `code`, `detail` and `message` (default {@link CSRF_MARKER}). */
  marker?: RegExp | string | undefined;
}

function matchesMarker(value: string | undefined, marker: RegExp | string): boolean {
  if (!value) return false;
  if (typeof marker === 'string') {
    return marker !== '' && value.toLowerCase().includes(marker.toLowerCase());
  }
  // A caller-supplied /g or /y regex keeps state between calls; reset it.
  marker.lastIndex = 0;
  return marker.test(value);
}

/**
 * Whether an error looks like a rejected CSRF token: the configured status
 * (default `403`) plus a CSRF marker in `code`, `detail` or `message`
 * (default `/csrf/i`). This is a structural check, not a message-wording
 * check, so every host's envelope style works.
 */
export function isCsrfRejection(error: ApiError, options: CsrfRejectionOptions = {}): boolean {
  const status = options.status ?? 403;
  if (error.status !== status) return false;
  const marker = options.marker ?? CSRF_MARKER;
  return (
    matchesMarker(error.code, marker) ||
    matchesMarker(error.detail, marker) ||
    matchesMarker(error.message, marker)
  );
}

/** Options for {@link csrfRetry}. */
export interface CsrfRetryOptions {
  /** Returns the current CSRF token; sync or async. Empty/failed means give up. */
  getToken: () => string | null | undefined | Promise<string | null | undefined>;
  /** Header to set (default {@link CSRF_HEADER_NAME}). */
  headerName?: string | undefined;
  /** HTTP status that marks a rejection (default `403`). */
  status?: number | undefined;
  /** Marker searched in `code`, `detail` and `message` (default {@link CSRF_MARKER}). */
  marker?: RegExp | string | undefined;
  /** Full rejection predicate; overrides `status`/`marker` when supplied. */
  predicate?: ((error: ApiError) => boolean) | undefined;
  /** Methods allowed to carry the header (default {@link CSRF_MUTATING_METHODS}). */
  mutatingMethods?: readonly string[] | undefined;
}

/** The retry hook shape {@link csrfRetry} returns (compatible with `FetchJsonOptions.retry`). */
export type CsrfRetry = (context: RetryContext) => Promise<RequestInit | undefined>;

function withHeader(headers: HeadersInit | undefined, name: string, value: string): HeadersInit {
  const lower = name.toLowerCase();
  if (typeof Headers !== 'undefined' && headers instanceof Headers) {
    const next = new Headers(headers);
    next.set(name, value);
    return next;
  }
  if (Array.isArray(headers)) {
    const next = headers.filter(([key]) => key.toLowerCase() !== lower);
    next.push([name, value]);
    return next;
  }
  const next: Record<string, string> = {};
  if (headers) {
    for (const [key, headerValue] of Object.entries(headers)) {
      if (key.toLowerCase() !== lower) next[key] = headerValue;
    }
  }
  next[name] = value;
  return next;
}

/**
 * Build a one-shot `fetchJson` retry hook for CSRF refresh-and-retry.
 *
 * It retries only when the rejection predicate matches, the request method is
 * mutating, and the token getter returns a non-empty token; then it returns
 * the original init with the CSRF header replaced. `fetchJson` already limits
 * retries to one attempt, so a second rejection is final. Safe methods never
 * get the header (the published host contract), and a throwing token getter
 * declines instead of masking the original error.
 */
export function csrfRetry(options: CsrfRetryOptions): CsrfRetry {
  const headerName = options.headerName ?? CSRF_HEADER_NAME;
  const status = options.status ?? 403;
  const marker = options.marker ?? CSRF_MARKER;
  const predicate =
    options.predicate ?? ((error: ApiError) => isCsrfRejection(error, { status, marker }));
  const methods = new Set(
    (options.mutatingMethods ?? CSRF_MUTATING_METHODS).map((method) => method.toUpperCase()),
  );

  return async (context) => {
    if (!predicate(context.error)) return undefined;
    const method = (context.init.method ?? 'GET').toUpperCase();
    if (!methods.has(method)) return undefined;
    let token: string | null | undefined;
    try {
      token = await options.getToken();
    } catch {
      return undefined;
    }
    if (!token) return undefined;
    return { ...context.init, headers: withHeader(context.init.headers, headerName, token) };
  };
}

/** Handler invoked once per unauthorized flight. */
export type UnauthorizedHandler = () => void;

/**
 * Single-flight latch for a host's 401 reaction (navigate to login, clear the
 * session cache, ...). The host owns the policy; this only guarantees the
 * handler runs once until {@link UnauthorizedSignal.reset}.
 */
export interface UnauthorizedSignal {
  /** Whether a notification was delivered since the last reset. */
  readonly notified: boolean;
  /** Install (or clear with `null`) the handler. Does not replay past flights. */
  setHandler(handler: UnauthorizedHandler | null): void;
  /** Deliver one notification; returns whether a handler ran. */
  notify(): boolean;
  /** Clear the flight latch so the next 401 notifies again. */
  reset(): void;
  /** Clear both the handler and the latch. */
  dispose(): void;
}

/**
 * Create a single-flight unauthorized signal.
 *
 * Concurrent 401s deliver once; a host that finishes its login redirect calls
 * {@link UnauthorizedSignal.reset} (or recreates the signal) before the next
 * flight. A handler error is swallowed so the 401 path keeps its original
 * error, and a notify without a handler does not consume the flight.
 */
export function createUnauthorizedSignal(): UnauthorizedSignal {
  let handler: UnauthorizedHandler | null = null;
  let notified = false;

  return {
    get notified() {
      return notified;
    },
    setHandler(next) {
      handler = next;
    },
    notify() {
      if (notified) return false;
      const current = handler;
      if (!current) return false;
      notified = true;
      try {
        current();
      } catch {
        // A host handler (navigation, cache clear) must not mask the 401.
      }
      return true;
    },
    reset() {
      notified = false;
    },
    dispose() {
      handler = null;
      notified = false;
    },
  };
}
