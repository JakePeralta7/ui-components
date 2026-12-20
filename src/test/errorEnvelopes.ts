import type { ApiFieldError, ProblemDetails } from '../lib/http';

/** The six statuses every host's error-envelope contract test covers. */
export const errorEnvelopeStatuses = ['400', '401', '403', '404', '409', '422'] as const;

/** One key of {@link errorEnvelopes}. */
export type ErrorEnvelopeStatus = (typeof errorEnvelopeStatuses)[number];

/**
 * A canonical-only problem document: the RFC 9457 members plus the shared
 * `code`/`request_id` extensions, with `errors` on validation failures.
 */
export interface CanonicalErrorEnvelope extends ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  request_id: string;
  errors?: ApiFieldError[];
}

/**
 * The shared canonical error-envelope table, keyed by HTTP status.
 *
 * Values are illustrative: host tests assert structure and passthrough (the
 * parser reads `title`, a string `detail`, `code`, `request_id` and
 * `errors`), never that a host emits these exact examples. The 422 entry
 * carries the canonical `errors` array and no legacy `fields` map.
 */
export const errorEnvelopes: Record<ErrorEnvelopeStatus, CanonicalErrorEnvelope> = {
  '400': {
    type: 'about:blank',
    title: 'Bad Request',
    status: 400,
    detail: 'The request could not be understood.',
    instance: '/api/items',
    code: 'bad_request',
    request_id: 'req-400',
  },
  '401': {
    type: 'about:blank',
    title: 'Unauthorized',
    status: 401,
    detail: 'Authentication is required.',
    instance: '/api/items',
    code: 'unauthorized',
    request_id: 'req-401',
  },
  '403': {
    type: 'about:blank',
    title: 'Forbidden',
    status: 403,
    detail: 'You do not have permission to perform this action.',
    instance: '/api/items',
    code: 'forbidden',
    request_id: 'req-403',
  },
  '404': {
    type: 'about:blank',
    title: 'Not Found',
    status: 404,
    detail: 'The requested resource does not exist.',
    instance: '/api/items/1',
    code: 'not_found',
    request_id: 'req-404',
  },
  '409': {
    type: 'about:blank',
    title: 'Conflict',
    status: 409,
    detail: 'The resource was modified by another request.',
    instance: '/api/items/1',
    code: 'conflict',
    request_id: 'req-409',
  },
  '422': {
    type: 'about:blank',
    title: 'Validation failed',
    status: 422,
    detail: '1 field is invalid.',
    instance: '/api/items',
    code: 'validation_error',
    request_id: 'req-422',
    errors: [{ field: 'name', code: 'required', detail: 'Name is required' }],
  },
};
