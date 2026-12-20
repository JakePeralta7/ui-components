import { describe, expect, it } from 'vitest';
import { parseApiErrorBody } from '../lib/http';
import { errorEnvelopeStatuses, errorEnvelopes } from './errorEnvelopes';

const CANONICAL_MEMBERS = new Set([
  'type',
  'title',
  'status',
  'detail',
  'instance',
  'code',
  'request_id',
  'errors',
]);

describe('errorEnvelopes', () => {
  it('exports exactly the six contract statuses', () => {
    expect(errorEnvelopeStatuses).toEqual(['400', '401', '403', '404', '409', '422']);
    expect(Object.keys(errorEnvelopes).sort()).toEqual([...errorEnvelopeStatuses].sort());
  });

  it.each([...errorEnvelopeStatuses])('uses canonical members only for %s', (key) => {
    const envelope = errorEnvelopes[key];
    expect(envelope.status).toBe(Number(key));
    expect(typeof envelope.detail).toBe('string');
    for (const member of Object.keys(envelope)) {
      expect(CANONICAL_MEMBERS).toContain(member);
    }
    expect(envelope).not.toHaveProperty('fields');
    expect(envelope).not.toHaveProperty('message');
    expect(envelope).not.toHaveProperty('validation_errors');
  });

  it.each([...errorEnvelopeStatuses])('parses the %s envelope through the shared parser', (key) => {
    const envelope = errorEnvelopes[key];
    const error = parseApiErrorBody(envelope, { status: envelope.status });
    expect(error.status).toBe(Number(key));
    expect(error.title).toBe(envelope.title);
    expect(error.detail).toBe(envelope.detail);
    expect(error.requestId).toBe(envelope.request_id);
    expect(error.errors).toEqual(envelope.errors ?? []);
  });

  it('carries the errors array only on 422', () => {
    expect(errorEnvelopes['422'].errors?.length).toBeGreaterThan(0);
    for (const key of errorEnvelopeStatuses) {
      if (key === '422') continue;
      expect(errorEnvelopes[key].errors).toBeUndefined();
    }
  });
});
