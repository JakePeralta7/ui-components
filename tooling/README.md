# Shared build tooling (`tooling/` + `scripts/check-icons.mjs`)

Everything a host app needs to stop copy-pasting Vite/TypeScript/Biome
configuration, shipped from the ui-components submodule. Hosts consume
these files by relative path from their `web/` directory, for example
`./ui-components/tooling/host-vite.mjs` (also exported as
`./tooling/*`). Modules are plain ESM with no build step; the Vite and
Vitest factories import no build dependencies themselves and receive
host-only plugins (react, tailwindcss) and, optionally, Vite's
`mergeConfig` by injection.

| Artifact                      | Purpose                                                                                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tsconfig.base.json`          | Shared compiler options for hosts extending it (below).                                                                                              |
| `biome.base.json`             | Shared Biome linter/formatter settings for hosts extending it (below).                                                                               |
| `host-vite.mjs`               | `createHostViteConfig(...)` — the host Vite config shell (shared-icons + theme-init plugins, peer dedupe, `@ui` alias, proxy server, dist defaults). |
| `vitest.mjs`                  | `createHostVitestConfig(...)` — Vitest fragment mirroring the same resolve shape for tests.                                                          |
| `playwright.mjs`              | `createHostPlaywrightConfig(...)` plus the repeated responsive/a11y spec helpers (no `@playwright/test` import).                                     |
| `check-query-keys.mjs`        | Query-key ownership guard for the named-`*QueryKey` and `QUERY_KEYS` object styles (CLI, host root argument).                                        |
| `theme-snippet.html`          | The canonical `index.html` head snippet (color-scheme meta + theme script tag) to copy verbatim.                                                     |
| `tooling.d.ts`                | Shared type declarations for `tooling/*.mjs` imports; replaces per-host copies.                                                                      |
| `dedupe.mjs`                  | `PEER_DEDUPE` / `dedupeResolveConfig(...)` peer dedupe (pre-existing).                                                                               |
| `shared-icons.mjs`            | `sharedIconsPlugin(...)` (pre-existing).                                                                                                             |
| `theme-init.mjs`              | `themeInitPlugin(...)` CSP-clean theme script (pre-existing).                                                                                        |
| `../scripts/check-icons.mjs`  | Icon registry + public-dir guardrail, runnable from a host `web/` against any host-shaped tree.                                                      |
| `../scripts/check-bundle.mjs` | Entry-chunk budget check with `--base`, `--budget` and `--list-chunks`; the host keeps its budget.                                                   |

## tsconfig base

Host `web/tsconfig.json` adoption:

```json
{
  "extends": "./ui-components/tooling/tsconfig.base.json",
  "compilerOptions": {
    "paths": {
      "@ui": ["./ui-components/src/index.ts"],
      "@ui/*": ["./ui-components/src/*"]
    },
    "types": ["vite/client"]
  },
  "include": ["src", "vite.config.ts"]
}
```

The base carries only the compiler options every host already uses
(ES2022 target/libs, ESNext + Bundler resolution, `react-jsx`,
`strict`, `noUnusedLocals`/`noUnusedParameters`, `skipLibCheck`,
`isolatedModules`, `resolveJsonModule`, `noEmit`). It deliberately
carries **no** location-sensitive options — `paths`, `types`,
`include`/`exclude`/`files`, `outDir` — because TypeScript resolves
relative paths in an extended config relative to the file that
declares them; declared in the base they would point into the
submodule, not the host. Each host keeps its own (the `@ui` paths and
`vite/client` types above).

It also carries **no new strict flags** (pattern-unification D15):
the library's own `exactOptionalPropertyTypes` and
`noUncheckedIndexedAccess` are the reference config, not an
inheritance, and neither is inherited here. Likewise
`noFallthroughCasesInSwitch` and `forceConsistentCasingInFileNames`
(already on in Dispatch/Plogger/mcp-gateway, absent in
Ampy3/Dossier) stay per-host decisions — adopt flags one at a time,
each as its own change with its own burn-down.

## Biome base

Host `web/biome.json` adoption:

```json
{
  "extends": ["./ui-components/tooling/biome.base.json"],
  "files": {
    "includes": [
      "**",
      "!**/dist",
      "!**/node_modules",
      "!**/ui-components",
      "!**/icons",
      "!**/coverage"
    ]
  }
}
```

The base carries the common denominator of the five host configs:
recommended linter preset, import organization on, the shared a11y
error rules, `warn` for `noNonNullAssertion` / `noExplicitAny` /
`noArrayIndexKey` / unused-variable rules / `useExhaustiveDependencies`,
space indent 2 at line width 100, Tailwind-aware CSS parsing with the
CSS linter off, and single-quote formatting. Single quotes are the one
deliberate non-denominator setting (mcp-gateway, Ampy3 and Dossier did
not set a quote style, so they get Biome's double-quote default today):
encoding the target style in the base is what lets the separate
per-host reformat wave happen by adoption alone — do not bundle a
reformat into a base-adoption change.

`files.includes` stays host-side for the same reason `paths` does in
tsconfig: include patterns resolve relative to the config that
declares them, and each host excludes different generated trees
(`src/api/schema.d.ts`, `codegen/`, `public/`, ...). Per-host rule
levels above the base (e.g. error-level `useOptionalChain` in
Dispatch/Plogger, `noDangerouslySetInnerHtml` in mcp-gateway,
`error`-level unused-variable rules in Ampy3) also stay host-side.

## Vite factory

```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { createHostViteConfig } from './ui-components/tooling/host-vite.mjs';

