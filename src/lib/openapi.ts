/**
 * Generic OpenAPI path typing: turn a generated `paths` map into the
 * concrete same-origin URLs a hand-written client may pass.
 *
 * Dossier and mcp-gateway each carried an identical 32-line `ApiPath`
 * in `src/api/paths.ts`, generic over nothing. This version is
 * parameterized by the host's generated `paths` type, so the host keeps
 * its own `schema.d.ts` and only the recursion is shared:
 *
 *   import type { paths } from './schema';
 *   import type { ApiPath } from '@jakeperalta7/ui-components/lib/openapi';
 *
 *   function apiFetch(path: ApiPath<paths>) { ... }
 *
 * Type-only: this module emits no JavaScript.
 */

/** Every path template the backend documents, e.g. `/api/shows/{show_id}`. */
export type OpenApiPath<Paths> = keyof Paths & string;

/**
 * One documented template turned into the concrete URL shape it can take:
 * every `{param}` placeholder becomes a runtime hole.
 */
export type ConcretePath<P extends string> = P extends `${infer Head}{${string}}${infer Tail}`
  ? `${Head}${string}${ConcretePath<Tail>}`
  : P;

/**
 * A concrete same-origin URL for one documented path. The optional query
 * suffix is allowed because OpenAPI documents query parameters separately
 * from the path itself, and clients append `URLSearchParams` strings.
 */
export type ApiPath<Paths> = {
  [P in OpenApiPath<Paths>]: ConcretePath<P> | `${ConcretePath<P>}?${string}`;
}[OpenApiPath<Paths>];
