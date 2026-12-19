import { describe, expect, expectTypeOf, it } from 'vitest';
import type { ApiPath, ConcretePath, OpenApiPath } from './openapi';

interface TestPaths {
  '/api/jobs': unknown;
  '/api/shows/{show_id}': unknown;
  '/api/shows/{show_id}/episodes/{episode_id}': unknown;
}

describe('openapi path types', () => {
  it('keeps only string path keys', () => {
    expectTypeOf<OpenApiPath<TestPaths>>().toEqualTypeOf<
      '/api/jobs' | '/api/shows/{show_id}' | '/api/shows/{show_id}/episodes/{episode_id}'
    >();
  });

  it('turns every placeholder into a runtime hole', () => {
    expectTypeOf<ConcretePath<'/api/jobs'>>().toEqualTypeOf<'/api/jobs'>();
    expectTypeOf<ConcretePath<'/api/shows/{show_id}'>>().toEqualTypeOf<`/api/shows/${string}`>();
    expectTypeOf<
      ConcretePath<'/api/shows/{show_id}/episodes/{episode_id}'>
    >().toEqualTypeOf<`/api/shows/${string}/episodes/${string}`>();
  });

  it('accepts concrete URLs and query suffixes only for documented paths', () => {
    const ok: ApiPath<TestPaths> = '/api/shows/abc/episodes/1?include=stats';
    expect(ok).toBe('/api/shows/abc/episodes/1?include=stats');
    const bare: ApiPath<TestPaths> = '/api/jobs';
    expect(bare).toBe('/api/jobs');
    // @ts-expect-error - /api/nope is not a documented path
    const bad: ApiPath<TestPaths> = '/api/nope';
    expect(bad).toBe('/api/nope');
  });
});