export default defineConfig(
  createHostViteConfig({
    base: '/',
    iconsDir: webDir('./icons'),
    publicDir: webDir('./public'),
    theme: { storageKey: 'ui-components:theme' },
    proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true } },
    server: { port: 5173, host: '127.0.0.1' },
    plugins: [react(), tailwindcss()],
  }),
);
```

Special cases are parameters, not forks:

| Case                                                      | Parameter                                                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| gateway `server.fs.allow` (one level up for docs content) | `server: { fs: { allow: [repoRoot] } }` with an absolute host-computed path                        |
| gateway `publicDir: false` + legacy theme key             | `publicDir: false`, `theme: { storageKey: 'mcp-gateway:theme' }`                                   |
| Ampy3 env-driven proxy target                             | host resolves `loadEnv` and passes `proxyTarget` (or a full `proxy` map); the factory reads no env |
| Ampy3 `theme.js` file name                                | `theme: { fileName: 'theme.js' }` keeps its existing script tag/URL                                |
| Plogger multi-path proxy (`/api` + `/ws`)                 | full `proxy` map, verbatim                                                                         |
| `@ui` alias shape                                         | `aliasStyle: 'prefix'` (default) or `'regex'` (Dispatch/Ampy3 form)                                |
| bases `/` vs `/ui/`                                       | `base` (omitted = Vite default `/`)                                                                |

Host configs needing one-off keys can pass `overrides` plus their own
imported `mergeConfig` from `vite` (object-form merge). Remember
mergeConfig's limitation: a null/undefined override cannot clear a
factory default back to unset — omit the option at the factory call.

## Vitest fragment

`createHostVitestConfig({ plugins: [react()], aliasStyle, peerDedupe, setupFiles, include, test })`
returns `{ plugins, resolve, test }` for `defineConfig` from
`vitest/config`. Defaults mirror the majority host config (jsdom,
`src/test/setup.ts`, the src test glob, restore/clear mocks); host
options such as `globals: true` or coverage thresholds go in `test`.
Pass `peerDedupe: false` for hosts whose vitest config defines only
the `@ui` alias.

## Playwright factory and helpers

`createHostPlaywrightConfig({ port, basePath, projects, webServer, ... })`
returns the shared config shell the four host `playwright.config.ts`
copies repeated: `./e2e` test dir, list reporter, `test-results` output,
the locale/timezone/reduced-motion/trace/screenshot `use` block, desktop +
mobile 320 viewport presets (`tablet` is opt-in), and a `webServer` block
whose URL defaults to the generated `baseURL`. The host still calls
`defineConfig(...)` from `@playwright/test`; this module imports nothing
from it, so Playwright stays a host devDependency.

The spec helpers accept page/locator objects structurally:
`expectNoHorizontalScroll(page, { tolerance, selector, maxWidth })`,
`expectMinTouchTarget(locator, { minHeight = 44 })`,
`expectNoSeriousAxe(page, { axePath, axeSource, exclude, context })` and
`screenshot(page, name, { dir })`. `resolveAxePath()` finds axe-core in
the host `node_modules`; pass `axeSource` to inline it instead.

## Query-key guard

`check-query-keys.mjs` is the shared rule behind Dispatch's
`check-query-keys.mjs` and the query-key section of mcp-gateway's
`check-api.mjs`:

```sh
node ui-components/tooling/check-query-keys.mjs --owner src/api/queryKeys.ts
node ui-components/tooling/check-query-keys.mjs --owner src/api/query-keys.ts --style object
```

Every `queryKey:` value must reference the owner and contain no array
literal; unknown owner references fail; spreading an owner key outside
the owner fails. `--style auto` (default) picks `object` when the owner
declares `export const QUERY_KEYS = {`, `named` otherwise; override with
`--style`, `--object-name` and `--key-suffix`. The owner and `--src` dir
stay host-owned.

## Bundle budget

`check-bundle.mjs` reads `dist/index.html`, finds the module entry,
strips the Vite `--base` prefix, measures the file in decimal kB and
fails over `--budget` (or `MAIN_CHUNK_BUDGET_KB`; the flag wins).
`--list-chunks` prints every emitted JS chunk largest first, marking the
entry. Budgets are app-specific and stay in the host script:

```sh
node ui-components/scripts/check-bundle.mjs --budget 555
node ui-components/scripts/check-bundle.mjs . --base /ui/ --budget 530 --list-chunks
```

## Theme snippet

Copy `theme-snippet.html` verbatim into `index.html` `<head>` (meta +
blocking script tag, `ui-components:theme` via the theme-init plugin).
The one legacy exception is mcp-gateway's storage key
`mcp-gateway:theme`: keep it (renaming would drop stored preferences);
only the color-scheme meta is new there. See the snippet's own header
comment, and `theme-init.mjs` for the plugin contract. Hosts not using
the plugin can inline `themeInitScript()` output from `@ui/theme-init`
instead (root README, "Theme and toasts").

## Type declarations

Delete per-host `tooling.d.ts` copies (Dispatch `web/src/tooling.d.ts`,
mcp-gateway `web/tooling.d.ts`) and include this directory's
`tooling.d.ts` from the host tsconfig (see the tsconfig example
above, adding `"ui-components/tooling/tooling.d.ts"` to `include`).
A Dispatch caveat: its copy lived under `src/` because its Dockerfile
copies `src/` wholesale but enumerates root files — check the Docker
build still sees the declarations (or the included path) before
deleting the `src/` copy there.
