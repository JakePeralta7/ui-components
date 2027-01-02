# UI Components

[![Socket Badge](https://badge.socket.dev/npm/package/@jakeperalta7/ui-components/2.6.0)](https://socket.dev/npm/package/%40jakeperalta7%2Fui-components)

Shared React primitives, layouts, and design tokens for the ui-components product family. Install the public package; consuming apps compile its source with Vite and Tailwind CSS.

## Install

```sh
pnpm add @jakeperalta7/ui-components@2.6.0
```

Required peers: React and React DOM 19, `lucide-react`, `tailwind-merge`, Radix UI (`dialog`, `dropdown-menu`, `popover`, `slot`, `switch`), and Tailwind CSS 4 with `@tailwindcss/vite` and `tw-animate-css`. The package is public and installs without authentication.

Keep existing `@ui` imports by pointing your Vite alias and TypeScript path at the installed source:

```ts
// vite.config.ts
resolve: {
  alias: {
    '@ui': path.resolve(__dirname, 'node_modules/@jakeperalta7/ui-components/src'),
  },
}
```

```json
// tsconfig.json (paths are relative to this file)
{
  "compilerOptions": {
    "paths": {
      "@ui/*": ["./node_modules/@jakeperalta7/ui-components/src/*"]
    }
  }
}
```

Import the shared styles in your global stylesheet, in this order. Adjust `@source` to be relative to that stylesheet:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@jakeperalta7/ui-components/styles/tokens.css";
@import "@jakeperalta7/ui-components/styles/theme.css";

@source "../node_modules/@jakeperalta7/ui-components/src";
```

```tsx
import { AppLayout, Badge, Button, PageLayout } from '@ui';
```

Apps may override the shared `--accent-*` tokens for their brand. Other design tokens come from the library.

## Optional integrations

Optional peers are needed only when using their subpath:

- `@ui/adapters/react-router` — React Router integration
- `@ui/adapters/sonner` — themed Sonner toaster
- `@ui/flow` — React Flow canvas (`@xyflow/react`)
- `@ui/forms` — React Hook Form and Zod bridge

For React Router, wrap the app in `ReactRouterUiProvider` inside `BrowserRouter`:

```tsx
import { ReactRouterUiProvider } from '@ui/adapters/react-router';
import { BrowserRouter } from 'react-router-dom';

<BrowserRouter>
  <ReactRouterUiProvider>
    <App />
  </ReactRouterUiProvider>
</BrowserRouter>;
```

The framework-agnostic layouts also work without an adapter, using regular links and browser navigation.

## Shared web utilities

Subpath-only helpers keep host web code in sync without pulling optional peers into the main barrel:

- `@ui/lib/query-client` - `createQueryClient` (the fleet TanStack Query defaults) and `shouldRetryQuery` (the single retry predicate). Apps override only `gcTime` or a genuinely special query at its call site.
- `@ui/lib/preloadError` - `installVitePreloadErrorHandler({ storageKey })`, the stale-chunk reload recovery with an anti-loop guard. Each app passes its own sessionStorage key.
- `@ui/test/axe` - `expectNoSeriousAxeViolations`, the shared axe helper for Vitest tests (requires `vitest` and `axe-core`).
- `@ui/lib/http` - the shared HTTP/error layer: `fetchJson`, `ApiError`, `parseApiErrorBody`, `cookieValue`, `csrfRetry` and `createUnauthorizedSignal`. Credentials, header and retry policy stay in the host; `csrfRetry` only refreshes the header once on a CSRF rejection. `parseApiErrorBody` reads only the canonical RFC 9457 members (`title`, string `detail`, `status`, `code`, `request_id`, the `errors` array); legacy shapes are ignored and fall back to the status text.
- `@ui/test/http-conformance` - `describeHttpClientContract({ request, setCsrfToken, fetchMock })`, the executable HTTP client contract suite (P1-P8) for host tests (requires `vitest`).
- `@ui/test/errorEnvelopes` - `errorEnvelopes` and `errorEnvelopeStatuses`: the shared canonical-only 400/401/403/404/409/422 error table (422 carries `errors`; no `fields`) for host contract tests. Values are illustrative; assert structure and passthrough, not the exact examples.

## Tokens and tooling

`src/styles/tokens.tokens.json` is the token source of truth; `tokens.css` is generated. Edit the JSON and run `pnpm run generate:tokens` to update it. Import shared host Vite, Vitest, theme, and icon helpers from `@jakeperalta7/ui-components/tooling/*` instead of copying their configuration into each app. See [tooling/README.md](tooling/README.md) for host setup details.

## Android design system

The Android Gradle build publishes `io.github.jakeperalta7.uicomponents:{tokens,kit}`
to Maven Central through the human-gated `android-v<kitVersion>` release flow
(current live release `0.1.0`; nothing publishes automatically). See
[docs/android.md](docs/android.md) for the full build, release and consumption
contract, and [android/README.md](android/README.md) / [android/AGENTS.md](android/AGENTS.md)
for the package-local layout and commands.

## Public API and export surface

The package root (`@jakeperalta7/ui-components`) is the supported barrel for components, layouts, hooks, and utilities declared in `src/component-manifest.json`. Explicit subpath exports in `package.json` are the supported deep-import surface (for example `@ui/lib/http`, `@ui/lib/query-client`, `@ui/test/axe`, `@ui/layout/PageLayout`, `@ui/ui/Button`, `@ui/adapters/react-router`, `@ui/flow/model`).

### Deprecation policy (wildcard deep imports)

Wildcard exports (`./adapters/*`, `./flow/*`, `./hooks/*`, `./layout/*`, `./lib/*`, `./test/*`, `./ui/*`) remain temporarily for compatibility with existing consumers. New consumer imports should use the package root or an explicit documented subpath.

Wildcard deep-import removal will be announced in a minor release, kept for at least one minor release window after that announcement, and removed only in the next major semver release. During the deprecation window, `pnpm run check:exports-surface` and `pnpm run check:manifest` enforce that explicit exports stay aligned with the manifest and that public modules are not added without an explicit export declaration.

This policy does not change the source-distributed model (`src/` + `tooling/`) or the CSS-only `sideEffects` contract.

## Development

Use Node `^20.19.0 || >=22.12.0` and pnpm. From the repository root:

```sh
pnpm install
pnpm run typecheck
pnpm test
pnpm run lint
pnpm run check:tokens
pnpm run check:manifest
pnpm run check:exports-surface
pnpm run check:presentational
pnpm run check:contrast
pnpm run build-storybook
```

Run `pnpm run storybook` to browse the components and the light/dark, host-accent themes.
